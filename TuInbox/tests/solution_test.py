"""Build the sole solution and exercise its IDE launch profile using disposable data."""
from pathlib import Path
import hashlib,http.cookiejar,json,os,re,subprocess,time,urllib.request,uuid,xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]
workspace=root.parent
run=root/'tests/.qa'/('solution-'+uuid.uuid4().hex);run.mkdir(parents=True)
data=run/'data'
checks=0
def check(ok,label):
 global checks
 assert ok,label
 checks+=1;print('PASS '+label,flush=True)

solution=(workspace/'TuSpace.sln').read_text(encoding='utf-8-sig')
projects=re.findall(r'^Project\([^\n]+ = "([^"]+)", "([^"]+\.csproj)"',solution,re.M)
check(len(projects)==1 and projects[0]==('TuSpace','TuInbox\\server\\TuInbox.csproj'),'TuSpace.sln contains exactly the integrated web project')
check(not list(workspace.glob('*.bat')) and not (root/'deployment/Start-TuSpace.ps1').exists(),'root has no competing BAT entry points or old launcher')
profile=json.loads((root/'server/Properties/launchSettings.json').read_text())['profiles']
check(list(profile)==['TuSpace'] and profile['TuSpace']['commandName']=='Project','one shared project launch profile is available to the IDE')
check(profile['TuSpace']['launchBrowser'] and profile['TuSpace']['applicationUrl']=='http://localhost:5188' and not profile['TuSpace']['launchUrl'],'IDE launch opens the public homepage at the expected local URL')
settings=json.loads((workspace/'.vscode/settings.json').read_text())
launch=json.loads((workspace/'.vscode/launch.json').read_text())['configurations']
check(settings['dotnet.defaultSolution']=='TuSpace.sln' and len(launch)==1 and launch[0]['projectPath']=='${workspaceFolder}/TuInbox/server/TuInbox.csproj','VS Code loads the same solution and startup project')
publish=ET.parse(root/'server/Properties/PublishProfiles/Windows.pubxml').getroot()
check(publish.findtext('.//RuntimeIdentifier')=='win-x64' and publish.findtext('.//SelfContained')=='true','Visual Studio publishes the same project with its Windows runtime')
result=subprocess.run(['dotnet','build',str(workspace/'TuSpace.sln'),'-c','Debug','--nologo'],capture_output=True,timeout=150)
check(result.returncode==0,'Debug build succeeds through TuSpace.sln')
assembly=root/'server/bin/Debug/net10.0/TuInbox.dll'
check(assembly.exists() and (assembly.parent/'wwwroot/portfolio.js').exists() and (assembly.parent/'App_Content/knowledge.json').exists(),'solution output contains frontend, backend and chatbot knowledge together')

private=root/'server/App_Data/site-private.json'
before=private.read_bytes() if private.exists() else None
env={**os.environ,'Storage__Path':str(data),'ASPNETCORE_ENVIRONMENT':'Production','DOTNET_ENVIRONMENT':'Production'}
base='http://localhost:5199'
log=open(run/'server.log','wb')
# dotnet run applies the same profile; browser opening is performed by IDE tooling, not this CLI smoke test.
proc=subprocess.Popen(['dotnet','run','--project',str(root/'server/TuInbox.csproj'),'--launch-profile','TuSpace','--no-build','--','--urls',base],cwd=workspace,env=env,stdout=log,stderr=log)
jar=http.cookiejar.CookieJar();client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
def get(path,t=30):
 with client.open(base+path,timeout=t) as response:return json.load(response)
try:
 for _ in range(160):
  try:health=get('/health',2);break
  except Exception:
   if proc.poll() is not None:raise AssertionError('Launch profile exited: '+str(run/'server.log'))
   time.sleep(.2)
 else:raise AssertionError('Launch profile startup timeout')
 expected=hashlib.sha256(str(data.resolve()).upper().encode()).hexdigest()[:16]
 check(health['database']=='ok' and health['instance']==expected,'launch profile starts one server against the requested data directory')
 session=get('/api/session')
 check(session['canSetupOwner'] and session['user'] is None,'profile sets Development correctly even when inherited environment says Production')
 for path,marker in [('/',b'portfolio.js'),('/app.html',b'app.js'),('/cv.html',b'personal.js')]:
  with client.open(base+path,timeout=30) as response:content=response.read()
  check(marker in content,'integrated launch serves '+path)
 request=urllib.request.Request(base+'/api/register',method='POST',headers={'Content-Type':'application/json','X-CSRF-TOKEN':session['csrf']},data=json.dumps({'name':'Solution QA','email':'solution@example.test','password':'QA-'+uuid.uuid4().hex,'shopName':'Solution space'}).encode())
 with client.open(request,timeout=30) as response:assert response.status==200
 session=get('/api/session')
 check(session['user']['email']=='solution@example.test' and not session['isSiteOwner'],'registration through the solution creates an ordinary user, not a website admin')
 check(get('/api/bootstrap')['conversations']==[],'new user receives their own empty real inbox')
 check(not private.exists() if before is None else private.read_bytes()==before,'solution smoke test leaves existing admin and encrypted configuration unchanged')
 print(str(checks)+' solution and IDE-profile checks passed. IDE button interaction was not automated.',flush=True)
finally:
 if proc.poll() is None:
  if os.name=='nt':subprocess.run(['taskkill','/PID',str(proc.pid),'/T','/F'],capture_output=True,timeout=20)
  else:proc.terminate()
 proc.wait(timeout=20);log.close()
