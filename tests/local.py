"""Exercise migration from the v0.3 browser format and private image handling."""
import json, subprocess, sys, tempfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    db=Path(tmp)/'owner.sqlite'
    def run(*args, data=None, ok=True):
        res=subprocess.run([sys.executable,str(root/'server/muse.py'),'--db',str(db),*args],input=json.dumps(data),text=True,capture_output=True)
        assert (res.returncode==0)==ok,res.stderr
        if ok:return json.loads(res.stdout)
    tip=dict(c='#ddccbb',p=0,f=0,s=0,a='#222222',w=2,lock=False)
    state=dict(book=dict(version=1,name='Test',rev='legacy',notes=[],picks=[],history=[],reasons=[],sources=[]),ratings={'removed':'want'},wear=[],feedback=[{'text':'细边'}],saved=[],draft={'name':'旧手稿','tips':[tip]*10})
    backup=dict(version=1,profile='local-'+'a'*24,state=state)
    assert run('migrate','-',data=backup)['preview'] and not db.exists()
    run('migrate','-','--approve',data=backup)
    assert run('read')['state']==state
    assert db.stat().st_mode & 0o077==0
    run('migrate','-','--approve',data=backup,ok=False)
    plan=dict(profile=backup['profile'],base=1,sources=[dict(id='ref',kind='worn',text='fixture')])
    # Byte-level fixture only. Never used for rendering.
    image=Path(tmp)/'test.jpg';image.write_bytes(bytes.fromhex('ffd8ffffd9'))
    run('update','-','--approve','--jpeg','source.ref',str(image),'--jpeg','cover',str(image),data=plan)
    assert 'data:image' not in json.dumps(run('read'))
    assert run('read','--photos')['site']['media']['cover'].startswith('data:image/jpeg')
    bad=dict(profile=backup['profile'],base=2,site={'paper':'url(remote)'})
    run('update','-','--approve',data=bad,ok=False)
    assert run('status')['revision']==2
    assert run('read','--since','2')['events']==[]
    run('update','-','--approve',data=dict(profile=backup['profile'],base=2,name='Safe'))
    assert 'data:image' not in json.dumps(run('rollback','2','--base','3'))
    print('Legacy migration, permissions, redaction, invalid update and cursor passed')
