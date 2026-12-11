"""Private Agent CLI. Never deploy this file or the source repository."""
import sys,os,argparse,json,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
sys.path.insert(0,str(ROOT/'server'))
from store import expand,compact,Store,Conflict,credentials,initial,commit,size
from muse import emit,redact,read,private,BUILTIN
from model import check,apply,uid
import sharing

def build(dest):
    dest=private(dest);dest.mkdir(mode=0o700,parents=True,exist_ok=False)
    web=ROOT/'website';public=dest/'public'
    for d in ('api','lib','public/components','public/themes','public/profiles','public/assets'):(dest/d).mkdir(parents=True)
    for f in ('model.py','muse.py','sharing.py','recipes.json'):shutil.copy(ROOT/'server'/f,dest/'lib'/f)
    shutil.copy(HERE/'store.py',dest/'lib')
    shutil.copy(HERE/'index.py',dest/'api/gateway.py')
    for f in ['app.js','journal.js','edition.js','bridge.js','visitor.js','style.css','components/nails.js','themes/cafe.js','profiles/mira.js']+['assets/'+x+'.webp' for x in BUILTIN|{'cafe','notes'}]:
        shutil.copy(web/f,public/f)
    shutil.copy(HERE/'signin.js',public)
    html=(web/'index.html').read_text().replace("connect-src 'none'","connect-src 'self'").replace('<html lang','<html data-cloud="yes" lang')
    needle='<script defer src="journal.js"></script><script defer src="app.js"></script>'
    check(needle in html)
    for page,script in [('index','signin'),('visit','visitor')]:
        (public/(page+'.html')).write_text(html.replace(needle,'<script defer src="'+script+'.js"></script>'))
    headers={'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"frame-ancestors 'none'; form-action 'self'; base-uri 'none'"}
    config=dict(outputDirectory='public',functions={'api/gateway.py':{'includeFiles':'lib/**'}},headers=[dict(source='/(.*)',headers=[dict(key=k,value=v) for k,v in headers.items()])])
    (dest/'vercel.json').write_text(json.dumps(config))
    return dict(bundle=str(dest),deployed=False)

def run():
    os.umask(0o077)
    p=argparse.ArgumentParser();p.add_argument('action',choices='build init status read backup update share shared revoke passwd upgrade'.split())
    p.add_argument('file',nargs='?');p.add_argument('--approve',action='store_true');p.add_argument('--password-stdin',action='store_true');p.add_argument('--since',type=int,default=0)
    args=p.parse_args();cmd=args.action
    if cmd=='build':return build(args.file)
    if cmd=='init':
        source=read(args.file)
        if not args.approve:return dict(preview=True,upload=redact(initial(source,None)['doc']),visibility='private')
        db=Store();db.create(initial(source,sharing.new_password(args.password_stdin)))
        return dict(created=True,visibility='private')
    db=Store();row=db.read();doc=row['doc'];rev=row['revision']
    if cmd=='status':return dict(profile=doc['profile'],revision=rev,visibility=row['mode'])
    if cmd=='shared':return dict(mode=row['mode'],edition=redact(row['edition']))
    if cmd=='upgrade':
        if not args.approve:return dict(preview=True,revision=rev)
        db.change(row,doc=compact(db,doc))
        return dict(upgraded=True,revision=rev)
    if cmd in ('backup','share','update'):
        doc=expand(db,doc)
    if cmd=='read':
        check(0<=args.since<=rev)
        return redact(dict(profile=doc['profile'],revision=rev,state=doc['state'],site=doc['site'],events=[e for e in row['events'] if e['revision']>args.since],historyLimited=len(row['events'])==200))
    if cmd=='backup':
        with private(args.file).open('x',encoding='utf8') as f:json.dump(dict(version=1,profile=doc['profile'],state=doc['state'],site=doc['site']),f,ensure_ascii=False)
        return dict(saved=True,revision=rev)
    if cmd=='passwd':
        if not args.approve:return dict(preview=True,logoutAllOwners=True)
        row['auth']['owner']=credentials(sharing.new_password(args.password_stdin))
        db.change(row,auth=row['auth']);return dict(changed=True)
    if cmd in ('update','share'):
        plan=read(args.file)
        check(plan['profile']==doc['profile'] and plan['base']==rev)
    if cmd=='update':
        state,site=apply(doc['state'],doc['site'],plan)
        if not args.approve:return dict(preview=True,plan=redact(plan))
        return commit(db,row,state,site,'agent')
    edition=sharing.select(doc,plan) if cmd=='share' else None
    mode=plan['mode'] if edition else 'private'
    size(edition)
    if not args.approve:return dict(preview=True,mode=mode,edition=redact(edition))
    row['auth']['guest']=credentials(sharing.new_password(args.password_stdin) if mode=='password' else None)
    db.change(row,auth=row['auth'],mode=mode,epoch=uid(),edition=edition)
    return dict(mode=mode)

if __name__=='__main__':
    try:emit(run())
    except Conflict:sys.exit('版本冲突或档案已存在，请重新读取。')
    except Exception:sys.exit('操作未确认。请核对配置、权限、版本、文件和大小，回读后再继续。')
