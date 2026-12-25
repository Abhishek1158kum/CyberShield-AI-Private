import main, intelligence, httpx, pytest
from fastapi.testclient import TestClient

@pytest.fixture
def client(monkeypatch,tmp_path):
    monkeypatch.setattr(main,'DB',tmp_path/'checks.db')
    monkeypatch.setattr(intelligence,'cache',{})
    monkeypatch.delenv('HIBP_API_KEY',raising=False)
    return TestClient(main.app)

def test_expected_domain(client):
    for domain in ['example.com','mail.example.com','example.com.bad.test','notexample.com']:
        r=client.post('/api/scans',json={'kind':'url','content':'https://'+domain+'/private','expected_domain':'example.com'}).json()
        assert bool(r['signals'])==(domain in ('example.com.bad.test','notexample.com'))
        assert 'private' not in str(r) and r['model']['verdict']
    assert client.post('/api/scans',json={'kind':'url','content':'example.com','expected_domain':'/bad'}).status_code==400
    assert main.analyze('url','paypal.com.fake.test')['score']>=60
    assert main.analyze('url','paypa1.test')['score']>=60

def test_public(client,monkeypatch):
    from io import BytesIO
    monkeypatch.setattr(intelligence,'urlopen',lambda *a,**kw:BytesIO(b'[{"country":"US","victim":"private"},{"country":"us"},{"country":"?"}]'))
    r=client.get('/api/threats').json()
    assert r['items']=={'US':2} and r['total']==3 and 'private' not in str(r)
    assert client.post('/api/breaches/me').status_code==503

def test_account(client,monkeypatch):
    monkeypatch.setenv('HIBP_API_KEY','test')
    monkeypatch.setattr(main,'supabase_config',lambda:dict(configured=True,url='https://example.org',publishable_key='test'))
    def get(url,**kw):
        if 'example.org/auth' in url:
            data={'email':'verified@example.org','email_confirmed_at':'today'}
        else:
            assert url.endswith('verified%40example.org')
            data=[{'Name':'Example'}]
        return httpx.Response(200,request=httpx.Request('GET',url),json=data)
    monkeypatch.setattr(httpx,'get',get)
    r=client.post('/api/breaches/me',headers={'Authorization':'Bearer test'},json={'email':'other@example.org'})
    assert r.json()=={'matches':['Example']}
