"""Vercel Python Function. Only the generated public directory contains static files."""
import os,sys,json,re
from pathlib import Path
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit,parse_qs
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'lib'))
from store import Store,route,Conflict,dump

class handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def handle_api(self):
        origin=os.environ['MUSE_ORIGIN']
        if not re.fullmatch(r'https://[a-z0-9.-]+',origin):raise RuntimeError()
        if self.headers.get('Host')!=urlsplit(origin).netloc or self.headers.get('Origin',origin if self.command=='GET' else '')!=origin:return 403,{}
        op=parse_qs(urlsplit(self.path).query)['op'][0]
        auth=self.headers.get('Authorization','')
        body={}
        if self.command!='GET':
            n=int(self.headers.get('Content-Length','0'))
            if self.headers.get_content_type()!='application/json' or not 0<n<=3700000:return 400,{}
            body=json.loads(self.rfile.read(n))
        for attempt in range(3):
            try:return route(Store(),op,self.command,auth[7:] if auth.startswith('Bearer ') else '',body)
            except Conflict:
                if self.command=='PUT' or attempt==2:raise
    def do_GET(self):
        try:code,data=self.handle_api()
        except Conflict:code,data=409,dict(error='档案或会话已变化，请刷新核对')
        except (ValueError,TypeError,KeyError,IndexError,AttributeError):code,data=400,dict(error='请核对请求和档案大小')
        except Exception:code,data=503,dict(error='云端暂不可用，请稍后重试')
        raw=dump(data).encode()
        self.send_response(code)
        for k,v in [('Content-Type','application/json'),('Cache-Control','private, no-store'),('CDN-Cache-Control','no-store'),('X-Content-Type-Options','nosniff'),('Content-Length',str(len(raw)))]:self.send_header(k,v)
        self.end_headers();self.wfile.write(raw)
    do_POST=do_PUT=do_GET
