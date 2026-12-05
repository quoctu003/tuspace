"""Isolated social authorization/access control/webhook tests; no platform API calls."""
from pathlib import Path
import hashlib,hmac,http.cookiejar,json,os,subprocess,time,urllib.error,urllib.parse,urllib.request,uuid
root=Path(__file__).resolve().parents[1]
assembly=Path(os.environ.get('TUSPACE_TEST_ASSEMBLY',str(root/'outputs/publish/TuInbox.dll')))
run=root/'tests/.qa'/('social-api-'+uuid.uuid4().hex);run.mkdir(parents=True)
base='http://localhost:5196';password='QA-'+uuid.uuid4().hex;count=0
env={**os.environ,'ASPNETCORE_ENVIRONMENT':'Development','Storage__Path':str(run/'data'),'ASPNETCORE_URLS':base,'PublicOrigin':'https://tuspace.example'}
setup=subprocess.run(['dotnet',str(assembly),'--provision-owner'],input=json.dumps({'username':'social-owner','password':password,'name':'Social QA'}).encode(),cwd=assembly.parent,env=env,capture_output=True,timeout=35);assert setup.returncode==0
def check(ok,label):
 global count
 assert ok,label
 count+=1;print('PASS '+label,flush=True)
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
class Client:
 def __init__(self):self.jar=http.cookiejar.CookieJar();self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar),NoRedirect());self.csrf=''
 def req(self,path,method='GET',body=None,status=200,headers=None,raw=False,csrf=True):
  payload=body if isinstance(body,bytes) else json.dumps(body).encode() if body is not None else None
  heads={'Content-Type':'application/json',**({'X-CSRF-TOKEN':self.csrf} if csrf else {}),**(headers or {})}
  request=urllib.request.Request(base+path,data=payload,method=method,headers=heads)
  try:r=self.opener.open(request,timeout=30)
  except urllib.error.HTTPError as e:r=e
  data=r.read();assert r.status==status,(path,r.status,status,data[:200])
  return (data,r.headers) if raw else json.loads(data) if data else None
 def session(self):s=self.req('/api/session');self.csrf=s['csrf'];return s
