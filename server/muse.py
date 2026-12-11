"""Local owner service and Agent CLI. Python 3.9+, standard library only."""
import sharing, threading
import argparse, base64, contextlib, http.server, json, mimetypes, os, re, secrets, sqlite3, sys
from pathlib import Path
from urllib.parse import urlsplit
from model import apply, blank, check, uid, validate, BUILTIN

ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'website'
LIMIT=16*1024*1024
def dump(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':'),allow_nan=False)

def emit(v):
    print(dump(v),flush=True)

def read(path):
    return json.loads(sys.stdin.read() if path=='-' else Path(path).read_text(encoding='utf8'))

def private(path):
    p=Path(path).expanduser().resolve()
    check(ROOT not in p.parents and p!=ROOT,'请将私人数据库和备份放在项目目录外')
    return p

def connect(p):
    check(p.is_file(),'未找到数据库。请先建档。')
    db=sqlite3.connect(p,timeout=5)
    check(db.execute('pragma user_version').fetchone()[0]==1,'数据库版本不匹配')
    return db

def load(db):
    key,rev,state,site,prev=db.execute('select id,revision,state,site,previous from space').fetchone()
    return dict(profile=key,revision=rev,state=json.loads(state),site=json.loads(site),previous=json.loads(prev) if prev else None)

def diff(a,b):
    return [k for k in b if a.get(k)!=b[k] and k!='book']+['book.'+k for k,v in b['book'].items() if k!='rev' and a.get('book',{}).get(k)!=v]

def create(path,key,s,site):
    validate(s,site);check(re.fullmatch('local-[a-f0-9]{24}',key));check(len(dump(s).encode())<LIMIT)
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with path.open('xb'):pass
    try:
        with contextlib.closing(sqlite3.connect(path)) as db,db:
            db.executescript((ROOT/'database/001.sql').read_text())
            db.execute('insert into space(id,revision,state,site) values(?,1,?,?)',(key,dump(s),dump(site)))
            db.execute('insert into changes(revision,actor,fields) values(1,?,?)',('init',dump(['initial'])))
    except Exception:
        path.unlink(missing_ok=True);raise

class Conflict(ValueError):pass

def write(db,key,rev,s,site=None,actor='browser',restore=False):
    with db:
        db.execute('begin immediate')
        old=load(db)
        if old['profile']!=key or old['revision']!=rev:raise Conflict('档案已变化，请重新读取后核对')
        style=old['site'] if site is None else site
        validate(s,style)
        check(s['book']['rev']!=old['state']['book']['rev'],'缺少新版本标记')
        check(len(dump(s).encode())<LIMIT,'记录过大，请减少预览图')
        fields=diff(old['state'],s)+(['site'] if style!=old['site'] else [])
        if actor!='browser' or restore:
            db.execute('insert into checkpoints values(?,?,?)',(rev,dump(old['state']),dump(old['site'])))
        prev=old['state'] if restore else old['previous']
        db.execute('update space set revision=?,state=?,site=?,previous=? where id=?',(rev+1,dump(s),dump(style),dump(prev) if prev else None,key))
        db.execute('insert into changes(revision,actor,fields) values(?,?,?)',(rev+1,actor,dump(fields)))
        check(load(db)['state']==s,'回读失败')
    return dict(revision=rev+1,fields=fields)

def redact(v):
    if isinstance(v,list):return [redact(x) for x in v]
    if isinstance(v,dict):return {k:('[预览图已省略]' if (k=='photo' or (isinstance(x,str) and ('data:image/' in x or x.startswith('muse-jpeg:')))) and x else redact(x)) for k,x in v.items()}
    return v

