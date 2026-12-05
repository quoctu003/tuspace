"""Real database-backed contact chat and extended profile tests; no external APIs."""
from pathlib import Path
import os,subprocess,json,uuid,time,urllib.request,urllib.error,http.cookiejar
root=Path(__file__).resolve().parents[1];assembly=Path(os.environ.get('TUSPACE_TEST_ASSEMBLY',str(root/'tests/.qa/build/TuInbox.dll')))
run=root/'tests/.qa'/('website-'+uuid.uuid4().hex);run.mkdir(parents=True)
env={**os.environ,'ASPNETCORE_ENVIRONMENT':'Development','Storage__Path':str(run/'data'),'ASPNETCORE_URLS':'http://localhost:5194'}
password='QA-'+uuid.uuid4().hex
setup=subprocess.run(['dotnet',str(assembly),'--provision-owner'],input=json.dumps({'username':'web-owner','password':password,'name':'Website QA'}).encode(),cwd=assembly.parent,env=env,capture_output=True,timeout=35);assert setup.returncode==0
count=0
def check(ok,label):
 global count
 assert ok,label
 count+=1;print('PASS '+label,flush=True)
class Client:
 def __init__(self):self.jar=http.cookiejar.CookieJar();self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar));self.csrf=''
 def req(self,path,method='GET',body=None,status=200):
  request=urllib.request.Request('http://localhost:5194'+path,data=json.dumps(body).encode() if body is not None else None,method=method,headers={'Content-Type':'application/json','X-CSRF-TOKEN':self.csrf})
  try:r=self.opener.open(request,timeout=30)
  except urllib.error.HTTPError as e:r=e
  data=r.read();assert r.status==status,(path,r.status,status,data[:300])
  return json.loads(data) if data else None
 def session(self):s=self.req('/api/session');self.csrf=s['csrf'];return s
 def chat(self):s=self.req('/api/public/chat');self.csrf=s['csrf'];return s