log=open(run/'server.log','wb');proc=subprocess.Popen(['dotnet',str(assembly)],cwd=assembly.parent,env=env,stdout=log,stderr=log)
try:
 for _ in range(100):
  try:urllib.request.urlopen(base+'/health',timeout=1).close();break
  except Exception:
   if proc.poll() is not None:raise RuntimeError(str(run/'server.log'))
   time.sleep(.15)
 guest=Client();guest.session();guest.req('/api/admin/social-apps',status=401);check(True,'anonymous social app configuration is blocked')
 owner=Client();owner.session();owner.req('/api/login','POST',{'identifier':'social-owner','password':password});session=owner.session()
 other=Client();other.session();other.req('/api/register','POST',{'name':'Other','email':'other@example.test','password':password,'shopName':'Other'});other.session();other.req('/api/admin/social-apps',status=403);other.req('/api/admin/social-apps/facebook','PUT',{},status=403);check(True,'ordinary shop owner cannot read or change global OAuth app settings')
 config={'clientId':'123456','secret':'test-client-secret','apiVersion':'v27.0','configId':''}
 owner.req('/api/admin/social-apps/facebook','PUT',config,status=400,csrf=False);check(True,'CSRF protects application secret updates')
 owner.req('/api/admin/social-apps/facebook','PUT',config)
 saved=owner.req('/api/admin/social-apps');facebook=next(p for p in saved['providers'] if p['provider']=='facebook')
 check(facebook['ready'] and facebook['hasSecret'] and 'test-client-secret' not in json.dumps(saved),'admin receives connection readiness without client secret')
 check('test-client-secret' not in (run/'data/site-private.json').read_text(),'OAuth app secret is encrypted at rest')
 config['secret']='';owner.req('/api/admin/social-apps/facebook','PUT',config);check(owner.req('/api/social/status')['providers'][0]['ready'],'blank secret preserves configured app')
 owner.req('/api/social/zalo/start','POST',{},status=400);check(True,'unsupported OAuth providers never produce a fake login flow')
 profile=owner.req('/api/public/profile');profile.update({'defaultSeason':'ha','autoSeason':False,'motionEnabled':False});changed=owner.req('/api/profile','PUT',profile)
 check(changed['defaultSeason']=='ha' and changed['motionEnabled'] is True,'owner chooses season while background motion stays automatic')
 other.req('/api/profile','PUT',profile,status=403);check(True,'season editing remains exclusive to website owner')
 start=owner.req('/api/social/facebook/start','POST',{});url=urllib.parse.urlparse(start['url']);query=urllib.parse.parse_qs(url.query);state=query['state'][0]
 check(url.hostname=='www.facebook.com' and 'pages_messaging' in query['scope'][0] and 'test-client-secret' not in start['url'],'login starts at official Facebook consent with no secret in URL')
 owner.req('/oauth/facebook/callback?state='+state+'&error=access_denied',status=400);check(True,'callback refuses missing Secure correlation cookie')
 cookies='; '.join(c.name+'='+c.value for c in owner.jar)
 owner.req('/oauth/instagram/callback?state='+state+'&error=access_denied',status=400,headers={'Cookie':cookies});check(True,'callback cannot switch the provider bound to state')
 _,headers=owner.req('/oauth/facebook/callback?state='+state+'&error=access_denied',status=302,headers={'Cookie':cookies},raw=True)
 check(headers['Location']=='/app.html?connection=cancelled#channels','denied consent returns safely to channel screen')
 owner.req('/oauth/facebook/callback?state='+state+'&error=access_denied',status=400,headers={'Cookie':cookies});check(True,'callback state cannot be replayed')
 verify=facebook['verifyToken'];data,_=guest.req('/webhooks/meta?hub.mode=subscribe&hub.verify_token='+verify+'&hub.challenge=12345',raw=True)
 check(data==b'12345','shared Meta webhook verifies configured challenge')
 guest.req('/webhooks/meta?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345',status=401);check(True,'shared webhook rejects an incorrect verify token')
 channel=owner.req('/api/channels','POST',{'type':'facebook','name':'Page QA'})['id']
 owner.req('/api/channels/'+channel,'PATCH',{'name':'Page QA','externalId':'page-1','apiVersion':'v27.0','token':'test-page-token','appSecret':'test-client-secret','status':'configured'})
 impostor=other.req('/api/channels','POST',{'type':'facebook','name':'Unverified duplicate Page ID'})['id']
 other.req('/api/channels/'+impostor,'PATCH',{'name':'Unverified duplicate Page ID','externalId':'page-1','apiVersion':'v27.0','token':'invalid-token','appSecret':'another-app-secret','status':'configured'},status=409)
 check(True,'another workspace cannot claim the same platform account ID')
 payload=json.dumps({'object':'page','entry':[{'id':'page-1','messaging':[{'sender':{'id':'visitor-1'},'recipient':{'id':'page-1'},'message':{'mid':'new-message-1','text':'Hello from linked Page'}}]}]},separators=(',',':')).encode()
 guest.req('/webhooks/meta','POST',payload,status=401,csrf=False);check(True,'unsigned Meta webhook cannot inject messages')
 signature='sha256='+hmac.new(b'test-client-secret',payload,hashlib.sha256).hexdigest()
 for _ in range(2):guest.req('/webhooks/meta','POST',payload,headers={'X-Hub-Signature-256':signature},csrf=False)
 inbox=owner.req('/api/bootstrap');check(len(inbox['messages'])==1 and inbox['conversations'][0]['unread']==1,'signed shared webhook routes incoming message and ignores duplicate delivery')
 check(not other.req('/api/bootstrap')['messages'],'another workspace with a copied Page ID cannot receive or block signed messages')
 other.req('/api/channels/'+channel+'/sync','POST',{},status=404);check(True,'cross-workspace history sync is blocked before any remote API call')
 owner.req('/api/channels/'+channel+'/disconnect','POST',{});guest.req('/webhooks/meta','POST',payload,headers={'X-Hub-Signature-256':signature},csrf=False)
 check(len(owner.req('/api/bootstrap')['messages'])==1,'disconnect preserves history and prevents new shared-webhook ingestion')
 print(str(count)+' social API checks passed. No live platform was contacted.')
finally:
 proc.terminate()
 try:proc.wait(timeout=8)
 except subprocess.TimeoutExpired:proc.kill();proc.wait()
 log.close()
