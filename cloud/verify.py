"""Read-only post-deployment checks. Run while the new edition is private."""
import os,re,urllib.request as http,urllib.error
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from store import NoRedirect

def probe(url,codes,headers=None,marker=None):
    try:r=http.build_opener(NoRedirect).open(http.Request(url,headers=headers or {}),timeout=10)
    except urllib.error.HTTPError as e:r=e
    with r:
        if r.status not in codes:raise RuntimeError()
        if marker and marker not in r.read(30000):raise RuntimeError()
        if '/api/gateway' in url and 'no-store' not in r.headers.get('Cache-Control',''):raise RuntimeError()

def verify():
    site=os.environ['MUSE_ORIGIN'];db=os.environ['MUSE_SUPABASE_URL'];key=os.environ['MUSE_PUBLISHABLE_KEY']
    if not re.fullmatch(r'https://[a-z0-9.-]+',site) or not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',db) or not key.startswith('sb_publishable_'):raise ValueError()
    probe(site+'/',[200],marker=b'signin.js')
    probe(site+'/visit.html',[200],marker=b'visitor.js')
    probe(site+'/api/gateway?op=owner/owner',[401],marker=b'error')
    probe(site+'/api/gateway?op=guest/visit',[403],marker=b'private')
    probe(site+'/lib/store.py',[404])
    probe(db+'/rest/v1/nail_objects?select=key&limit=1',[401,403],{'apikey':key})
    probe(db+'/rest/v1/nail_v6?select=id&limit=1',[401,403],{'apikey':key})
if __name__=='__main__':
    try:verify()
    except Exception:sys.exit('未通过。请保持私人模式，核对域名、函数响应、缓存、匿名权限及平台访问保护。')
    print('匿名访问检查通过。仍需用两台设备验证登录、同步和撤销。')
