"""Integration checks against a running TuSpace Development instance.
Use only with a test account and disposable data. See README for invocation.
"""
import http.cookiejar, json, os, re, urllib.request, urllib.error, sys
base=os.environ.get('TUSPACE_TEST_URL','http://localhost:5143').rstrip('/')
user=os.environ.get('TUSPACE_TEST_USER','')
password=os.environ.get('TUSPACE_TEST_PASSWORD','')
if not user or not password: sys.exit('Set TUSPACE_TEST_USER and TUSPACE_TEST_PASSWORD for a disposable test instance.')
jar=http.cookiejar.CookieJar()
client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
passed=0
created=[]
def call(path,method='GET',data=None,csrf=True,anonymous=False,raw=False,headers=None):
 h=headers or {}
 if data is not None and not raw: data=json.dumps(data).encode();h['Content-Type']='application/json'
 if csrf and 'token' in globals():h['X-CSRF-TOKEN']=token
 req=urllib.request.Request(base+path,data=data,method=method,headers=h)
 try:
  with (urllib.request.urlopen(req) if anonymous else client.open(req)) as r:return r.status,r.read(),r.headers
 except urllib.error.HTTPError as e:return e.code,e.read(),e.headers

def check(condition,name):
 global passed
 if not condition:raise AssertionError(name)
 passed+=1;print('PASS',name)

def create(kind,title,**extra):
 status,body,_=call('/api/items','POST',{'kind':kind,'title':title,**extra})
 check(status==200,'create '+kind)
 item=json.loads(body);created.append(item['id']);return item

try:
 s,b,_=call('/api/data',anonymous=True)
 check(s==401,'anonymous API blocked')
 s,b,_=call('/Login',csrf=False)
 login_token=re.search(rb'name="__RequestVerificationToken" type="hidden" value="([^"]+)"',b)
 check(login_token is not None,'login antiforgery token present')
 from urllib.parse import urlencode
 payload=urlencode({'Username':user,'Password':password,'__RequestVerificationToken':login_token.group(1).decode()}).encode()
 s,b,h=call('/Login','POST',payload,csrf=False,raw=True,headers={'Content-Type':'application/x-www-form-urlencoded'})
 check(s==200 and b'csrf-token' in b,'owner sign-in works')
 token=re.search(rb'name="csrf-token" content="([^"]+)"',b).group(1).decode()
 s,b,_=call('/api/items','POST',{'kind':'task','title':'blocked'},csrf=False)
 check(s==400,'write without antiforgery token blocked')
 s,b,_=call('/api/items','POST',{'kind':'finance','title':'bad','date':'2026-11-17','amount':-5})
 check(s==400,'negative transaction rejected')
 s,b,_=call('/api/items','POST',{'kind':'task','title':'bad date','date':'2026-02-30'})
 check(s==400,'invalid date rejected')
 s,b,_=call('/api/items','POST',{'kind':'link','title':'bad url','url':'javascript:alert(1)'})
 check(s==400,'unsafe URL rejected')
 s,b,_=call('/api/items','POST',{'kind':'schedule','title':'bad end','date':'2026-11-17','time':'15:00','endTime':'14:00'})
 check(s==400,'backward schedule rejected')
 p=create('project','INTEGRATION-PUBLIC-<script>alert(1)</script>',text='Public description',published=True)
 private=create('project','INTEGRATION-PRIVATE-SENTINEL',text='PRIVATE-TEXT-SENTINEL')
 task=create('task','INTEGRATION-SECRET-TASK',projectId=p['id'])
 task['status']='done'
 s,b,_=call('/api/items/'+task['id'],'PUT',task)
 check(s==200 and json.loads(b)['status']=='done','task completion saved')
 note=create('note','INTEGRATION-NOTE',text='private note')
 habit=create('habit','INTEGRATION-HABIT',checks=['2026-11-17'])
 cash=create('finance','INTEGRATION-CASH',date='2026-11-17',amount=120000,direction='income')
 budget=create('budget','INTEGRATION-BUDGET',date='2026-11-01',amount=200000)
 s,b,_=call('/api/items','POST',{'kind':'budget','title':'duplicate','date':'2026-11-15','amount':100})
 check(s==400,'duplicate monthly budget rejected')
 s,b,_=call('/api/items','POST',{'kind':'budget','title':'zero budget','date':'2026-12-01','amount':0})
 check(s==400,'zero budget rejected')
 s,b,_=call('/api/items/'+note['id'],'PUT',{'kind':'task','title':'cannot change kind'})
 check(s==400,'item kind change rejected')
 s,b,_=call('/',anonymous=True)
 check(b'INTEGRATION-PUBLIC-' in b and b'&lt;script&gt;' in b and b'<script>alert(1)</script>' not in b,'public project encoded safely')
 check(b'INTEGRATION-PRIVATE-SENTINEL' not in b and b'PRIVATE-TEXT-SENTINEL' not in b and b'INTEGRATION-SECRET-TASK' not in b,'private records never rendered publicly')
 s,b,_=call('/api/data');saved=json.loads(b)['data']['items']
 check(any(i['id']==habit['id'] and i['checks']==['2026-11-17'] for i in saved),'habit date persisted')
 s,b,_=call('/api/export')
 check(s==200 and any(i['id']==note['id'] for i in json.loads(b)['items']),'JSON export includes records')
 s,b,_=call('/api/import','POST',{'schemaVersion':1,'profile':json.loads(call('/api/data')[1])['data']['profile'],'items':[]})
 check(s==400,'import refuses overwrite of nonempty space')
 s,b,_=call('/api/ai','POST',{'prompt':'hello','mode':'explain'})
 check(s in (200,400,502,504),'AI returns explicit configured/unconfigured state')
 boundary='TuSpaceTestBoundary'
 body=(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="private-test.txt"\r\nContent-Type: text/plain\r\n\r\nPRIVATE-FILE-CONTENT\r\n--{boundary}--\r\n').encode()
 s,b,_=call('/api/upload','POST',body,raw=True,headers={'Content-Type':'multipart/form-data; boundary='+boundary})
 check(s==200,'private upload works');doc=json.loads(b);created.append(doc['id'])
 s,b,_=call('/api/files/'+doc['id']);check(s==200 and b==b'PRIVATE-FILE-CONTENT','authenticated file download works')
 s,b,_=call('/api/files/'+doc['id'],anonymous=True);check(s==401,'anonymous file access blocked')
 s,b,_=call('/App_Data/space.json',anonymous=True);check(s==404,'data directory not served')
 s,b,_=call('/api/items/'+p['id'],'DELETE');created.remove(p['id']);check(s==204,'project deletion works')
 s,b,_=call('/api/data');saved=json.loads(b)['data']['items'];check(next(i for i in saved if i['id']==task['id'])['projectId']=='','project deletion clears dangling task link')
finally:
 for identifier in created:
  call('/api/items/'+identifier,'DELETE')
print(f'{passed} integration checks passed.')
