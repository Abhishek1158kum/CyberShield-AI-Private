"""Aggregate public data without storing targets or addresses."""
import os,re,time,json
from urllib.request import Request,urlopen
from collections import Counter
from datetime import datetime,timezone
from threading import Lock
from urllib.parse import quote
import httpx
from fastapi import HTTPException

cache={}
guard=Lock()
def public_feed(kind):
    url,ttl = {
        'threats':('https://api.ransomware.live/v2/recentvictims',900),
        'breaches':('https://haveibeenpwned.com/api/v3/breaches',21600)
    }[kind]
    with guard:
        now=time.monotonic()
        expires,data=cache.get(kind,(0,None))
        if now<expires and data:return data
        try:
            request=Request(url,headers={'User-Agent':'CyberShield-AI/1.0'})
            with urlopen(request,timeout=14) as reply:
                rows=json.load(reply)
            if not isinstance(rows,list) or not rows:raise ValueError()
            if kind=='threats':
                counts=Counter(str(r.get('country','')).upper() for r in rows)
                items={k:v for k,v in counts.items() if re.fullmatch('[A-Z]{2}',k)}
            else:
                items=[{k:r.get(k) for k in ('Title','Domain','BreachDate','DataClasses')} for r in rows if r.get('Domain')]
            if not items:raise ValueError()
            result={'items':items,'total':len(rows),'asOf':datetime.now(timezone.utc).isoformat(),'stale':False}
            cache[kind]=(now+ttl,result)
            return result
        except (OSError, ValueError,TypeError,AttributeError):
            if data:
                cache[kind]=(now+60,dict(data,stale=True))
                return cache[kind][1]
            raise HTTPException(503,'Public feed unavailable. Try again later.') from None

def personal_breaches(authorization,config):
    key=os.getenv('HIBP_API_KEY','').strip()
    if not key:raise HTTPException(503,'Personal lookup requires a server HIBP_API_KEY. Use the official checker below.')
    if not config['configured'] or not authorization:raise HTTPException(403,'Sign in with a verified email first.')
    try:
        r=httpx.get(config['url']+'/auth/v1/user',headers={'Authorization':authorization,'apikey':config['publishable_key']},timeout=8)
        r.raise_for_status()
        user=r.json()
        if not user.get('email_confirmed_at') or not user.get('email'):raise HTTPException(403,'Confirm your email first.')
        r=httpx.get('https://haveibeenpwned.com/api/v3/breachedaccount/'+quote(user['email'],safe=''),headers={'hibp-api-key':key,'User-Agent':'CyberShield-AI/1.0'},timeout=10)
        if r.status_code==404:return {'matches':[]}
        if r.status_code==429:raise HTTPException(429,'Please wait before another lookup.')
        r.raise_for_status()
        return {'matches':[b['Name'] for b in r.json()]}
    except (httpx.HTTPError,ImportError,ValueError,KeyError,TypeError):
        raise HTTPException(503,'Personal lookup unavailable. Check the HIBP subscription.') from None
