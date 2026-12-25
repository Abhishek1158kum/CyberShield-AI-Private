import main,integrations,httpx,pytest
from fastapi.testclient import TestClient

@pytest.fixture
def client(tmp_path,monkeypatch):
    monkeypatch.setattr(main,'DB',tmp_path/'workspace.db')
    return TestClient(main.app)

def test_sms_redaction_and_chat_scope(client,monkeypatch):
    report=client.post('/api/scans',json={'kind':'sms','content':'Urgent KYC update https://example.org/unique-private-value'}).json()
    assert report['score']>=50 and 'unique-private-value' not in str(report)
    def fake(prompt):
        assert 'unique-private-value' not in prompt and 'Service impersonation' in prompt
        return {'status':'generated','text':'Verify independently.'}
    monkeypatch.setattr(main,'generate',fake)
    body={'question':'What should I do?','report_id':report['id']}
    assert client.post('/api/assistant',json=body).json()['status']=='generated'
    monkeypatch.setattr(main,'verify_user',lambda _: 'different-user')
    assert client.post('/api/assistant',json=body).status_code==404

def test_file_lookup(client,monkeypatch):
    assert client.post('/api/file-report',json={'digest':'a/b'}).status_code==422
    monkeypatch.setenv('VIRUSTOTAL_API_KEY','test')
    def mock(url,**kwargs):
        assert url=='https://www.virustotal.com/api/v3/files/'+'a'*64
        return httpx.Response(200,request=httpx.Request('GET',url),json={'data':{'attributes':{'last_analysis_stats':{'malicious':2}}}})
    monkeypatch.setattr(integrations.httpx,'get',mock)
    assert client.post('/api/file-report',json={'digest':'A'*64}).json()['counts']['malicious']==2

def test_new_routes_require_session(client,monkeypatch):
    monkeypatch.setenv('SUPABASE_URL','https://project.supabase.co')
    monkeypatch.setenv('SUPABASE_PUBLISHABLE_KEY','sb_publishable_test')
    for path,body in [('assistant',{'question':'hello'}),('file-report',{'digest':'0'*64})]:
        assert client.post('/api/'+path,json=body).status_code==401
