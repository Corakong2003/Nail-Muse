"""Run from any directory with Python 3.9+, Node, Playwright and Chrome installed."""
from pathlib import Path
import http.server,os,subprocess,sys,tempfile,threading,functools
root=Path(__file__).resolve().parents[1]
os.chdir(root)
os.environ.setdefault('CHROME','1')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def run(*args):
    print('RUN',args[1],flush=True)
    subprocess.run(args,check=True)
with tempfile.TemporaryDirectory() as tmp,http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root/'website'))) as srv:
    out=Path(os.environ.get('OUT',tmp)).resolve();out.mkdir(parents=True,exist_ok=True)
    os.environ['OUT']=str(out)
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(srv.server_port)+'/'
    for name in ('check','local','adapter'):run(sys.executable,'tests/'+name+'.py')
    for name,args in [('history',[url]),('isolation',[url]),('site',[url,'chromium',out]),('journal',[url,out]),('owner',[]),('privacy',[out]),('cloud',[]),('learning',[]),('editions',[])]:
        run('node','tests/'+name+'.cjs',*args)
    srv.shutdown()
    print('12 suites passed. Hosted and physical-device checks remain separate.')
