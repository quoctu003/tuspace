"""Isolated API tests. Starts its own .NET process and writes only to tests/.qa/<run>."""
from pathlib import Path
import hashlib, hmac, http.cookiejar, json, os, sqlite3, subprocess, time, urllib.request, urllib.error, uuid

ROOT=Path(__file__).resolve().parents[1]
RUN=ROOT/'tests'/'.qa'/uuid.uuid4().hex
ASSEMBLY=Path(os.environ.get('TUSPACE_TEST_ASSEMBLY',str(ROOT/'tests'/'.qa'/'build'/'TuInbox.dll')))
BASE='http://localhost:5190'
RUN.mkdir(parents=True)
count=0
def check(condition,label):
 global count
 assert condition,label
 count+=1
 print('PASS '+label,flush=True)

class Client:
 def __init__(self):
  self.jar=http.cookiejar.CookieJar(); self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar));self.csrf=''
 def req(self,path,method='GET',body=None,expected=200,csrf=True,headers=None,raw=False):
  payload=body if isinstance(body,bytes) else json.dumps(body,ensure_ascii=False).encode() if body is not None else None
  heads={'Content-Type':'application/json',**(headers or {})}
  if method!='GET' and csrf:heads['X-CSRF-TOKEN']=self.csrf
  request=urllib.request.Request(BASE+path,data=payload,headers=heads,method=method)
  try:r=self.opener.open(request,timeout=30)
  except urllib.error.HTTPError as err:r=err
  data=r.read()
  assert r.status==expected,(path,r.status,expected,data[:300])
  if raw:return data,r.headers
  result=json.loads(data) if data else None
  return result
 def session(self):
  s=self.req('/api/session');self.csrf=s['csrf'];return s
 def register(self,name):
  self.session();self.email=name.lower().replace(' ','-')+'-'+uuid.uuid4().hex[:7]+'@example.test';self.password='QA-'+uuid.uuid4().hex
  self.req('/api/register','POST',{'name':name,'email':self.email,'password':self.password,'shopName':'Shop '+name});return self.session()

