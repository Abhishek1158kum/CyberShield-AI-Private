"""Run python train_url.py path/to/phishing+websites.zip (UCI 327)."""
import json, random, sys, zipfile
from pathlib import Path
from collections import Counter
from itertools import groupby

def train(rows,columns):
    n=len(rows)
    bad=sum(r[-1]==-1 for r in rows)
    node={'bad':bad,'n':n}
    best=0.004
    for i in columns:
        parts=[list(group) for _,group in groupby(sorted(rows,key=lambda r:r[i]),key=lambda r:r[i])]
        if min(map(len,parts))<30:continue
        gain=sum(sum(r[-1]==-1 for r in g)**2/len(g) for g in parts)/n-(bad/n)**2
        if gain>best:
            best=gain
            node['feature']=i
            groups=parts
    if 'feature' in node:
        i=node['feature']
        node['children']={str(g[0][i]):train(g,columns-{i}) for g in groups}
    return node

if __name__=='__main__':
    with zipfile.ZipFile(sys.argv[1]) as z:
        rows=[list(map(int,r.split(','))) for r in z.read('Training Dataset.arff').decode().split('@data')[1].splitlines() if r.strip()]
    assert len(rows)==11055 and all(len(r)==31 for r in rows)
    random.Random(77).shuffle(rows)
    test=rows[:2211]
    tree=train(rows[2211:],{0,1,2,3,4,6,11})
    results=Counter()
    for r in test:
        t=tree
        while 'feature' in t:t=t['children'][str(r[t['feature']])]
        if .3 <= t['bad']/t['n'] < .7:
            results['inconclusive']+=1
            continue
        results[('true' if (t['bad']*2>=t['n'])==(r[-1]==-1) else 'false')+('_positive' if t['bad']*2>=t['n'] else '_negative')]+=1
    print(results)
    Path(__file__).with_name('url_model.json').write_text(json.dumps({'source':'UCI 327','holdout':results,'tree':tree},indent=2))
