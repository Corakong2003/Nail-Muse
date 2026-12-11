import sys,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root/'server'),str(root/'cloud')]
from model import blank
from design_adapter import propose
doc=dict(profile='local-'+'a'*24,revision=1,state=blank('Private'),site={})
sample=json.loads((root/'examples/local/iris.json').read_text())['site']['designs'][0]
assert propose(None,'',doc) is None
sent=[]
result=propose(lambda brief:sent.append(brief) or sample,'tea',doc)
assert result['preview'] and sent==['tea'] and doc['site']=={}
try:propose(lambda _:dict(sample,recipe=[]),'tea',doc)
except ValueError:pass
else:raise AssertionError('invalid recipe accepted')
print('PASS optional design adapter, minimal input, validation and preview only')