log=open(RUN/'server.log','wb')
env={**os.environ,'ASPNETCORE_ENVIRONMENT':'Development','Testing__EnableFixtures':'true','Storage__Path':str(RUN/'data'),'ASPNETCORE_URLS':BASE}
proc=subprocess.Popen(['dotnet',str(ASSEMBLY)],cwd=ASSEMBLY.parent,env=env,stdout=log,stderr=log)
try:
 for _ in range(100):
  try:
   with urllib.request.urlopen(BASE+'/health',timeout=1) as r:
    if r.status==200:
     health=json.loads(r.read())
     assert health.get('database')=='ok', health
     break
  except Exception:
   if proc.poll() is not None:raise RuntimeError('Test server exited: '+str(RUN/'server.log'))
   time.sleep(.15)
 else:raise RuntimeError('Test server failed to start: '+str(RUN/'server.log'))
 check(True,'health endpoint reports database ok')
 guest=Client();guest.session();guest.req('/api/bootstrap',expected=401);check(True,'anonymous API blocked')
 guest.req('/api/register','POST',{'name':'x'},expected=400,csrf=False);check(True,'CSRF enforced for registration')
 a=Client();sa=a.register('Owner A');b=Client();sb=b.register('Owner B');check(sa['user']['id']!=sb['user']['id'],'independent accounts created')
 check(not sa['isSiteOwner'] and not sb['isSiteOwner'],'shop ownership does not grant public CV edit rights')
 b.req('/api/profile','PUT',{'name':'unauthorized'},expected=403);check(True,'ordinary shop owner cannot change public profile')
 guest.req('/api/profile','PUT',{'name':'unauthorized'},expected=401);check(True,'anonymous public profile changes blocked')
 a.req('/api/site-owner/setup','POST',{'name':'Owner A','email':a.email,'password':a.password});sa=a.session();check(sa['isSiteOwner'],'explicit localhost setup grants website owner')
 b.req('/api/site-owner/setup','POST',{'name':'Owner B','email':b.email,'password':b.password},expected=403);check(True,'website owner setup closes after first use')
 profile={'name':'Đỗ Quốc Tú QA','headline':'QA profile','bio':'<script>safe text</script>','education':'Test university','experience':'QA','skills':'C#','projects':'Tú Space','location':'','email':'public@example.test','github':'https://github.com/example','linkedIn':'','photo':''}
 a.req('/api/profile','PUT',profile);check(guest.req('/api/public/profile')['name']==profile['name'],'owner profile changes become publicly readable')
 a.req('/api/profile','PUT',{**profile,'github':'javascript:alert(1)'},expected=400);check(True,'unsafe CV profile links rejected')
 a.req('/api/profile','PUT',{**profile,'photo':'data:image/svg+xml;base64,PHN2Zz4='},expected=400);check(True,'executable profile image format rejected')
 a.req('/api/profile','PUT',{**profile,'headline':None},expected=400);check(True,'null public profile fields rejected cleanly')
 a.req('/api/records','POST',{'kind':'note','title':'A secret','body':'private A','status':'todo','tags':''});a_data=a.req('/api/bootstrap');private=a_data['records'][0]
 check(not b.req('/api/bootstrap')['records'],'personal records isolated across tenants')
 b.req('/api/records/'+private['id'],'PATCH',private,expected=404);check(True,'cross-tenant update rejected')
 b.req('/api/records/'+private['id'],'DELETE');check(len(a.req('/api/bootstrap')['records'])==1,'cross-tenant deletion has no effect')
 ch=a_data['channels'][0];payload={'channelId':ch['id'],'name':'Khách kiểm thử','externalId':'customer-1','content':'Xin tư vấn','messageId':'incoming-1'}
 a.req('/api/simulate','POST',payload);a.req('/api/simulate','POST',payload);data=a.req('/api/bootstrap');check(len(data['messages'])==1,'incoming deduplication')
 conv=data['conversations'][0];check(conv['status']=='pending' and conv['unread']==1,'incoming sets pending and unread')
 # A second F5 instance must be rejected before recovery can mark live sends failed.
 message_id=data['messages'][0]['id'];database=RUN/'data/inbox.db'
 with sqlite3.connect(database) as database_connection:
  original=database_connection.execute('select Status from Messages where Id=?',(message_id,)).fetchone()[0]
  database_connection.execute("update Messages set Status='sending' where Id=?",(message_id,))
 try:
  duplicate=subprocess.run(['dotnet',str(ASSEMBLY),'--urls','http://localhost:5197'],cwd=ASSEMBLY.parent,env=env,capture_output=True,timeout=25)
  check(duplicate.returncode==1 and a.req('/health')['database']=='ok','second application instance exits cleanly while the first stays healthy')
  with sqlite3.connect(database) as database_connection:
   check(database_connection.execute('select Status from Messages where Id=?',(message_id,)).fetchone()[0]=='sending','duplicate startup cannot fail a live in-flight message before obtaining the instance lock')
  config_file=RUN/'data/site-private.json';before_config=config_file.read_bytes()
  cli=subprocess.run(['dotnet',str(ASSEMBLY),'--configure-gemini'],input=b'qa-not-a-real-key-12345678901234567890\n',cwd=ASSEMBLY.parent,env=env,capture_output=True,timeout=25)
  check(cli.returncode==1 and config_file.read_bytes()==before_config,'CLI cannot overwrite private configuration while the application owns the data lock')
 finally:
  with sqlite3.connect(database) as database_connection:database_connection.execute('update Messages set Status=? where Id=?',(original,message_id))

 mid=uuid.uuid4().hex;msg={'conversationId':conv['id'],'content':'Chào bạn','direction':'out','clientId':mid}
 sent=a.req('/api/messages','POST',msg);sent2=a.req('/api/messages','POST',msg);check(sent['status']=='sent' and sent['id']==sent2['id'],'reply and client idempotency')
 note=a.req('/api/messages','POST',{**msg,'content':'Nội bộ','direction':'note','clientId':uuid.uuid4().hex});check(note['status']=='saved' and note['direction']=='note','internal note saved')
 a.req('/api/conversations/'+conv['id'],'PATCH',{'status':'resolved'});a.req('/api/simulate','POST',{**payload,'content':'Khách nhắn lại','messageId':'incoming-2'});data=a.req('/api/bootstrap');check(data['conversations'][0]['status']=='pending','customer reply reopens resolved conversation')
 b.req('/api/conversations/'+conv['id'],'PATCH',{'status':'resolved'},expected=404);check(True,'cross-tenant conversation inaccessible')
 check('tokenEncrypted' not in json.dumps(data),'channel credentials excluded from bootstrap')
 staff=Client();staffsession=staff.register('Staff');invite=a.req('/api/invitations','POST',{'email':staff.email});token=invite['path'].split('invite=')[1]
 joined=staff.req('/api/join','POST',{'token':token});staff.req('/api/switch','POST',{'shopId':joined['shopId']});staff.session();check(staff.req('/api/bootstrap')['role']=='agent','invitation and workspace switching')
 staff.req('/api/join','POST',{'token':token},expected=400);check(True,'invitation is single use')
 staff.req('/api/channels','POST',{'type':'telegram','name':'Forbidden'},expected=403);check(True,'staff cannot create channels')
 a.req('/api/conversations/'+conv['id'],'PATCH',{'assigneeId':sb['user']['id']},expected=400);check(True,'cannot assign users outside shop')
 a.req('/api/conversations/'+conv['id'],'PATCH',{'assigneeId':sa['user']['id']});check(not staff.req('/api/bootstrap')['conversations'],'staff cannot see another agents conversation')
 staff.req('/api/messages','POST',{**msg,'clientId':uuid.uuid4().hex},expected=404);check(True,'staff cannot reply to another agents conversation')
 staff.req('/api/records','POST',{'kind':'note','title':'Staff private','body':'private','status':'todo','tags':''});check(all(r['title']!='Staff private' for r in a.req('/api/bootstrap')['records']),'staff personal records hidden from shop owner')
 member=next(m for m in a.req('/api/bootstrap')['members'] if m['userId']==staffsession['user']['id']);a.req('/api/members/'+member['id'],'PATCH',{'active':False});staff.req('/api/bootstrap',expected=403);check(True,'disabled membership immediately blocks API')
 for kind in ['task','event','finance','habit','bookmark']:
  record={'kind':kind,'title':'QA '+kind,'body':'https://example.com' if kind=='bookmark' else 'content','status':'income' if kind=='finance' else 'todo','tags':'QA','amount':1000,'date':'2026-12-02T12:00:00Z'}
  r=a.req('/api/records','POST',record);a.req('/api/records/'+r['id'],'PATCH',{**record,'title':'Updated '+kind});check(any(x['id']==r['id'] and x['title']=='Updated '+kind for x in a.req('/api/bootstrap')['records']),kind+' create and update');a.req('/api/records/'+r['id'],'DELETE');check(not any(x['id']==r['id'] for x in a.req('/api/bootstrap')['records']),kind+' delete')
 a.req('/api/records','POST',{'kind':'bookmark','title':'Bad URL','body':'javascript:alert(1)','status':'todo'},expected=400);check(True,'unsafe bookmark scheme rejected')
 # Webhook payload fixtures use dummy secrets and never call external platforms.
 for typ in ['telegram','facebook','instagram','zalo','tiktok']:
  channel=a.req('/api/channels','POST',{'type':typ,'name':'QA '+typ});cid=channel['id'];secret='qa-secret-123456789';verify='qa-verify-123456789'
  a.req('/api/channels/'+cid,'PATCH',{'name':'QA '+typ,'externalId':'1234567','token':'dummy-token','appSecret':secret,'verifyToken':verify,'apiVersion':'v27.0'})
  if typ=='telegram':payload={'update_id':1,'message':{'message_id':42,'chat':{'id':99},'from':{'first_name':'QA Telegram'},'text':'Telegram test'}}
  elif typ=='zalo':payload={'app_id':'123','timestamp':'1796212800000','event_name':'user_send_text','sender':{'id':'99'},'recipient':{'id':'1234567'},'message':{'msg_id':'zalo-mid','text':'Zalo test'}}
  elif typ=='tiktok':payload={'event':'im_receive_msg','user_openid':'1234567','from_user_id':'user-99','content':json.dumps({'conversation_id':'conversation-tiktok','message_id':'tiktok-mid','text':{'body':'TikTok test'}})}
  else:payload={'object':'page' if typ=='facebook' else 'instagram','entry':[{'id':'1234567','messaging':[{'sender':{'id':'99'},'recipient':{'id':'1234567'},'message':{'mid':typ+'-mid','text':typ+' test'}}]}]}
  raw=json.dumps(payload,separators=(',',':')).encode()
  if typ=='telegram':headers={'X-Telegram-Bot-Api-Secret-Token':verify}
  elif typ=='zalo':headers={'X-ZEvent-Signature':'mac='+hashlib.sha256((payload['app_id']+raw.decode()+payload['timestamp']+secret).encode()).hexdigest()}
  elif typ=='tiktok':
   stamp=str(int(time.time()));headers={'TikTok-Signature':'t='+stamp+',s='+hmac.new(secret.encode(),stamp.encode()+b'.'+raw,hashlib.sha256).hexdigest()}
  else:headers={'X-Hub-Signature-256':'sha256='+hmac.new(secret.encode(),raw,hashlib.sha256).hexdigest()}
  guest.req('/webhooks/'+cid,'POST',raw,expected=401,csrf=False);before=len(a.req('/api/bootstrap')['messages']);guest.req('/webhooks/'+cid,'POST',raw,headers=headers,csrf=False);guest.req('/webhooks/'+cid,'POST',raw,headers=headers,csrf=False);after=a.req('/api/bootstrap');check(len(after['messages'])==before+1,typ+' signature verification and replay deduplication');check(next(c for c in after['channels'] if c['id']==cid)['status']=='active',typ+' valid webhook confirms activity')
  if typ in ['facebook','instagram']:
   raw_response,_=guest.req('/webhooks/'+cid+'?hub.mode=subscribe&hub.verify_token='+verify+'&hub.challenge=1234',raw=True);check(raw_response==b'1234',typ+' webhook challenge')
 # Private upload test through multipart request.
 boundary='TuInboxQA';upload=(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="test.txt"\r\nContent-Type: text/plain\r\n\r\nprivate file\r\n--{boundary}--\r\n').encode()
 f=a.req('/api/files','POST',upload,headers={'Content-Type':'multipart/form-data; boundary='+boundary});content,_=a.req('/api/files/'+f['id'],raw=True);check(content==b'private file','private file upload and download');b.req('/api/files/'+f['id'],expected=404);check(True,'file authorization across tenants')
 check(a.req('/api/bootstrap')['storageUsedBytes']==len(b'private file'),'storage quota usage tracked')
 (RUN/'data'/'files'/f['id']).unlink();a.req('/api/files/'+f['id'],expected=404);check(True,'missing physical file returns 404 cleanly')
 a.req('/api/files/'+f['id'],'DELETE');a.req('/api/files/'+f['id'],expected=404);check(True,'file deletion')
 # Attachment metadata parsing for incoming webhook channels.
 tg_ch=a.req('/api/channels','POST',{'type':'telegram','name':'QA TG Media'});a.req('/api/channels/'+tg_ch['id'],'PATCH',{'name':'QA TG Media','externalId':'tg','token':'dummy','appSecret':'','verifyToken':'qa-verify-media-12345'})
 tg_doc={'update_id':2,'message':{'message_id':99,'chat':{'id':501},'from':{'first_name':'MediaUser'},'document':{'file_name':'bao-cao.pdf'}}}
 guest.req('/webhooks/'+tg_ch['id'],'POST',json.dumps(tg_doc).encode(),headers={'X-Telegram-Bot-Api-Secret-Token':'qa-verify-media-12345'},csrf=False)
 check(any('[Tệp: bao-cao.pdf — xem trên Telegram]' in m['content'] for m in a.req('/api/bootstrap')['messages']),'telegram attachment metadata parsed safely')
 # Focus record persistence.
 focus_rec=a.req('/api/records','POST',{'kind':'focus','title':'Phiên tập trung 25 phút','body':'Pomodoro','status':'done','tags':'25p','date':'2026-12-03T10:00:00Z'})
 check(any(r['id']==focus_rec['id'] and r['kind']=='focus' for r in a.req('/api/bootstrap')['records']),'focus session record persisted')
 # Account recovery codes lifecycle.
 a.req('/api/recovery-codes/regenerate','POST',{'currentPassword':'wrong-password'},expected=401);check(True,'recovery code generation verifies current password')
 rc=a.req('/api/recovery-codes/regenerate','POST',{'currentPassword':a.password});codes=rc['codes'];check(len(codes)==8 and a.session()['recoveryCodesCount']==8,'generates 8 one-time recovery codes')
 new_pass='Recovered-'+uuid.uuid4().hex
 guest.req('/api/recover-password','POST',{'email':a.email,'code':'BAD-CODE-0000','newPassword':new_pass},expected=401);check(True,'invalid recovery code rejected')
 guest.req('/api/recover-password','POST',{'email':a.email,'code':codes[0],'newPassword':new_pass});check(True,'valid recovery code resets password')
 a.req('/api/bootstrap',expected=401);check(True,'password recovery invalidates prior session')
 guest.req('/api/recover-password','POST',{'email':a.email,'code':codes[0],'newPassword':'Another-'+uuid.uuid4().hex},expected=401);check(True,'recovery code cannot be reused')
 a.session();a.req('/api/login','POST',{'email':a.email,'password':new_pass});a.password=new_pass;check(a.session()['recoveryCodesCount']==7,'login works with recovered password and tracks remaining codes')
 exported,_=a.req('/api/export-inbox',raw=True);check(b'PasswordHash' not in exported and b'tokenEncrypted' not in exported,'inbox export contains no account or channel secrets')
 a.req('/api/ai','POST',{'prompt':'test'},expected=503);check(True,'unconfigured AI returns explicit error')
 knowledge=a.req('/api/knowledge');check(knowledge['site']=='Tú Space' and 'products' not in knowledge and 'techlaptop' not in json.dumps(knowledge).lower(),'chatbot knowledge contains no inherited storefront data')
 answer=a.req('/api/chatbot/knowledge','POST',{'prompt':'Ai có thể chỉnh sửa CV?'});check('chủ website' in answer['answer'] and answer['sources'],'knowledge chatbot answers from Tu Space sources')
 guest.req('/api/chatbot/knowledge','POST',{'prompt':'test'},expected=401);check(True,'knowledge chat requires authenticated session')
 for url in ['https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M','https://www.youtube.com/watch?v=M7lc1UVf-VE','https://youtu.be/M7lc1UVf-VE','https://www.youtube.com/playlist?list=PLtest123']:
  r=a.req('/api/records','POST',{'kind':'music','title':'Test music','body':url,'status':'todo','tags':''});check(r['body']==url,'supported music URL saved');b.req('/api/records/'+r['id'],'PATCH',{**r,'title':'stolen'},expected=404)
 for url in ['javascript:alert(1)','http://youtu.be/M7lc1UVf-VE','https://open.spotify.com.evil.test/track/abc','https://www.youtube.com/watch?v=bad']:
  a.req('/api/records','POST',{'kind':'music','title':'Bad','body':url,'status':'todo'},expected=400);check(True,'unsafe or invalid music URL rejected')
 history=a.req('/api/records','POST',{'kind':'chat','title':'Private assistant history','body':'{"mode":"knowledge","messages":[]}','status':'todo','tags':''});check(not any(r['id']==history['id'] for r in b.req('/api/bootstrap')['records']),'assistant histories private to account and workspace')
 dummy_key='dummy-key-'+uuid.uuid4().hex;b.req('/api/gemini-key','POST',{'key':dummy_key});check(b.session()['geminiConfigured'],'per-user Gemini key can be configured');check(dummy_key not in (RUN/'data'/'site-private.json').read_text(),'Gemini key stored encrypted');check(not a.session()['geminiConfigured'],'another account cannot use the configured Gemini key');b.req('/api/gemini-key','DELETE');check(not b.session()['geminiConfigured'],'removing personal Gemini key disables connection')
 cv,_=guest.req('/cv.html',raw=True);check(b'data-profile-name' in cv,'public CV page is served')
 appjs,headers=guest.req('/app.js',raw=True);check(b'configureExtensions' in appjs and b'extensions.js' in appjs,'deployed application includes extension module bindings');check('https://open.spotify.com' in headers.get('Content-Security-Policy','') and 'https://www.youtube-nocookie.com' in headers.get('Content-Security-Policy',''),'content policy permits only the supported external players')
 extjs,_=guest.req('/extensions.js',raw=True);check(b'TechLaptop' not in extjs,'published extension source contains no inherited brand')
 # Persistence & legacy schema migration verification across restarts on the same isolated database.
 proc.terminate();proc.wait(timeout=15)
 with sqlite3.connect(RUN/'data'/'inbox.db') as con:
  con.execute('DROP TABLE IF EXISTS "RecoveryCodes"')
  con.execute('DROP TABLE IF EXISTS "SchemaMigrations"')
  con.commit()
 proc=subprocess.Popen(['dotnet',str(ASSEMBLY)],cwd=ASSEMBLY.parent,env=env,stdout=log,stderr=log)
 for _ in range(100):
  try:
   with urllib.request.urlopen(BASE+'/health',timeout=1) as r:
    if r.status==200:break
  except Exception:time.sleep(.15)
 check(any(r['id']==private['id'] for r in a.req('/api/bootstrap')['records']),'database and authenticated session survive restart')
 check(a.session()['recoveryCodesCount']==0 and len(a.req('/api/recovery-codes/regenerate','POST',{'currentPassword':a.password})['codes'])==8,'migrator upgrades pre-migration sqlite database without losing data')
 a.req('/api/logout','POST',{});a.req('/api/bootstrap',expected=401);check(True,'logout invalidates browser session')
 print(f'\n{count} integration checks passed. No external messages sent.',flush=True)
 (RUN/'result.json').write_text(json.dumps({'passed':count,'externalMessagesSent':0,'database':str(RUN/'data'/'inbox.db')},indent=2),encoding='utf-8')
finally:
 if proc.poll() is None:proc.terminate();proc.wait(timeout=15)
 log.close()
