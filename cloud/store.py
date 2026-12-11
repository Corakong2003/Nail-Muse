"""Single-owner PostgREST adapter. Conditional writes cover sessions and content."""
import hashlib,json,os,re,secrets,time,urllib.request as http,urllib.error
from model import check,validate,uid,photo
from muse import diff,dump,Conflict
import sharing

class NoRedirect(http.HTTPRedirectHandler):
    def redirect_request(self,*args):return None

class Store:
    def __init__(self):
        base=os.environ['MUSE_SUPABASE_URL'].rstrip('/')
        check(re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',base))
        self.url=base+'/rest/v1/nail_v6'
        self.key=os.environ['MUSE_SERVER_KEY']
        check(self.key.startswith('sb_secret_'))
    def request(self,method,query,data=None,objects=False):
        headers={'apikey':self.key,'Content-Type':'application/json','Prefer':'return=representation'}
        url=self.url.rsplit('/',1)[0]+'/nail_objects' if objects else self.url
        req=http.Request(url+'?'+query,None if data is None else dump(data).encode(),headers,method=method)
        try:
            with http.build_opener(NoRedirect).open(req,timeout=9) as r:return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code==409:raise Conflict()
            raise RuntimeError('database unavailable') from None
    def read(self,fields='*'):
        rows=self.request('GET','id=eq.1&select='+fields)
        if len(rows)!=1:raise RuntimeError('missing owner')
        return rows[0]
    def put(self,value):
        key=hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
        try:self.request('POST','select=key',dict(key=key,value=value),True)
        except Conflict:pass  # immutable, content-addressed
        return key
    def get(self,key):
        check(re.fullmatch('[a-f0-9]{64}',key))
        rows=self.request('GET','key=eq.'+key+'&select=value',objects=True)
        check(len(rows)==1,'附件缺失')
        return rows[0]['value']
    def create(self,row):
        row['doc']=compact(self,row['doc'])
        check(self.request('POST','select=id',row)==[{'id':1}])
    def change(self,row,**patch):
        v=row['version']
        rows=self.request('PATCH',f'id=eq.1&version=eq.{v}&select=version',dict(version=v+1,**patch))
        if rows!=[{'version':v+1}]:raise Conflict()

def credentials(verifier=None):
    return dict(verifier=verifier,sessions={},failures=[])

def size(doc):
    check(len(dump(doc).encode())<=3600000,'档案超过云端单次传输上限，请压缩或移除图片后重试')

def walk(v,fn):
    if isinstance(v,dict):return {k:walk(x,fn) for k,x in v.items()}
    if isinstance(v,list):return [walk(x,fn) for x in v]
    return fn(v)

PREFIX='muse-jpeg:'
def ref(v):return isinstance(v,str) and re.fullmatch(PREFIX+'[a-f0-9]{64}',v)
def images(db,v):
    def pack(x):
        if isinstance(x,str) and x.startswith('data:image/jpeg;base64,'):
            photo(x)
            return PREFIX+db.put(x)
        return x
    return walk(v,pack)

def expand(db,v):
    cache={}
    def unpack(x):
        if not ref(x):return x
        if x not in cache:
            cache[x]=db.get(x[len(PREFIX):]);photo(cache[x])
        return cache[x]
    return walk(v,unpack)

def compact(db,doc):
    out=images(db,doc)
    if out.get('previous') is not None:
        out['previousKey']=db.put(out['previous'])
        out['previous']=None
    size(out)
    return out

def merge_delta(old,changes):
    # Only replace named state sections, with independent book fields.
    check(isinstance(changes,dict) and set(changes)<=set(old))
    state={**old,**changes}
    if 'book' in changes:
        check(isinstance(changes['book'],dict))
        state['book']={**old['book'],**changes['book']}
    return state

def initial(backup,verifier):
    check(backup['version']==1 and re.fullmatch('local-[0-9a-f]{24}',backup['profile']))
    validate(backup['state'],backup['site'])
    doc=dict(profile=backup['profile'],revision=1,state=backup['state'],site=backup['site'],previous=None)
    return dict(id=1,version=1,revision=1,doc=doc,events=[],mode='private',epoch=uid(),edition=None,
                auth=dict(owner=credentials(verifier),guest=credentials()))

def commit(db,row,state,site,actor,restore=False):
    old=row['doc'];rev=row['revision']+1
    # Previously committed image references have already been validated.
    known=set()
    def remember(x):
        if ref(x):known.add(x)
        return x
    walk(old,remember)
    def checked(x):
        if not ref(x):return x
        if x not in known:
            photo(db.get(x[len(PREFIX):]));known.add(x)
        return 'data:image/jpeg;base64,/9j/'
    validate(walk(state,checked),walk(site,checked))
    check(state['book']['rev']!=old['state']['book']['rev'])
    doc=dict(old,revision=rev,state=state,site=site,previous=old['state'] if restore else old.get('previous'))
    doc=compact(db,doc)
    fields=diff(old['state'],state)+(['site'] if site!=old['site'] else [])
    event=dict(revision=rev,actor=actor,fields=fields,at=int(time.time()))
    db.change(row,doc=doc,revision=rev,events=(row['events']+[event])[-200:])
    return dict(revision=rev,fields=fields)

def digest(token):return hashlib.sha256(token.encode()).hexdigest()

def login(db,row,role,pw):
    a=row['auth'][role];now=int(time.time())
    if not a['verifier']:return 403,{}
    a['failures']=[t for t in a['failures'] if now-t<60]
    if len(a['failures'])>=6:return 429,{}
    salt,expected=a['verifier'].split(':')
    if not isinstance(pw,str) or len(pw)>128 or not secrets.compare_digest(sharing.derive(pw,salt),expected):
        a['failures'].append(now);db.change(row,auth=row['auth']);return 401,{}
    token=secrets.token_urlsafe(32)
    live=sorted(((k,v) for k,v in a['sessions'].items() if v>now),key=lambda x:x[1])
    a['sessions']=dict(live[-31:]);a['sessions'][digest(token)]=now+28800;a['failures']=[]
    db.change(row,auth=row['auth'])
    return 200,dict(token=token)

def route(db,op,method,token,body):
    role,action=op.split('/')
    check(role in ('owner','guest'))
    allowed={'login':'POST','logout':'POST','revision':'GET','access':'GET','visit':'GET','owner':method,'photo':'POST','upload':'POST','previous':'GET'}
    if action not in allowed or method!=allowed[action]:return 405,{}
    if action=='owner' and method not in ('GET','PUT'):return 405,{}
    if action not in (('login','logout','owner','revision','photo','upload','previous') if role=='owner' else ('login','logout','visit','access')):return 404,{}
    fields='version,revision,auth,mode,epoch'
    row=db.read(fields)
    a=row['auth'][role];key=digest(token)
    if role=='guest' and row['mode']=='private':return 403,dict(mode='private')
    if action=='login':return login(db,row,role,body.get('password'))
    if role=='owner' or row['mode']=='password':
        if a['sessions'].get(key,0)<=time.time():
            return 401,dict(error='请重新登录')
    if action=='logout':
        a['sessions'].pop(key,None);db.change(row,auth=row['auth']);return 200,dict(ok=True)
    if action=='upload':
        value=body['image'];photo(value);check(value)
        return 200,dict(ref=PREFIX+db.put(value))
    if action in ('owner','visit','photo','previous'):
        extra='edition' if action=='visit' else ('doc,events' if method=='PUT' else 'doc')
        data=db.read('version,'+extra)
        if data['version']!=row['version']:raise Conflict()
        row.update(data)
    if role=='guest':
        result=dict(mode=row['mode'],epoch=row['epoch'])
        if action=='visit':result['edition']=row['edition']
        return 200,result
    if action=='revision':return 200,dict(revision=row['revision'])
    doc=row['doc']
    if action=='previous':
        return 200,dict(previous=db.get(doc['previousKey']) if doc.get('previousKey') else doc.get('previous'))
    if action=='photo':
        key=body['ref'];check(ref(key))
        allowed=set()
        def collect(x):
            if ref(x):allowed.add(x)
            return x
        walk(doc,collect)
        if key not in allowed and doc.get('previousKey'):walk(db.get(doc['previousKey']),collect)
        check(key in allowed)
        return 200,dict(image=expand(db,key))
    if method=='GET':return 200,doc
    check(set(body) in ({'profile','base','state','restore'},{'profile','base','changes','restore'}) and type(body['restore']) is bool)
    if body['profile']!=doc['profile'] or body['base']!=row['revision']:raise Conflict()
    state=body['state'] if 'state' in body else merge_delta(doc['state'],body['changes'])
    return 200,commit(db,row,state,doc['site'],'browser',body['restore'])
