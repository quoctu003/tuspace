"""Provisioning, legacy upgrade and website admin checks in a disposable database."""
from pathlib import Path
import subprocess, os, json, uuid, urllib.request, urllib.error, http.cookiejar, time, sqlite3
root=Path(__file__).resolve().parents[1]
assembly=Path(os.environ.get('TUSPACE_TEST_ASSEMBLY',str(root/'tests/.qa/build/TuInbox.dll')))
run=root/'tests/.qa'/('owner-'+uuid.uuid4().hex);run.mkdir(parents=True)
env={**os.environ,'Storage__Path':str(run/'data'),'ASPNETCORE_ENVIRONMENT':'Development','ASPNETCORE_URLS':'http://localhost:5191'}
password='QA-'+uuid.uuid4().hex
provision={'username':'qa-owner','password':password,'name':'Owner QA'}
count=0
def check(ok,label):
 global count
 assert ok,label
 count+=1;print('PASS '+label,flush=True)
result=subprocess.run(['dotnet',str(assembly),'--provision-owner'],input=json.dumps(provision).encode(),cwd=assembly.parent,env=env,capture_output=True,timeout=35)
check(result.returncode==0,'owner CLI creates account without opening public setup')
config=json.loads((run/'data/site-private.json').read_text())
with sqlite3.connect(run/'data/inbox.db') as db:
 row=db.execute('select Id,UserName,PasswordHash from Accounts').fetchone()
 check(row[1]=='qa-owner' and row[2]!=password and ':' in row[2] and config['OwnerAccountId']==row[0],'owner identity and salted password hash persist')
 check(password not in (run/'data/site-private.json').read_text(),'password absent from site configuration')
# Reconfigure same owner; refuse replacement with a different username.
again=subprocess.run(['dotnet',str(assembly),'--provision-owner'],input=json.dumps(provision).encode(),cwd=assembly.parent,env=env,capture_output=True,timeout=35)
check(again.returncode==0,'same owner provisioning is repeatable')
other=subprocess.run(['dotnet',str(assembly),'--provision-owner'],input=json.dumps({**provision,'username':'different-owner'}).encode(),cwd=assembly.parent,env=env,capture_output=True,timeout=35)
check(other.returncode!=0 and json.loads((run/'data/site-private.json').read_text())['OwnerAccountId']==row[0],'CLI refuses to replace an established owner')
class Client:
 def __init__(self):
  self.jar=http.cookiejar.CookieJar();self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar));self.csrf=''
 def req(self,path,method='GET',body=None,status=200):
  payload=json.dumps(body).encode() if body is not None else None
  request=urllib.request.Request('http://localhost:5191'+path,data=payload,method=method,headers={'Content-Type':'application/json','X-CSRF-TOKEN':self.csrf})
  try:r=self.opener.open(request,timeout=30)
  except urllib.error.HTTPError as e:r=e
  data=r.read();assert r.status==status,(path,r.status,status,data[:300])
  return json.loads(data) if data else None
 def session(self):
  s=self.req('/api/session');self.csrf=s['csrf'];return s
log=open(run/'server.log','wb');proc=None
def start():
 global proc
 proc=subprocess.Popen(['dotnet',str(assembly)],cwd=assembly.parent,env=env,stdout=log,stderr=log)
 for _ in range(100):
  try:
   urllib.request.urlopen('http://localhost:5191/health',timeout=1).close();return
  except Exception:
   if proc.poll() is not None:raise RuntimeError('server exited: '+str(run/'server.log'))
   time.sleep(.15)
 raise RuntimeError('server timeout')
