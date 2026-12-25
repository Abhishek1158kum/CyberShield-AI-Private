from pathlib import Path
import json,re
from urllib.parse import urlsplit

tree=json.loads(Path(__file__).with_name('url_model.json').read_text())['tree']
brands=['paypal','microsoft','google','amazon','netflix','apple','instagram','facebook','whatsapp','github']
def classify(url,host,ip):
    dots=host.removeprefix('www.').rstrip('.').count('.')
    features={0:-1 if ip else 1,1:1 if len(url)<54 else 0 if len(url)<=75 else -1,
        2:-1 if host in {'tinyurl.com','bit.ly','t.co','is.gd','cutt.ly','ow.ly'} else 1,
        3:-1 if '@' in url else 1,4:-1 if url.rfind('//')>7 else 1,
        6:1 if dots<=1 else 0 if dots==2 else -1,11:-1 if 'https' in host else 1}
    node=tree
    while 'feature' in node:
        child=node['children'].get(str(features[node['feature']]))
        if not child:break
        node=child
    share=node['bad']/node['n']
    verdict='Phishing-like structure' if share>=.7 else 'Inconclusive' if share>=.3 else 'Less common in phishing examples'
    return {'verdict':verdict,'note':'Experimental UCI decision tree. URL structure alone cannot confirm safety.'}

def impersonation(host,expected):
    host=host.lower().rstrip('.')
    if expected:
        try:domain=expected.lower().rstrip('.').encode('idna').decode()
        except UnicodeError:raise ValueError('Use a domain name without a path.') from None
        if not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}',domain):
            raise ValueError('Enter a trusted domain such as example.com, without a path.')
        if host!=domain and not host.endswith('.'+domain):
            return 'The destination is outside the expected domain. Verify the address independently.'
    for brand in brands:
        if host==brand+'.com' or host.endswith('.'+brand+'.com'):continue
        if (brand+'.com.') in host or any(
            label.translate(str.maketrans('01','ol'))==brand and label!=brand or
            re.fullmatch(brand+r'-(login|support|secure|verify|billing)(-.*)?',label)
            for label in host.split('.')):
            return 'The hostname resembles '+brand+'.com but is outside that domain. Check the official app.'
    return None
