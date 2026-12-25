import pytest
from fastapi.testclient import TestClient
import main


def test_url_local_analysis_and_redaction():
    result = main.analyze("url", "http://secret:pass@192.0.2.1:8080/reset/file.exe?token=private")
    assert result["risk"] == "critical"
    assert result["target"] == "http://192.0.2.1:8080"
    assert "private" not in str(result) and "secret" not in str(result)


def test_email_signals_and_privacy():
    result = main.analyze("email", "URGENT: account suspended. Send password immediately. https://example.com")
    assert result["risk"] == "high"
    assert "account suspended" not in str(result)


@pytest.mark.parametrize("url", ["javascript:alert(1)", "http://", "bad url", "ftp://example.org", "https://example.org:99999", "https://evil..example.org"])
def test_invalid_urls(url):
    with pytest.raises(ValueError):
        main.analyze("url", url)


def test_history_demo_and_delete(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB", tmp_path / "test.db")
    client = TestClient(main.app)
    assert client.get("/api/health").json()["status"] == "ok"
    assert client.get("/api/scans").json() == []
    response = client.post("/api/scans", json={"kind": "url", "content": "https://example.org"})
    assert response.status_code == 201
    report = response.json()
    assert report["score"] == 0 and report["demo"] is False
    assert client.get("/api/scans").json()[0]["id"] == report["id"]
    assert client.delete("/api/scans/" + report["id"]).status_code == 200
    assert client.post("/api/demo").status_code == 201
    assert all(item["demo"] for item in client.get("/api/scans").json())
    before = client.get("/api/scans").json()
    assert client.post("/api/demo").status_code == 201
    assert client.get("/api/scans").json() == before
