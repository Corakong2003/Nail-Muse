"""Test-only loopback PostgREST double and gateway host. Never included in deployment."""
import json,os,sys,threading,mimetypes
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit,parse_qs
root=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(root/'api'))
import gateway,store
class REST(BaseHTTPRequestHandler):
    lock=threading.Lock()
    row=None
    objects={}
    def log_message(self,*args):pass
    def do_GET(self):
        assert self.headers['apikey']=='sb_secret_fixture'
        q=parse_qs(urlsplit(self.path).query)
        with self.lock:
            if urlsplit(self.path).path.endswith('/nail_objects'):
                if self.command=='POST':
                    v=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                    if v['key'] in REST.objects:return self.send_error(409)
                    REST.objects[v['key']]=v['value'];result=[dict(key=v['key'])]
                else:
                    key=q['key'][0][3:];result=[dict(value=REST.objects[key])] if key in REST.objects else []
                self.send_response(200);self.end_headers();self.wfile.write(json.dumps(result).encode());return
            row=REST.row
            if self.command=='POST':
                if row:return self.send_error(409)
                REST.row=row=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
            if self.command=='PATCH':
                if q['version'][0]=='eq.'+str(row['version']):row.update(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
                else:row=None
            fields=q['select'][0]
            self.send_response(200);self.end_headers()
            self.wfile.write(json.dumps([] if not row else [row if fields=='*' else {k:row[k] for k in fields.split(',')}]).encode())
    do_PATCH=do_POST=do_GET

class Local(store.Store):
    def __init__(self):
        self.url=os.environ['TEST_REST']+'/nail_v6';self.key='sb_secret_fixture'
gateway.Store=Local
if sys.argv[2]=='cli':
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'cloud'))
    import manage
    manage.Store=Local;sys.argv=sys.argv[2:]
    try:manage.emit(manage.run())
    except Exception:sys.exit(1)
    sys.exit()
class App(gateway.handler):
    def handle_api(self):
        host='127.0.0.1:'+str(self.server.server_port)
        if self.headers.get('Host')==host:self.headers.replace_header('Host','fixture.invalid')
        if self.headers.get('Origin')=='http://'+host:self.headers.replace_header('Origin','https://fixture.invalid')
        return super().handle_api()
    def do_GET(self):
        name=urlsplit(self.path).path
        if name=='/api/gateway':return super().do_GET()
        f=(root/'public'/(name[1:] or 'index.html')).resolve()
        if root/'public' not in f.parents or not f.is_file():return self.send_error(404)
        self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(f)[0]);self.end_headers();self.wfile.write(f.read_bytes())
os.environ['MUSE_ORIGIN']='https://fixture.invalid'
with ThreadingHTTPServer(('127.0.0.1',0),REST) as rest,ThreadingHTTPServer(('127.0.0.1',0),App) as app:
    os.environ['TEST_REST']='http://127.0.0.1:'+str(rest.server_port)
    threading.Thread(target=rest.serve_forever,daemon=True).start()
    print(json.dumps(dict(rest=os.environ['TEST_REST'],url='http://127.0.0.1:'+str(app.server_port))),flush=True)
    app.serve_forever()