def status(doc):
    s=doc['state']
    return dict(profile=doc['profile'],revision=doc['revision'],name=s['book']['name'],saved=len(s['saved']),wear=len(s['wear']),notes=len(s['book']['notes']),visibility='private')

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,code,body,kind='application/json'):
        data=body if isinstance(body,bytes) else dump(body).encode()
        cache='no-store'
        if code==200 and kind=='image/webp' and urlsplit(self.path).path.startswith('/assets/'):
            import hashlib
            tag='"'+hashlib.sha256(data).hexdigest()+'"'
            if self.headers.get('If-None-Match')==tag:
                self.send_response(304);self.send_header('ETag',tag);self.end_headers();return
            cache='private, max-age=0, must-revalidate'
        self.send_response(code)
        if cache!='no-store':self.send_header('ETag',tag)
        for name,value in [('Content-Type',kind),('Content-Length',str(len(data))),('Cache-Control',cache),('X-Content-Type-Options','nosniff'),('X-Frame-Options','DENY'),('Referrer-Policy','no-referrer'),('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; form-action 'self'")]:
            self.send_header(name,value)
        self.end_headers();self.wfile.write(data)
    def handle_request(self):
        host='127.0.0.1:'+str(self.server.server_port)
        if self.headers.get('Host')!=host or self.headers.get('Origin','http://'+host)!='http://'+host:
            return self.send(403,{'error':'仅限本机同源'})
        route=urlsplit(self.path).path
        if route.startswith('/api/'):
            if not secrets.compare_digest(self.headers.get('Authorization','').encode(),self.server.auth):
                return self.send(401,{'error':'请用当前服务生成的私人链接打开'})
            with contextlib.closing(connect(self.server.dbpath)) as db:
                if self.command=='POST' and route=='/api/v1/logout':
                    check(self.headers.get('Origin')=='http://'+host)
                    self.server.auth=secrets.token_bytes(48)
                    return self.send(200,dict(ok=True))
                if self.command=='GET' and route=='/api/v1/owner':return self.send(200,load(db))
                if self.command=='GET' and route=='/api/v1/revision':
                    return self.send(200,dict(revision=db.execute('select revision from space').fetchone()[0]))
                if self.command=='PUT' and route=='/api/v1/owner':
                    check(self.headers.get('Origin')=='http://'+host and self.headers.get_content_type()=='application/json')
                    size=int(self.headers.get('Content-Length',0));check(0<size<=LIMIT+2048)
                    v=json.loads(self.rfile.read(size));check(set(v)=={'profile','base','state','restore'} and type(v['restore']) is bool)
                    return self.send(200,write(db,v['profile'],v['base'],v['state'],restore=v['restore']))
        elif self.command=='GET':
            name='index.html' if route=='/' else route.lstrip('/')
            if name in self.server.files:
                data=(WEB/name).read_bytes()
                if name=='index.html':
                    data=data.replace(b"connect-src 'none'",b"connect-src 'self'").replace(b'<script defer src="journal.js"></script><script defer src="app.js"></script>',b'<script defer src="bridge.js"></script>')
                return self.send(200,data,mimetypes.guess_type(name)[0] or 'application/octet-stream')
        self.send(404,{'error':'没有此入口'})
    def do_GET(self):
        try:self.handle_request()
        except Conflict:self.send(409,{'error':'另一个窗口或 Agent 已更新，请先导出本页，再刷新核对。'})
        except (ValueError,TypeError,KeyError,AttributeError,IndexError,OverflowError,RecursionError):self.send(400,{'error':'资料格式或大小无效，未保存'})
        except (OSError,sqlite3.Error):self.send(503,{'error':'本机存储暂不可用'})
    do_PUT=do_GET
    do_POST=do_GET

class Visitor(Handler):
    def handle_request(self):
        host='127.0.0.1:'+str(self.server.server_port)
        origin=self.headers.get('Origin')
        if self.headers.get('Host')!=host or origin not in (None,'http://'+host):
            return self.send(403,{'error':'拒绝跨源请求'})
        route=urlsplit(self.path).path
        if self.command=='GET' and not route.startswith('/api/'):
            name='index.html' if route=='/' else route.lstrip('/')
            if name not in self.server.files:return self.send(404,{})
            data=(WEB/name).read_bytes()
            if name=='index.html':
                data=data.replace(b"connect-src 'none'",b"connect-src 'self'").replace(b'<script defer src="journal.js"></script><script defer src="app.js"></script>',b'<script defer src="visitor.js"></script>')
            return self.send(200,data,mimetypes.guess_type(name)[0] or 'application/octet-stream')
        if self.command not in ('GET','POST'):return self.send(405,{})
        if self.command=='POST' and (origin!='http://'+host or self.headers.get_content_type()!='application/json'):
            return self.send(403,{})
        auth=self.headers.get('Authorization','')
        token=auth[7:] if auth.startswith('Bearer ') else ''
        sessions=self.server.sessions
        with contextlib.closing(connect(self.server.dbpath)) as db:
            if self.command=='GET' and route=='/api/v1/access':
                mode,epoch=db.execute('select mode,epoch from visitor_edition where singleton=1').fetchone()
                if mode=='private':return self.send(403,{})
                if mode=='password' and not sessions.allowed(epoch,token):return self.send(401,{})
                return self.send(200,dict(mode=mode,epoch=epoch))
            mode,epoch,verifier,edition=sharing.current(db)
            if route=='/api/v1/logout' and self.command=='POST':
                sessions.logout(token);return self.send(200,{'ok':True})
            if mode=='private':return self.send(403,{'mode':'private'})
            if route=='/api/v1/login' and self.command=='POST' and mode=='password':
                size=int(self.headers.get('Content-Length',0));check(0<size<=2048)
                body=json.loads(self.rfile.read(size))
                code,new=sessions.login(epoch,verifier,body.get('password'))
                if sharing.current(db)[1]!=epoch:return self.send(403,{})
                return self.send(code,{'token':new} if new else {})
            if self.command!='GET' or route not in ('/api/v1/visit','/api/v1/access'):return self.send(404,{})
            if mode=='password' and not sessions.allowed(epoch,token):
                theme={k:v for k,v in edition['site'].items() if k in ('paper','ink','accent','layout')}
                return self.send(401,dict(mode=mode,theme=theme))
            result=dict(mode=mode,epoch=epoch)
            if route.endswith('/visit'):result['edition']=edition
            return self.send(200,result)

def serve(path,port,open_browser,guest_port):
    with contextlib.closing(connect(path)) as db:sharing.setup(db);validate_doc=load(db);validate(validate_doc['state'],validate_doc['site'])
    with http.server.ThreadingHTTPServer(('127.0.0.1',port),Handler) as srv, http.server.ThreadingHTTPServer(('127.0.0.1',guest_port),Visitor) as guest:
        secret=secrets.token_urlsafe(32)
        srv.auth=('Bearer '+secret).encode();srv.dbpath=path
        srv.files={'index.html','style.css','app.js','journal.js','edition.js','bridge.js','components/nails.js','profiles/mira.js','themes/cafe.js'}|{'assets/'+n+'.webp' for n in BUILTIN|{'cafe','notes'}}
        guest.files=(srv.files-{'bridge.js'})|{'visitor.js'}
        guest.dbpath=path;guest.sessions=sharing.Sessions()
        threading.Thread(target=guest.serve_forever,daemon=True).start()
        visitor='http://127.0.0.1:'+str(guest.server_port)+'/'
        link='http://127.0.0.1:'+str(srv.server_port)+'/#owner='+secret
        if open_browser:
            import webbrowser
            check(webbrowser.open(link),'无法打开默认浏览器，请去掉 --open 后重试')
            emit(dict(local=True,port=srv.server_port,visitor=visitor))
        else:emit(dict(owner=link,visitor=visitor))
        srv.serve_forever()

def attachments(plan,args):
    # Paths are explicit CLI arguments only. Never follow a path embedded in a plan.
    for target,path in args.jpeg:
        data=Path(path).read_bytes()
        check(len(data)<=179000 and data.startswith(bytes.fromhex('ffd8ff')),'请提供 179 KB 以内、已清理定位信息的 JPEG')
        value='data:image/jpeg;base64,'+base64.b64encode(data).decode()
        if target.startswith('source.'):
            row=next((x for x in plan.get('sources',[]) if x['id']==target[7:]),None)
            check(row is not None,'找不到本次新增的资料编号')
            row['photo']=value
        else:
            plan.setdefault('site',{}).setdefault('media',{})[target]=value
    return plan

def main():
    os.umask(0o077)
    p=argparse.ArgumentParser()
    p.add_argument('--db',default='~/.nail-muse/private/owner.sqlite')
    sub=p.add_subparsers(dest='cmd',required=True)
    for cmd in ['init','update','migrate']:
        a=sub.add_parser(cmd);a.add_argument('file');a.add_argument('--approve',action='store_true')
        if cmd!='migrate':a.add_argument('--jpeg',nargs=2,action='append',default=[],metavar=('TARGET','FILE'))
    a=sub.add_parser('read');a.add_argument('--since',type=int,default=0);a.add_argument('--photos',action='store_true')
    sub.add_parser('status')
    sub.add_parser('launcher')
    sub.add_parser('shared')
    a=sub.add_parser('serve');a.add_argument('--port',type=int,default=8860);a.add_argument('--open',action='store_true');a.add_argument('--guest-port',type=int,default=0)
    for action in ('share','passwd','revoke'):
        a=sub.add_parser(action)
        if action=='share':a.add_argument('file')
        a.add_argument('--approve',action='store_true')
        if action!='revoke':a.add_argument('--password-stdin',action='store_true')
    a=sub.add_parser('backup');a.add_argument('file')
    a=sub.add_parser('rollback');a.add_argument('revision',type=int);a.add_argument('--base',type=int,required=True);a.add_argument('--approve',action='store_true')
    args=p.parse_args();path=private(args.db);cmd=args.cmd
    if cmd=='serve':return serve(path,args.port,args.open,args.guest_port)
    if cmd in ('init','migrate'):
        check(not path.exists(),'档案已存在，请使用 update 或另选新路径')
        plan=read(args.file)
        if cmd=='init':
            attachments(plan,args)
            check('base' not in plan and 'profile' not in plan)
            key='local-'+uid();s,site=apply(blank(plan['name']),{},plan)
        else:
            check(plan['version']==1);key=plan['profile'];s=plan['state'];site=plan.get('site',{})
        validate(s,site);check(re.fullmatch('local-[a-f0-9]{24}',key))
        if not args.approve:return emit(dict(preview=True,plan=redact(plan)))
        create(path,key,s,site)
    with contextlib.closing(connect(path)) as db:
        doc=load(db);rev=doc['revision'];key=doc['profile']
        if cmd=='launcher':
            # Keep the shortcut outside the distribution. Never persist a bearer URL.
            import shlex
            argv=[sys.executable,str(Path(__file__).resolve()),'--db',str(path),'serve','--port','0','--open']
            if os.name=='nt':
                suffix='.py'
                body='import subprocess\nsubprocess.run('+repr(argv)+',check=True)\n'
            else:
                suffix='.command' if sys.platform=='darwin' else '.sh'
                body='#!/bin/sh\necho "Nail Muse · Keep this window open. Ctrl+C to stop."\nexec '+shlex.join(argv)+'\n'
            dest=path.with_name(path.name+'.open'+suffix)
            if dest.exists():
                check(not dest.is_symlink() and dest.read_text(encoding='utf8')==body,'同名入口已存在且内容不同，请先移走旧入口')
            else:
                with dest.open('x',encoding='utf8') as f:f.write(body)
            dest.chmod(0o700)
            return emit(dict(launcher=str(dest),profile=key))
        if cmd=='shared':
            if sharing.mode(db)=='private':return emit(dict(mode='private'))
            mode,_,_,edition=sharing.current(db)
            return emit(dict(mode=mode,edition=redact(edition)))
        if cmd in ('share','passwd','revoke'):return emit(sharing.configure(db,args,read,load,redact))
        if cmd in ('status','init','migrate'):return emit(dict(status(doc),visibility=sharing.mode(db)))
        if cmd=='read':
            check(0<=args.since<=rev)
            events=[dict(revision=r,at=t,actor=a,fields=json.loads(f)) for r,t,a,f in db.execute('select revision,at,actor,fields from changes where revision>? and revision<=? order by revision',(args.since,rev))]
            doc.pop('previous');doc.update(events=events,checkpoints=[r for r, in db.execute('select revision from checkpoints')],builtin=sorted(BUILTIN))
            return emit(doc if args.photos else redact(doc))
        if cmd=='backup':
            dest=private(args.file);doc.pop('previous')
            with dest.open('x',encoding='utf8') as f:f.write(dump(dict(version=1,**doc)))
            return emit(status(doc))
        if cmd=='update':
            plan=attachments(read(args.file),args);check(plan['profile']==key and plan['base']==rev,'编号或版本已变化，请重新读取')
            s,site=apply(doc['state'],doc['site'],plan)
            if not args.approve:return emit(dict(preview=True,plan=redact(plan)))
        else:
            check(args.base==rev,'请核对当前版本')
            row=db.execute('select state,site from checkpoints where revision=?',(args.revision,)).fetchone()
            check(row,'找不到该检查点');s,site=map(json.loads,row);s['book']['rev']=uid()
            if not args.approve:return emit(dict(preview=True,replaceAll=True,target=redact(s),site=redact(site)))
        emit(write(db,key,rev,s,site,cmd,cmd=='rollback'))

if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:pass
    except (ValueError,TypeError,KeyError,AttributeError,IndexError,OSError,sqlite3.Error) as e:
        sys.exit('Nail Muse · '+str(e))
