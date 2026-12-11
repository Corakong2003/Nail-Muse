"""Optional regression. Supply a trusted, already extracted v0.6.2 directory."""
import json, pathlib, subprocess, sys, tempfile
here=pathlib.Path(__file__).resolve().parents[1]
old=pathlib.Path(sys.argv[1]).resolve()
with tempfile.TemporaryDirectory() as temp:
    base=pathlib.Path(temp)
    def run(root,db,*args):
        return json.loads(subprocess.check_output([sys.executable,str(root/'server/muse.py'),'--db',str(base/db),*map(str,args)]))
    run(old,'seed.sqlite','init',old/'examples/local/iris.json','--approve')
    seed=base/'seed.json'
    run(old,'seed.sqlite','backup',seed)
    data=json.loads(seed.read_text())
    data['state']['feedback'].append(dict(text='只欣赏这副',at='2026-12-10T00:00:00Z'))
    data['state']['ratings']['gilt']='admire'
    seed.write_text(json.dumps(data))
    run(old,'owner.sqlite','migrate',seed,'--approve')
    before=run(old,'owner.sqlite','read','--photos')
    run(old,'owner.sqlite','backup',base/'safe.json')
    after=run(here,'owner.sqlite','read','--photos')
    assert before==after
    assert run(here,'owner.sqlite','status')['visibility']=='private'
    plan=base/'plan.json'
    plan.write_text(json.dumps(dict(profile=after['profile'],base=after['revision'],newIssue=True,picks=[dict(id='amber',why='改试透茶',until='')])))
    assert run(here,'owner.sqlite','update',plan)['preview']
    run(here,'owner.sqlite','update',plan,'--approve')
    updated=run(here,'owner.sqlite','read','--photos')
    assert updated['state']['feedback']==before['state']['feedback']
    assert updated['state']['ratings']==before['state']['ratings']
    assert updated['state']['book']['picks'][0]['id']=='amber'
    run(old,'restore.sqlite','migrate',base/'safe.json','--approve')
    restored=run(old,'restore.sqlite','read','--photos')
    assert all(restored[k]==before[k] for k in ('profile','state','site'))
    print('PASS existing archive, new-process handoff, approved update and old-version backup recovery')
