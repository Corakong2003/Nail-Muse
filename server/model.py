"""The shared owner document. Never execute a profile or interpret arbitrary HTML."""
import copy, datetime as dt, json, re, secrets

BUILTIN = {'pine','rain','wine','edge','amber','blush'}
SCOPES = {'issue','lasting','recent','occasion','avoid','unknown'}
def uid():
    return secrets.token_hex(12)

def check(ok, msg='字段或文件格式无效'):
    if not ok:
        raise ValueError(msg)

def string(v, limit=1000, required=False):
    check(isinstance(v,str) and len(v)<=limit and (not required or v.strip()),'文字缺失或过长')
    return v

def token(v):
    check(isinstance(v,str) and re.fullmatch('[A-Za-z0-9_-]{1,64}',v) and v not in ('__proto__','constructor','prototype'),'请核对编号')
    return v

def color(v):
    check(isinstance(v,str) and re.fullmatch('#[0-9a-fA-F]{6}',v),'颜色需要六位十六进制值')
    return v

def date(v):
    if v:
        check(dt.date.fromisoformat(v).isoformat()==v)
    else:
        check(v=='')

def photo(v):
    check(v=='' or (isinstance(v,str) and len(v)<=240000 and re.fullmatch('data:image/jpeg;base64,[a-zA-Z0-9+/]+=*',v)),'图片请使用压缩 JPEG 预览')

def unique(rows):
    check(isinstance(rows,list))
    check(len({token(x['id']) for x in rows})==len(rows),'编号重复')
    return rows

def tip(t):
    color(t['c']);color(t['a'])
    for k,n in [('p',7),('f',3),('s',4),('w',7)]:
        check(type(t[k]) is int and 0<=t[k]<n)
    check(t['w'] and type(t['lock']) is bool)

def snapshot(b):
    for n in unique(b['notes']):
        check(n['scope'] in SCOPES and n['status'] in ['待确认','很像我','有点像','不太对','已撤回'])
        string(n['text'],300,True);string(n['evidence'],400,True);string(n.get('term',''),60)
        check(type(n.get('ended',False)) is bool and (not n.get('ended') or n['scope']=='issue'))
        check(n['scope']!='issue' or not n['until'],'仅本期不填日期')
        date(n['until'])
        check(n['until'] or n['scope'] not in ('recent','occasion'),'近期和场合需截止日期')
    check(len(b['picks'])<=3)
    for p in unique(b['picks']):
        string(p['why'],350,True);date(p['until'])

def validate(s,site):
    b=s['book'];check(b['version']==1);string(b['name'],30,True);token(b['rev']);snapshot(b)
    for k in ['history','reasons','sources']:
        check(isinstance(b[k],list))
    for h in b['history']:
        snapshot(h);string(h['label']);string(h['at'])
    for x in unique(b['sources']):
        check(x['kind'] in ['worn','wish','saved','site']);string(x['text']);photo(x['photo'])
    for r in b['reasons']:
        token(r['id']);string(r['reason']);string(r['rating']);string(r['at'])
    for k in ['saved','feedback','wear']:
        check(isinstance(s[k],list))
    for d in [s['draft']]+s['saved']:
        string(d['name']);check(isinstance(d['tips'],list) and len(d['tips'])==10)
        for t in d['tips']:tip(t)
    for f in s['feedback']:string(f['text'])
    for w in s['wear']:
        for k in ['name','date','note','repeat']:string(w[k])
        for k in ['look','comfort']:string(w.get(k,''))
        photo(w.get('photo',''))
        if w.get('remind'):
            check(re.fullmatch('[a-f0-9]{24}',w['id']) and w['date']);date(w['date'])
    for k,v in s['ratings'].items():
        token(k);check(v in ['want','admire','skip'])
    check(set(site)<=set('title motto paper ink accent leaf designs media layout note shape palette details reports coverLook journalLook mirrorLook maintenance bindings features'.split()),'网站配置包含未知字段')
    maintenance=site.get('maintenance',{})
    check(isinstance(maintenance,dict) and set(maintenance)<=set('last next pending cadence timezone scope visual channel stop task'.split()))
    for k,v in maintenance.items():
        string(v,500)
        if k in ('last','next'):date(v)
    bindings=site.get('bindings',{})
    check(isinstance(bindings,dict) and set(bindings)<={'shape','palette','motto','note','details'})
    for ids in bindings.values():
        check(isinstance(ids,list) and all(token(x) for x in ids))
    for k in ['paper','ink','accent','leaf']:
        if k in site:color(site[k])
    for k in ['title','motto']:
        if k in site:string(site[k],60,True)
    check(site.get('layout','classic') in ('classic','editorial'))
    string(site.get('note',''),350)
    if 'shape' in site:check(type(site['shape']) is int and 0<=site['shape']<4)
    for k in ['coverLook','journalLook','mirrorLook']:
        if k in site:check(site[k] in BUILTIN or (k=='coverLook' and site[k]=='current'))
    palette=site.get('palette',[])
    check(isinstance(palette,list) and len(palette)<=9)
    for label,hexcode,reason in palette:
        string(label,30,True);color(hexcode);string(reason,300,True)
    lengths={k:5 for k in BUILTIN}
    lengths.update({d['id']:len(d['recipe']) for d in site.get('designs',[])})
    check(isinstance(site.get('details',[]),list))
    for label,look,index,reason in site.get('details',[]):
        string(label,30,True);string(reason,300,True)
        check(look in lengths and type(index) is int and 0<=index<lengths[look])
    check(isinstance(site.get('reports',[]),list))
    features=site.get('features',{})
    check(isinstance(features,dict))
    for key,labels in features.items():
        check(key in lengths and isinstance(labels,list) and len(labels)<=40)
        for label in labels:string(label,60,True)
    for r in site.get('reports',[]):
        for k in ['date','en','title','text']:string(r[k],1000,True)
        for field in ('observed','until'):date(r.get(field,''))
        for field in ('source','region'):string(r.get(field,''),500)
        check(isinstance(r['ids'],list) and r['ids'] and all(k in lengths for k in r['ids']))
    media=site.get('media',{})
    check(isinstance(media,dict))
    for k,v in media.items():
        check(k in {'cover','journal'}|{x['id'] for x in site.get('designs',[])})
        photo(v)
    for d in unique(site.get('designs',[])):
        check(d['id'] not in BUILTIN and type(d['cat']) is int and d['cat'] in (0,1,2))
        check(set(d)=={'id','cn','en','cat','tags','why','recipe'})
        for k in ['cn','en','tags','why']:string(d[k],350,True)
        check(isinstance(d['recipe'],list) and len(d['recipe']) in (5,10))
        for row in d['recipe']:
            check(isinstance(row,list) and len(row)==5)
            c,p,f,shape,a=row
            tip(dict(c=c,p=p,f=f,s=shape,a=a,w=2,lock=False))

