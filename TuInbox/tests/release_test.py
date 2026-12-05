"""Verify the solution's compiled Windows deployment output without opening a browser."""
from pathlib import Path
import hashlib,json,os,subprocess,time,urllib.request,uuid,zipfile,sys
root=Path(__file__).resolve().parents[1]
if os.name!='nt':
 print('Windows deployment check skipped on this OS.');sys.exit(0)
run=root/'tests/.qa'/('release-'+uuid.uuid4().hex);run.mkdir(parents=True)
release=root/'outputs/publish';archive=root/'outputs/TuSpace.zip'
checks=0
def check(ok,label):
 global checks
 assert ok,label
 checks+=1;print('PASS '+label,flush=True)
with zipfile.ZipFile(archive) as z:
 names=z.namelist()
 check(all(not any(part.lower() in ('app_data','.env','keys','node_modules','.qa') for part in name.split('/')) and not name.lower().endswith(('.db','.db-wal','.db-shm')) for name in names),'deployment excludes private storage, credentials and test data')
 check(not any(n.lower().endswith('.bat') or 'Start-TuSpace' in n for n in names),'deployment contains no competing BAT launcher')
 check(all(z.read('wwwroot/'+p.relative_to(root/'site/dist').as_posix())==p.read_bytes() for p in (root/'site/dist').rglob('*') if p.is_file()),'all packaged frontend assets match the solution source')
 check(z.read('TuInbox.dll')==(release/'TuInbox.dll').read_bytes() and z.read('README.txt')==(root/'deployment/WINDOWS.txt').read_bytes(),'compiled application and deployment instructions match current source')
 runtime=json.loads(z.read('TuInbox.runtimeconfig.json'))['runtimeOptions']
 check(any(f['name']=='Microsoft.NETCore.App' and f['version']=='10.0.15' for f in runtime['includedFrameworks']) and 'coreclr.dll' in names and 'TuInbox.exe' in names,'Windows deployment includes .NET 10.0.15 and its application executable')
 check(not any(n.endswith('launchSettings.json') or n.endswith('.pubxml') for n in names),'development launch settings and IDE publish profiles stay outside deployment')
 extracted=run/'Bản triển khai Tú Space';z.extractall(extracted)
data=run/'private-data';base='http://localhost:5198'
private=root/'server/App_Data/site-private.json';before=private.read_bytes() if private.exists() else None
env={**os.environ,'Storage__Path':str(data),'ASPNETCORE_ENVIRONMENT':'Development','DOTNET_ENVIRONMENT':'Development'}
log=open(run/'server.log','wb')
proc=subprocess.Popen([str(extracted/'TuInbox.exe'),'--urls',base],cwd=extracted,env=env,stdout=log,stderr=log)
def get(path):
 with urllib.request.urlopen(base+path,timeout=2) as r:return json.load(r)
try:
 for _ in range(150):
  try:health=get('/health');break
  except Exception:
   if proc.poll() is not None:raise AssertionError('Deployment failed: '+str(run/'server.log'))
   time.sleep(.2)
 else:raise AssertionError('Deployment startup timeout')
 expected=hashlib.sha256(str(data.resolve()).upper().encode()).hexdigest()[:16]
 check(health['application']=='TuSpace' and health['instance']==expected,'compiled output starts with its included runtime and isolated storage')
 check(get('/api/session')['settings']['registrationOpen'] and get('/api/session')['user'] is None,'compiled output serves public registration and anonymous login session')
 with urllib.request.urlopen(base+'/app.html',timeout=2) as r:html=r.read()
 check(b'site-appearance.css' in html and b'app.js' in html,'one compiled server serves frontend and backend')
 check((data/'inbox.db').exists() and (not private.exists() if before is None else private.read_bytes()==before),'deployment test persists isolated data and preserves the existing owner')
 print(str(checks)+' compiled Windows deployment checks passed.',flush=True)
finally:
 if proc.poll() is None:proc.terminate()
 proc.wait(timeout=20);log.close()
