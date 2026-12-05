"""Production proxy/cookie and SSE checks against an isolated published server."""
from pathlib import Path
import subprocess,os,json,uuid,time,urllib.request,urllib.error,http.cookiejar,threading
root=Path(__file__).resolve().parents[1];assembly=Path(os.environ.get('TUSPACE_TEST_ASSEMBLY',str(root/'tests/.qa/build/TuInbox.dll')))
run=root/'tests/.qa'/('production-'+uuid.uuid4().hex);run.mkdir(parents=True)
env={**os.environ,'Storage__Path':str(run/'data'),'ASPNETCORE_ENVIRONMENT':'Production','ASPNETCORE_URLS':'http://127.0.0.1:5193','AllowedHosts':'tuspace.example','PublicOrigin':'https://tuspace.example','ForwardedHeaders__KnownProxies__0':'127.0.0.1'}
password='QA-'+uuid.uuid4().hex;count=0
def check(ok,label):
 global count
 assert ok,label
 count+=1;print('PASS '+label,flush=True)
cli=subprocess.run(['dotnet',str(assembly),'--provision-owner'],input=json.dumps({'username':'prod-owner','name':'Production QA','password':password}).encode(),cwd=assembly.parent,env=env,capture_output=True,timeout=35)
assert cli.returncode==0
log=open(run/'server.log','wb');proc=subprocess.Popen(['dotnet',str(assembly)],cwd=assembly.parent,env=env,stdout=log,stderr=log)
cookies='';csrf=''
def req(path,method='GET',body=None,host='tuspace.example'):
 payload=json.dumps(body).encode() if body is not None else None
 headers={'Host':host,'X-Forwarded-Proto':'https','X-CSRF-TOKEN':csrf,'Content-Type':'application/json','Cookie':cookies}
 request=urllib.request.Request('http://127.0.0.1:5193'+path,data=payload,headers=headers,method=method)
 try:return urllib.request.urlopen(request,timeout=28)
 except urllib.error.HTTPError as e:return e
def collect(response):
 global cookies
 pairs={item.split('=',1)[0]:item for item in cookies.split('; ') if item}
 for value in response.headers.get_all('Set-Cookie',[]):
  pair=value.split(';',1)[0];pairs[pair.split('=',1)[0]]=pair
 cookies='; '.join(pairs.values())
 return json.loads(response.read())
try:
 for _ in range(100):
  try:
   r=req('/health')
   if r.status==200:break
  except Exception:
   if proc.poll() is not None:raise RuntimeError(str(run/'server.log'))
   time.sleep(.15)
 else:raise RuntimeError('production startup timeout')
 check(r.status==200,'Production health responds behind configured HTTPS proxy')
 check(req('/health',host='evil.example').status==400,'unapproved Host header is rejected')
 r=req('/api/session');headers=r.headers;s=collect(r);csrf=s['csrf'];check(not s['canSetupOwner'],'Production never exposes localhost owner setup')
 check(all('secure' in x.lower() and 'httponly' in x.lower() for x in headers.get_all('Set-Cookie',[])),'Production antiforgery cookie is Secure and HttpOnly')
 r=req('/api/login','POST',{'identifier':'prod-owner','password':password});check(r.status==200,'Production username login works through trusted proxy');headers=r.headers;collect(r)
 check(any('TuInbox.Session=' in x and 'secure' in x.lower() and 'httponly' in x.lower() for x in headers.get_all('Set-Cookie',[])),'Production session cookie is Secure and HttpOnly')
 r=req('/api/session');s=collect(r);csrf=s['csrf'];check(s['isSiteOwner'],'Production admin session remains authenticated')
 r=req('/api/admin/overview');data=collect(r);check(data['deployment']['publicOrigin']=='https://tuspace.example' and data['deployment']['httpsRequired'],'admin diagnostics use configured public domain')
 check('max-age=' in (r.headers.get('Strict-Transport-Security') or ''),'trusted HTTPS proxy activates HSTS')
 check(r.headers.get('X-Frame-Options')=='SAMEORIGIN' and 'camera=()' in (r.headers.get('Permissions-Policy') or '') and r.headers.get('Cross-Origin-Opener-Policy')=='same-origin','hardened security headers are enforced')
 check(not r.headers.get('Server'),'server fingerprint header is stripped')
 hc_env={**env,'PORT':'5193','AllowedHosts':'tuspace.example'}
 hc=subprocess.run(['dotnet',str(assembly),'--healthcheck'],cwd=assembly.parent,env=hc_env,capture_output=True,timeout=15)
 check(hc.returncode==0,'built-in container --healthcheck CLI succeeds against running instance')
 hub=collect(req('/api/public/hub'));csrf=hub['csrf']
 check(req('/api/guestbook','POST',{'authorName':'Bot','message':'Spam','website':'http://spam.example'}).status==400,'guestbook honeypot blocks automated bot submission')
 # Heartbeats are SSE comments, not change events that reset an editor every 20 seconds.
 contact=collect(req('/api/public/chat'));csrf=contact['csrf']
 response=req('/api/events');line=response.readline().decode().strip();check(line==': heartbeat','idle SSE heartbeat does not trigger a change event');response.readline()
 rr=req('/api/public/chat','POST',{'name':'Production visitor','email':'visitor@example.test','content':'Production SSE event','clientId':'qa-sse','website':''});assert rr.status==200;rr.read()
 lines=[]
 while True:
  line=response.readline().decode().strip()
  if not line:break
  lines.append(line)
 check('data: changed' in lines,'real incoming message publishes SSE change event')
 response.close()
 # Verify per-account brute-force shield locks targeted account after 8 consecutive wrong passwords
 r_out=req('/api/logout','POST',{});r_out.read()
 s_anon=collect(req('/api/session'));csrf=s_anon['csrf']
 for _ in range(8):
  bad=req('/api/login','POST',{'identifier':'victim-acct','password':'wrong-password-attempt'});bad.read()
 locked=req('/api/login','POST',{'identifier':'victim-acct','password':'wrong-password-attempt'})
 check(locked.status==429,'SecurityShield locks targeted identifier after 8 failed password guesses')
 print(f'\n{count} Production/proxy & cybersecurity checks passed. No public deployment performed.',flush=True)
finally:
 proc.terminate();proc.wait(timeout=15);log.close()