log=open(run/'server.log','wb');proc=subprocess.Popen(['dotnet',str(assembly)],cwd=assembly.parent,env=env,stdout=log,stderr=log)
try:
 for _ in range(100):
  try:urllib.request.urlopen('http://localhost:5194/health',timeout=1).close();break
  except Exception:
   if proc.poll() is not None:raise RuntimeError(str(run/'server.log'))
   time.sleep(.15)
 owner=Client();owner.session();owner.req('/api/login','POST',{'identifier':'web-owner','password':password});owner.session()
 check(not owner.req('/api/bootstrap')['channels'],'fresh real workspace starts without sample channels')
 owner.req('/api/seed','POST',{},404);owner.req('/api/simulate','POST',{},404);check(True,'fixture endpoints disabled in ordinary runtime')
 owner.req('/api/channels','POST',{'type':'simulator','name':'No demo'},400);check(True,'ordinary runtime cannot create simulated channel')
 profile=owner.req('/api/public/profile');profile.update({'roles':'Người xây dựng Tú Space','languages':'Tiếng Việt','defaultSeason':'thu','autoSeason':False,'motionEnabled':True,'contactEnabled':True,'featuredProjects':[{'title':'Real project','category':'Web','description':'Owner content','tags':'C#, JS','url':'/app.html','sourceUrl':'https://github.com/example/project'}],'skillGroups':[{'title':'Web','items':[{'name':'C#','level':70},{'name':'HTML','level':None}]}],'milestones':[{'period':'2026','title':'Tú Space','description':'Ứng dụng cá nhân'}]})
 owner.req('/api/profile','PUT',profile);published=Client().req('/api/public/profile');check(published['featuredProjects'][0]['title']=='Real project' and published['skillGroups'][0]['items'][0]['level']==70,'owner structured portfolio content persists publicly')
 owner.req('/api/profile','PUT',{**profile,'featuredProjects':[{**profile['featuredProjects'][0],'url':'//evil.example/path'}]},400);check(True,'portfolio rejects protocol-relative external project link')
 owner.req('/api/profile','PUT',{**profile,'skillGroups':[{'title':'Bad','items':[{'name':'Skill','level':101}]}]},400);check(True,'portfolio rejects invalid skill percentage')
 owner.req('/api/profile','PUT',{**profile,'milestones':[None]},400);check(True,'portfolio rejects null repeater item safely')
 a=Client();b=Client();check(a.chat()['messages']==[],'new visitor receives only an empty private thread')
 body={'name':'Visitor A','email':'visitor-a@example.test','content':'Xin chào từ trang chủ','clientId':'one','website':''}
 a.req('/api/public/chat','POST',body);a.req('/api/public/chat','POST',body);data=owner.req('/api/bootstrap');conv=data['conversations'][0]
 check(len(data['messages'])==1 and data['channels'][0]['type']=='website' and conv['status']=='pending','real website contact enters owner inbox and is deduplicated')
 check(data['contacts'][0]['email']==body['email'],'real contact name and email reach authorized owner')
 check(b.chat()['messages']==[],'another visitor cannot read the first visitors conversation')
 outsider=Client();outsider.session();outsider.req('/api/public/chat','POST',body,401);check(True,'sending without visitor session is rejected')
 outsider.req('/api/register','POST',{'name':'Other shop','email':'other@example.test','password':password,'shopName':'Other'});outsider.session();check(not outsider.req('/api/bootstrap')['conversations'],'another workspace cannot read website leads')
 outsider.req('/api/messages','POST',{'conversationId':conv['id'],'content':'forbidden','clientId':'forbidden','direction':'out'},404);check(True,'another account cannot answer owner website lead')
 reply=owner.req('/api/messages','POST',{'conversationId':conv['id'],'content':'Chào bạn, mình đã nhận được tin.','clientId':'reply-one','direction':'out'});check(reply['status']=='sent','owner replies using real website transport')
 owner.req('/api/messages','POST',{'conversationId':conv['id'],'content':'private internal note','clientId':'note-one','direction':'note'})
 public=a.chat()['messages'];check(len(public)==2 and public[-1]['content']==reply['content'] and all(m['content']!='private internal note' for m in public),'visitor receives owner reply without internal notes')
 owner.req('/api/conversations/'+conv['id'],'PATCH',{'status':'resolved'});a.req('/api/public/chat','POST',{**body,'clientId':'two','content':'Khách nhắn tiếp'});check(owner.req('/api/bootstrap')['conversations'][0]['status']=='pending','new website message reopens resolved conversation')
 owner.req('/api/profile','PUT',{**profile,'contactEnabled':False});check(not b.chat()['enabled'],'owner can close public contact widget');a.req('/api/public/chat','POST',{**body,'clientId':'three'},503)
 c=owner.req('/api/channels','POST',{'type':'telegram','name':'Bot unconfigured'});owner.req('/api/channels/'+c['id']+'/check','POST',{},400);check(True,'connection check never confirms missing credentials')
 owner.req('/api/channels/'+c['id'],'PATCH',{'name':'Bot','token':'dummy-test-token','verifyToken':'qa-verify-token-123456'})
 owner.req('/api/channels/'+c['id']+'/disconnect','POST',{});ch=next(x for x in owner.req('/api/bootstrap')['channels'] if x['id']==c['id']);check(ch['status']=='disabled' and not ch['configured'],'disconnect removes server token while retaining channel history')
 pub_ai=Client();pub_ai.session();ans=pub_ai.req('/api/public/assistant','POST',{'prompt':'Giới thiệu các dự án GitHub của Quốc Tú'});check(ans['text'] and 'Real project' in ans['text'],'public assistant utility never fails and answers from grounded profile even without external API key')
 print(f'\n{count} website and production-mode feature checks passed.',flush=True)
finally:proc.terminate();proc.wait(timeout=15);log.close()