def blank(name):
    t=dict(c='#deb39e',a='#b28a39',w=2,p=0,f=0,s=0,lock=False)
    return dict(book=dict(version=1,name=name,rev=uid(),notes=[],picks=[],sources=[],reasons=[],history=[]),
                draft=dict(name='我的第一副',tips=[t.copy() for _ in range(10)]),ratings={},saved=[],feedback=[],wear=[])

def apply(state,site,plan):
    check(set(plan)<=set('profile base name site sources changes picks newIssue'.split()),'提案有未知字段')
    s=copy.deepcopy(state);b=s['book'];style=copy.deepcopy(site)
    if 'name' in plan:b['name']=plan['name']
    additions=plan.get('site',{})
    style.update(additions)
    if 'media' in additions:style['media']={**site.get('media',{}),**additions['media']}
    if 'designs' in additions:
        style['designs']=site.get('designs',[])+additions['designs']
    for x in plan.get('sources',[]):
        check(set(x)<={'id','kind','text','photo'})
        b['sources'].append({'photo':'',**x})
    if 'picks' in plan or plan.get('changes'):
        b['history'].append(dict(at=dt.datetime.now(dt.timezone.utc).isoformat(),label='Agent 更新前',notes=copy.deepcopy(b['notes']),picks=b['picks']))
    check(type(plan.get('newIssue',False)) is bool)
    if plan.get('newIssue'):
        check('picks' in plan,'换期需明确本期选款')
        for note in b['notes']:
            if note['scope']=='issue':note['ended']=True
    seen=set()
    for change in plan.get('changes',[]):
        x=dict(change);op=x.pop('op');key=token(x['id'])
        old=next((n for n in b['notes'] if n['id']==key),None)
        check(key not in seen and op in ('add','edit','withdraw') and (op=='add')==(old is None),'判断编号或操作冲突')
        seen.add(key)
        if op=='withdraw':
            check(set(x)=={'id'});old['status']='已撤回';continue
        check(set(x)<={'id','scope','text','evidence','until','term','source'})
        if op=='edit' and 'source' not in x and ('text' in x or 'evidence' in x):
            old.pop('source',None)
        if 'source' in x:
            check(any(v['id']==x['source'] and v['kind']!='site' for v in b['sources']),'判断必须引用美甲资料')
        if old:b['notes'].remove(old)
        b['notes'].append({'until':'',**x,'status':'待确认'})
    if 'picks' in plan:
        ids=BUILTIN|{x['id'] for x in style.get('designs',[])}
        for x in plan['picks']:
            check(x['id'] in ids and s['ratings'].get(x['id']) not in ('skip','admire'),'选款不存在或已被排除')
        b['picks']=plan['picks']
    b['rev']=uid();validate(s,style)
    return s,style
