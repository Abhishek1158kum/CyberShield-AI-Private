import base64
import json
import sqlite3
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
import main
import integrations


@pytest.fixture(autouse=True)
def clean_env(monkeypatch, tmp_path):
    for key in ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','GEMINI_API_KEY','GEMINI_MODEL','VIRUSTOTAL_API_KEY']:
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setattr(main, 'DB', tmp_path / 'scans.db')


def response(code, body):
    return httpx.Response(code, json=body, request=httpx.Request('GET', 'https://mock.example'))


def test_local_default_and_key_redaction(monkeypatch):
    monkeypatch.setenv('GEMINI_API_KEY','test-gemini-secret')
    monkeypatch.setenv('VIRUSTOTAL_API_KEY','test-vt-secret')
    monkeypatch.setenv('SUPABASE_URL','https://project.supabase.co')
    monkeypatch.setenv('SUPABASE_PUBLISHABLE_KEY','sb_secret_never_expose')
    client=TestClient(main.app)
    cfg=client.get('/api/config')
    assert cfg.json()['supabase']['required'] and not cfg.json()['supabase']['configured']
    assert not any(secret in cfg.text for secret in ['test-gemini-secret','test-vt-secret','sb_secret_never_expose'])
    assert client.get('/api/scans').status_code == 503


def test_unconfigured_checkboxes_fail_soft():
    client=TestClient(main.app)
    report=client.post('/api/scans',json={'kind':'url','content':'https://example.org','use_gemini':True,'use_virustotal':True}).json()
    assert report['virustotal']['status']=='not_configured'
    assert report['gemini']['status']=='not_configured'
    assert report['score']==0


def test_providers_keep_raw_data_local(monkeypatch):
    monkeypatch.setenv('GEMINI_API_KEY','gemini-test')
    monkeypatch.setenv('VIRUSTOTAL_API_KEY','vt-test')
    def vt(url, **kwargs):
        assert url.startswith('https://www.virustotal.com/api/v3/urls/')
        code=url.rsplit('/',1)[1]
        assert base64.urlsafe_b64decode(code+'='*(-len(code)%4)).decode()=='https://public-domain.com'
        assert kwargs['headers']['x-apikey']=='vt-test'
        return response(200, {'data':{'attributes':{'last_analysis_stats':{'malicious':4,'suspicious':2,'harmless':50,'undetected':20},'last_analysis_date':1700000000}}})
    def gemini(url, **kwargs):
        assert url=='https://generativelanguage.googleapis.com/v1beta/interactions'
        prompt=kwargs['json']['input']
        for secret in ('public-domain.com','secret-password','private-token','user:'):
            assert secret not in prompt
        assert kwargs['json']['store'] is False
        return response(200, {'steps':[{'type':'thought','content':[{'type':'text','text':'not for display'}]},{'type':'model_output','content':[{'type':'text','text':'Verify the origin independently.'}]}]})
    monkeypatch.setattr(integrations.httpx,'get',vt)
    monkeypatch.setattr(integrations.httpx,'post',gemini)
    client=TestClient(main.app)
    report=client.post('/api/scans',json={'kind':'url','content':'https://user:secret-password@public-domain.com/login?token=private-token','use_gemini':True,'use_virustotal':True}).json()
    assert report['virustotal']['counts']['malicious']==4
    assert report['gemini']['text']=='Verify the origin independently.'
    assert report['score']==45
    assert 'private-token' not in json.dumps(report)


@pytest.mark.parametrize('origin',['https://example.org','http://192.168.1.1','https://internal.local','https://sub.example.com','http://[::1]'])
def test_private_reserved_and_demo_urls_not_uploaded(monkeypatch,origin):
    monkeypatch.setenv('VIRUSTOTAL_API_KEY','vt-test')
    def forbidden(*args,**kwargs): raise AssertionError('Network is forbidden for these origins')
    monkeypatch.setattr(integrations.httpx,'get',forbidden)
    assert integrations.vt_origin_lookup(origin)['status']=='skipped'


def test_provider_404_and_quota(monkeypatch):
    monkeypatch.setenv('VIRUSTOTAL_API_KEY','vt-test')
    monkeypatch.setenv('GEMINI_API_KEY','gemini-test')
    monkeypatch.setattr(integrations.httpx,'get',lambda *a,**kw:response(404,{}))
    monkeypatch.setattr(integrations.httpx,'post',lambda *a,**kw:response(429,{}))
    assert integrations.vt_origin_lookup('https://public-domain.com')['status']=='not_found'
    assert integrations.gemini_explanation(main.analyze('email','urgent login'))['status']=='error'


def test_supabase_verified_user_scope_and_old_database_migration(monkeypatch):
    with sqlite3.connect(main.DB) as con:
        con.execute('CREATE TABLE scans (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL)')
        con.execute('INSERT INTO scans VALUES (?,?,?)',('legacy','2026-01-01',json.dumps({'id':'legacy'})))
    uid1,uid2=str(uuid4()),str(uuid4())
    monkeypatch.setenv('SUPABASE_URL','https://project.supabase.co')
    monkeypatch.setenv('SUPABASE_PUBLISHABLE_KEY','sb_publishable_test')
    def verify(url,**kwargs):
        assert url=='https://project.supabase.co/auth/v1/user'
        assert kwargs['headers']['apikey']=='sb_publishable_test'
        token=kwargs['headers']['Authorization']
        if token=='Bearer token1': return response(200,{'id':uid1})
        if token=='Bearer token2': return response(200,{'id':uid2})
        return response(401,{})
    monkeypatch.setattr(integrations.httpx,'get',verify)
    client=TestClient(main.app)
    a={'Authorization':'Bearer token1'}; b={'Authorization':'Bearer token2'}
    assert client.get('/api/scans').status_code==401
    assert client.get('/api/scans',headers={'Authorization':'Bearer forged'}).status_code==401
    assert client.get('/api/scans',headers=a).json()==[]
    assert client.get('/api/config').json()['supabase']['configured'] is True
    saved=client.post('/api/scans',headers=a,json={'kind':'url','content':'https://example.org'}).json()
    assert client.get('/api/scans',headers=a).json()[0]['id']==saved['id']
    assert client.get('/api/scans',headers=b).json()==[]
    assert client.delete('/api/scans/'+saved['id'],headers=b).status_code==404
    assert client.delete('/api/scans/'+saved['id'],headers=a).status_code==200
    assert client.post('/api/demo',headers=a).status_code==201
    assert client.get('/api/scans',headers=b).json()==[]
    monkeypatch.delenv('SUPABASE_URL');monkeypatch.delenv('SUPABASE_PUBLISHABLE_KEY')
    assert client.get('/api/scans').json()==[{'id':'legacy'}]
