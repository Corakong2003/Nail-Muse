"""Optional trusted server-side extension. No provider, network or automatic write by default."""
from model import apply,check,token

def propose(provider,brief,doc):
    if provider is None:return None
    check(isinstance(brief,str) and 0<len(brief)<=1500)
    # Only send the separately approved brief. Treat the returned design as data.
    design=provider(brief)
    check(isinstance(design,dict))
    key=token(design['id'])
    plan=dict(profile=doc['profile'],base=doc['revision'],site=dict(designs=[design]))
    apply(doc['state'],doc['site'],plan)
    return dict(preview=True,designId=key,plan=plan)