try:
 start();admin=Client();admin.session()
 admin.req('/api/login','POST',{'identifier':'QA-OWNER','password':password});s=admin.session()
 check(s['isSiteOwner'] and s['user']['userName']=='qa-owner' and not s['canSetupOwner'],'case-insensitive username login grants designated owner')
 admin.req('/api/login','POST',{'identifier':'qa-owner','password':'wrong-password'},401);check(True,'incorrect username password is rejected')
 overview=admin.req('/api/admin/overview');check(overview['counts']['accounts']==1 and overview['accounts'][0]['isSiteOwner'],'admin overview reports real account state')
 check('passwordHash' not in json.dumps(overview) and 'GeminiKeyEncrypted' not in json.dumps(overview),'admin API does not expose password hashes or keys')
 admin.req('/api/admin/accounts/'+s['user']['id'],'PATCH',{'disabled':True},400);check(True,'sole website owner cannot disable themselves')
 user=Client();user.session();user.req('/api/register','POST',{'name':'Member QA','email':'member@example.test','password':password,'shopName':'Member space'});us=user.session()
 user.req('/api/admin/overview',status=403);user.req('/api/admin/accounts/'+s['user']['id'],'PATCH',{'disabled':True},403);check(True,'ordinary account cannot inspect or change global accounts')
 user.req('/api/profile','PUT',{'name':'bad'},403);check(True,'ordinary account cannot edit public CV')
 admin.req('/api/admin/accounts/'+us['user']['id'],'PATCH',{'disabled':True});user.req('/api/bootstrap',status=401);check(True,'account suspension revokes existing session')
 user.session();user.req('/api/login','POST',{'identifier':'member@example.test','password':password},401);check(True,'suspended account cannot sign in again')
 admin.req('/api/admin/accounts/'+us['user']['id'],'PATCH',{'disabled':False});user.req('/api/login','POST',{'email':'member@example.test','password':password});user.session();check(True,'reenabled account can sign in with existing email')
 profile=admin.req('/api/public/profile');profile['headline']='Owner QA headline';admin.req('/api/profile','PUT',profile);check(Client().req('/api/public/profile')['headline']==profile['headline'],'username admin can publish CV changes')
 # Global settings are public-safe, owner-only and survive restarts.
 defaults=Client().req('/api/public/settings')
 check(defaults['registrationOpen'] and defaults['motionQuality']=='auto' and set(defaults)=={'productName','registrationOpen','accentTheme','motionQuality','announcement'},'public settings expose only appearance and registration preferences')
 settings={**defaults,'productName':'Owner QA space','accentTheme':'violet','motionQuality':'light','announcement':'<script>plain text</script>','registrationOpen':False}
 Client().req('/api/admin/settings','PUT',settings,401);check(True,'anonymous client cannot edit website settings')
 user.req('/api/admin/settings','PUT',settings,403);check(True,'registered user cannot edit global settings or acquire site ownership')
 token=admin.csrf;admin.csrf='';admin.req('/api/admin/settings','PUT',settings,400);admin.csrf=token;check(True,'admin settings require a valid antiforgery token')
 for patch in [{'accentTheme':'url(javascript:bad)'},{'motionQuality':'off'},{'productName':''},{'announcement':'x'*301},{'registrationOpen':'true'}]:
  admin.req('/api/admin/settings','PUT',{**settings,**patch},400)
 check(True,'settings reject injected colors, unsupported motion, empty name, long notice and nonboolean registration')
 check(admin.req('/api/admin/settings','PUT',settings)==settings,'owner saves validated website settings')
 check(Client().req('/api/public/settings')==settings and admin.session()['settings']==settings,'public and signed-in clients receive the same current settings')
 check(admin.req('/api/admin/overview')['settings']==settings,'admin overview reflects persisted settings')
 closed=Client();closed.session();closed.req('/api/register','POST',{'name':'Closed','email':'closed@example.test','password':password,'shopName':'Closed'},403);check(True,'closed registration is enforced by server')
 closed.req('/api/login','POST',{'identifier':'member@example.test','password':password});check(closed.session()['user'] is not None,'closing registration preserves existing user login')
 admin.req('/api/admin/settings','PUT',{**settings,'registrationOpen':True});check(Client().req('/api/public/settings')['registrationOpen'],'owner can reopen public registration')
 cat=admin.req('/api/ai/models');check(isinstance(cat['models'],list) and len(cat['models'])>=3 and cat['currentModel'],'AI model catalog endpoint returns curated default models')
 admin.req('/api/ai/model','PUT',{'model':'../bad model'},400);check(True,'AI model endpoint rejects malformed model identifier')
 admin.req('/api/ai/model','PUT',{'model':'gemini-3.5-pro-preview'});user.req('/api/ai/model','PUT',{'model':'gemini-2.5-flash-lite'})
 check(admin.session()['aiModel']=='gemini-3.5-pro-preview' and user.session()['aiModel']=='gemini-2.5-flash-lite','owner and registered user independently upgrade AI models')
 # Emulate older Accounts schema and verify additive migration preserves accounts.
 proc.terminate();proc.wait(timeout=15)
 with sqlite3.connect(run/'data/inbox.db') as db:
  db.execute('DROP INDEX IX_Accounts_UserName');db.execute('ALTER TABLE Accounts DROP COLUMN UserName');db.execute('ALTER TABLE Accounts DROP COLUMN Disabled');db.execute("DELETE FROM SchemaMigrations WHERE Id='004_account_login'")
 start()
 check(Client().req('/api/public/settings')['productName']=='Owner QA space','website preferences persist across restart and migration')
 with sqlite3.connect(run/'data/inbox.db') as db:
  cols=[r[1] for r in db.execute('pragma table_info(Accounts)')]
  check('UserName' in cols and 'Disabled' in cols and db.execute('select count(*) from Accounts').fetchone()[0]==2,'legacy Accounts schema upgrades without deleting users')
 check(True,'published server starts with username migration applied')
 print(f'\n{count} owner/admin checks passed. No personal data modified.',flush=True)
finally:
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=15)
 log.close()
