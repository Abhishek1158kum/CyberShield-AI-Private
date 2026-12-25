import pytest


@pytest.fixture(autouse=True)
def isolate_provider_credentials(monkeypatch):
    # Tests must never contact real accounts or consume provider quota.
    for name in ('GEMINI_API_KEY','GEMINI_MODEL','VIRUSTOTAL_API_KEY','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY'):
        monkeypatch.delenv(name, raising=False)
