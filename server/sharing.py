"""Explicit, frozen visitor editions. No path from the visitor API to an owner document."""
from pathlib import Path
import getpass, hashlib, json, secrets, sys, threading, time
from model import BUILTIN, check, string, color

DDL="""CREATE TABLE IF NOT EXISTS visitor_edition(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 mode TEXT NOT NULL CHECK(mode IN ('private','password','public')),
 epoch TEXT NOT NULL, verifier TEXT, edition TEXT
)"""

def setup(db):
    with db:
        db.execute(DDL)
        db.execute("insert or ignore into visitor_edition values(1,'private',?,NULL,NULL)",(secrets.token_hex(16),))

def current(db):
    mode,epoch,verifier,raw=db.execute('select mode,epoch,verifier,edition from visitor_edition where singleton=1').fetchone()
    return mode,epoch,verifier,json.loads(raw) if raw else None

def mode(db):
    if not db.execute("select 1 from sqlite_master where type='table' and name='visitor_edition'").fetchone():return 'private'
    return db.execute('select mode from visitor_edition where singleton=1').fetchone()[0]

def select(doc,plan):
    check(set(plan)<={'profile','base','mode','alias','title','looks','reports','media','taste'},'分享字段不受支持')
    check(plan['profile']==doc['profile'] and plan['base']==doc['revision'],'请重新读取并核对当前档案')
    check(plan['mode'] in ('password','public'))
    src=doc['site']
    for k in ('reports','media'):check(isinstance(plan.get(k,[]),list))
    # Reconstruct each permitted field. Never copy owner state, reasons, free-form extras or history.
    site={k:src[k] for k in ('paper','ink','accent','leaf','layout','coverLook') if k in src}
    site['title']=string(plan['title'],60,True)
    alias=string(plan['alias'],30,True)
    ids=plan['looks']
    check(isinstance(ids,list) and 1<=len(ids)<=30 and len(set(ids))==len(ids),'请选择要展示的款式')
    if site.get('coverLook') not in ids:site.pop('coverLook',None)
    designs={x['id']:x for x in src.get('designs',[])}
    site['designs']=[]
    for key in ids:
        if key in BUILTIN:continue
        check(key in designs,'找不到获准款式')
        d=designs[key]
        site['designs'].append(dict(id=key,cn=d['cn'],en=d['en'],cat=d['cat'],recipe=d['recipe'],tags='',why=''))
    site['reports']=[]
    for i in plan.get('reports',[]):
        check(type(i) is int and 0<=i<len(src.get('reports',[])),'期刊编号无效')
        r=src['reports'][i]
        row={k:r[k] for k in ('date','en','title','text')}
        row['ids']=[k for k in r['ids'] if k in ids]
        check(row['ids'],'期刊至少需要一款获准展示的款式')
        site['reports'].append(row)
    taste=plan.get('taste')
    if taste is not None:
        check(isinstance(taste,dict) and set(taste)<={'summary','shape','colors'})
        site['motto']=string(taste['summary'],100,True)
        if 'shape' in taste:
            check(type(taste['shape']) is int and 0<=taste['shape']<=3)
            site['shape']=taste['shape']
        site['palette']=[]
        for name,hexcode in taste.get('colors',[]):
            site['palette'].append([string(name,30,True),color(hexcode),''])
        check(len(site['palette'])<=9)
        if src.get('journalLook') in ids:site['journalLook']=src['journalLook']
    site['media']={}
    for k in plan.get('media',[]):
        check(k in (set(ids)-BUILTIN)|{'cover'}|({'journal'} if taste else set()),'图片未关联到展示内容')
        check(src.get('media',{}).get(k),'图片不存在')
        site['media'][k]=src['media'][k]
    builtin=json.loads(Path(__file__).with_name('recipes.json').read_text())
    recipes={}
    for key in ids:
        rows=builtin[key] if key in builtin else designs[key]['recipe']
        recipes[key]=[[c,p,f,src.get('shape',0) if shape is None else shape,a]
                      for c,p,f,shape,a in (rows*2 if len(rows)==5 else rows)]
    return dict(alias=alias,looks=ids,taste=bool(taste),site=site,recipes=recipes)

def derive(password,salt):
    return hashlib.pbkdf2_hmac('sha256',password.encode('utf8'),bytes.fromhex(salt),600000).hex()

def new_password(pipe):
    if pipe:
        pw=sys.stdin.readline().rstrip('\r\n')
    else:
        check(sys.stdin.isatty(),'请在私人终端设置密码，或使用 --password-stdin')
        pw=getpass.getpass('访客密码：')
        check(secrets.compare_digest(pw.encode(),getpass.getpass('再次输入：').encode()),'两次输入不一致')
    check(10<=len(pw)<=128 and pw.strip(),'请使用 10 至 128 个字符的独立访客密码')
    salt=secrets.token_hex(16)
    return salt+':'+derive(pw,salt)

def configure(db,args,read,load,redact):
    if args.approve:setup(db)
    prior=current(db) if db.execute("select 1 from sqlite_master where name='visitor_edition'").fetchone() else ('private',None,None,None)
    old,previous,_,old_edition=prior
    if args.cmd=='share':
        check(not (args.file=='-' and args.password_stdin),'计划和密码不能共用标准输入')
        plan=read(args.file);edition=select(load(db),plan);target=plan['mode']
        if not args.approve:
            images={k:hashlib.sha256(v.encode()).hexdigest() for k,v in edition['site']['media'].items()}
            return dict(preview=True,mode=target,edition=redact(edition),imageFingerprints=images)
    elif args.cmd=='passwd':
        check(old=='password','仅密码模式可以改密')
        target=old;edition=old_edition
    else:target='private';edition=None
    if not args.approve:return dict(preview=True,mode=target,invalidatesSessions=True)
    verifier=new_password(args.password_stdin) if target=='password' else None
    with db:
        db.execute('begin immediate')
        if args.cmd!='revoke':
            check(current(db)[1]==previous,'分享设置发生变化，请重新核对')
        if args.cmd=='share':check(select(load(db),plan)==edition)
        db.execute('update visitor_edition set mode=?,epoch=?,verifier=?,edition=? where singleton=1',
                   (target,secrets.token_hex(16),verifier,json.dumps(edition,ensure_ascii=False) if edition else None))
        check(current(db)[0]==target)
    return dict(mode=target,previousSessionsInvalid=True)

class Sessions:
    # Secrets expire on restart. Every request also checks the persisted edition epoch.
    def __init__(self):
        self.lock=threading.Lock()
        self.tokens={}
        self.failures=[]
    def login(self,epoch,verifier,password):
        with self.lock:
            now=time.monotonic()
            self.failures=[t for t in self.failures if now-t<60]
            if len(self.failures)>=6:return 429,None
            salt,expected=verifier.split(':')
            if not isinstance(password,str) or len(password)>128 or not secrets.compare_digest(derive(password,salt),expected):
                self.failures.append(now);return 401,None
            self.failures.clear()
            self.tokens={t:v for t,v in self.tokens.items() if v[0]==epoch and v[1]>now}
            if len(self.tokens)>=64:self.tokens.pop(next(iter(self.tokens)))
            token=secrets.token_urlsafe(32)
            self.tokens[token]=(epoch,now+8*3600)
            return 200,token
    def allowed(self,epoch,token):
        with self.lock:
            version,until=self.tokens.get(token,(None,0))
            return version==epoch and until>time.monotonic()
    def logout(self,token):
        with self.lock:self.tokens.pop(token,None)
