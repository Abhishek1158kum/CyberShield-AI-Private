# CyberShield AI · v0.2

CyberShield is a privacy-first security dashboard with explainable URL and email triage, optional AI/reputation enrichment, and optional Supabase sign-in. It is independent of AlgoAudit.

## Start locally (Windows)

From the `hack` workspace:

```powershell
.\cyber-shield\start.ps1 -StayOpen
```

Open http://127.0.0.1:5180. API health: http://127.0.0.1:8780/api/health. The launcher uses CyberShield-specific dependencies if installed; otherwise it reuses the existing AlgoAudit development installations without changing that app. Logs are in `.logs/`.

## Enable the three integrations

A blank, gitignored `cyber-shield/.env` is provided. If absent, copy `.env.example` to `.env`. Do not put private API keys in frontend environment variables, source control, screenshots, or chat. Open the local file:

```powershell
notepad .\cyber-shield\.env
```

1. **Gemini:** In Google AI Studio, use https://aistudio.google.com/apikey to obtain an API key for your own project. Set `GEMINI_API_KEY` in `.env`. `GEMINI_MODEL` defaults to `gemini-helium`; change to a supported model you have access to if necessary. The backend uses the Gemini Interactions API with storage opted out. Only sanitized finding titles and score data are sent; no user-entered URL, email body, account identifier or API token is sent in the prompt. The AI never changes the heuristic score.
2. **VirusTotal:** Get your API key from https://www.virustotal.com/gui/my-apikey and set `VIRUSTOTAL_API_KEY`. Optional lookup uses an existing **URL origin** report via GET; no full paths, query strings, user info, private/reserved URLs, or fresh scan submissions are sent. A missing report is not a safe verdict. Provider quotas and usage terms apply.
3. **Supabase:** Open https://supabase.com/dashboard, choose/create a project, and copy the Project URL and **publishable** key from its Connect dialog (legacy anon key also accepted). Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Never put a service-role or secret key here. Under Authentication enable the email/password provider; set the Site URL to `http://127.0.0.1:5180` and allow that URL (and `http://localhost:5180` if you use it) as redirect URLs for email confirmation. Email confirmation works according to your project's settings. No schema migration is needed in Supabase for login: scan reports remain in local SQLite, partitioned by the remotely verified Supabase user UUID.

Example (replace the placeholders with your own values locally):

```dotenv
GEMINI_API_KEY=
GEMINI_MODEL=gemini-helium
VIRUSTOTAL_API_KEY=
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=
```

Restart both services after editing `.env`, then reload the browser. Use **Integrations & engine** to check configuration. Configured means a key is present, not that a live connection has been validated. Once Supabase is configured, the login/sign-up screen is mandatory; each verified user only sees their own records. If neither Supabase setting is provided, single-user local mode is available. Partial/invalid settings fail closed. Existing anonymous local demo/history stays local and is not silently assigned to an account.

For each scan, opt in to VirusTotal and/or Gemini beside the scan input. Both are off by default and reset after successful scans. External provider failure does not prevent local results. Provider data and Gemini explanations are shown separately in the report and included in JSON export. No live API calls have been verified until your own keys are supplied.

## Standalone installation

From `cyber-shield`:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\frontend
npm install
cd ..
.\start.ps1 -StayOpen
```

Alternatively, use `python -m uvicorn main:app --host 127.0.0.1 --port 8780` in the backend environment and `npm run dev` in frontend.

## Features and limits

- Local URL and email heuristic analysis without visiting suspicious input URLs or opening attachments.
- Four heuristic severity levels, signal explanations, verification steps, account-scoped report history, search, severity filter, JSON export, and deletion.
- Explicitly labeled synthetic demos never contact providers.
- Supabase Auth verifies bearer tokens at `/auth/v1/user` before backend operations. Account isolation lives in SQLite, not a cloud database; cloud-synced storage is future work.
- URL origins and finding descriptions are stored; raw URL paths, queries, embedded credentials and full email text are not retained. Optional provider outputs are saved with each report.
- The local heuristic score is not a malware or phishing verdict. Low risk does not establish safety; high risk is not proof of maliciousness. VirusTotal may have no existing report or may be outdated. Gemini output can be inaccurate.
- Keep this service bound to loopback. Before publicly deploying, add HTTPS, secrets management, request limits and abuse controls, operational monitoring, data-retention policy, and production-reviewed authentication/storage. No deployment or cloud database provisioning has occurred.

## Verification

From `backend`, run `python -m pytest -q` using an environment with pytest and httpx installed. From `frontend`, run `npm run build`. Provider and account-isolation tests mock network responses; live verification requires personal keys and an actual test account.

Provider references: https://ai.google.dev/gemini-api/docs/interactions, https://docs.virustotal.com/reference/url-info, https://supabase.com/docs/guides/auth/quickstarts/react, https://supabase.com/docs/guides/getting-started/api-keys.

## Interactive workspace

Install frontend packages with npm install in cyber-shield/frontend on a fresh checkout. If the original launcher is running, use .\cyber-shield\start.ps1 -RestartApi from the hack directory to update just the API. It checks the API title, port, process lineage and command before stopping the old worker. A normal clean start loads the new routes automatically.

Press Ctrl+K for navigation, tools and theme switching. Trends use scan history. The globe displays simulated activity. The personal score reflects quiz answers on this browser only.

QR images and sample password checks stay in the browser. Review decoded links before scanning. File lookup sends only a SHA-256 digest to VirusTotal when requested. Gemini chat sends your question, recent messages and any selected report summary. Keep secrets out of chat. PDF reports download locally.

For the optional browser extension, open chrome://extensions or edge://extensions, enable Developer mode and choose Load unpacked. Select the cyber-shield/extension folder. The extension opens localhost:5180 with the current HTTP(S) origin ready to review. It does not send paths or queries or automatically start a scan.

## Threat intelligence and profile

The overview refreshes aggregate country counts from https://api.ransomware.live/v2/recentvictims every 15 minutes while mounted. These are reported claims. Geographic markers represent reported victim countries. The optional demo uses synthetic data. Widget visibility and quiz progress stay in this browser per account. The signed-out introduction appears when Supabase is configured.

Service searches filter a cached public Have I Been Pwned catalog in the browser. To enable account checks, set HIBP_API_KEY in the private cyber-shield/.env and restart the API. Only a confirmed signed-in address is eligible. The explicit personal check sends this email to HIBP and does not store results in scan history. See https://haveibeenpwned.com/API/v3 for subscription requirements.

Check for a fake website compares the parsed hostname with an optional trusted domain and simple brand rules. It does not inspect web content. Browser extension 1.1 adds address warnings and a copy-origin button. Reload the unpacked extension to update. It uses http://127.0.0.1:5180/.

## Experimental URL model

Derived from Mohammad, R. and McCluskey, L. (2012), Phishing Websites, UCI Machine Learning Repository, https://doi.org/10.24432/C51W2X, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Run python backend/train_url.py path/to/phishing+websites.zip with the original UCI 327 archive. This trains a reduced decision tree on URL features only. The parser approximates original feature extraction and cannot verify a page. No URLs are fetched by this model.

The fixed random split has 8,844 training rows and 2,211 held-out feature rows. There were 1,132 abstentions, 214 true positives, 636 true negatives, 55 false positives and 174 false negatives. These are dataset results only. No live accuracy is implied. The model cannot establish safety and does not alter the rule score.
