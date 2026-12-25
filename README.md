# CyberShield AI

CyberShield AI helps you review suspicious links, emails, text messages and QR codes. It explains which warning signs it found, shows how each one affected the risk score and suggests what to check next. The scanner analyzes the address without visiting the submitted website.

[Quick start](#quick-start) · [Optional integrations](#optional-integrations) · [Browser extension](#browser-extension) · [Development](#development)

## Quick start

Use Python 3.10 or later, Node.js 22 and npm. Run these PowerShell commands from the repository root, the folder containing [start.ps1](start.ps1).

```powershell
python -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm --prefix frontend install
.\start.ps1 -StayOpen
```

Open [CyberShield AI](http://127.0.0.1:5180/) and keep the launcher window open. A fresh checkout runs in single-user mode without API keys.

### Try a scan

1. In **URL scanner**, paste `https://paypal.com.example.test`.
2. Expand **Check for a fake website** and enter `paypal.com` as the expected domain.
3. Leave the external lookups off and select **Run scan**. The report should flag a possible impersonation because the hostname ends in `example.test`.
4. Download the PDF or reopen the result in **Scan history**. Use **Load demo** to explore the dashboard with synthetic reports.

## Explore the workspace

| Feature | What you can do |
| --- | --- |
| URL, email and SMS analysis | Review suspicious wording, requests for credentials, unusual hostnames and domain mismatches. |
| QR scanner | Decode an image in the browser and review the destination before scanning it. |
| File reputation | Calculate a SHA-256 digest locally or paste a digest to request an existing VirusTotal report. |
| Breach checker | Search the public breach catalog by service or domain. A service listing alone cannot establish personal exposure. |
| Threat globe | Explore reported victim countries from [Ransomware.live](https://www.ransomware.live/). The globe refreshes every 15 minutes while open. Unmapped reports stay in the total. The separate demo uses fictional data. |
| Dashboard and reports | Choose visible widgets, compare daily or weekly trends, filter history and export PDF or JSON reports. |
| Security practice | Try a sample passphrase, take the awareness quiz and review achievements in **My profile**. |

Press **Ctrl+K** to switch tools or change the theme. The personal awareness score measures quiz performance only.

## Optional integrations

Create a local settings file from [.env.example](.env.example). The following commands preserve an existing configuration.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

| Service | Settings in the root `.env` | What leaves the app |
| --- | --- | --- |
| [Google AI Studio](https://aistudio.google.com/apikey) | `GEMINI_API_KEY`, `GEMINI_MODEL` | Scan explanations use finding titles and scores. Assistant chat sends your question, recent messages and any selected report summary. |
| [VirusTotal](https://www.virustotal.com/gui/my-apikey) | `VIRUSTOTAL_API_KEY` | A requested lookup sends the URL origin or file digest. The file stays on your device. |
| [Supabase](https://supabase.com/dashboard) | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Supabase handles sign-in and token verification. Saved reports remain in local SQLite, scoped to the verified user. |
| [Have I Been Pwned](https://haveibeenpwned.com/API/v3) | `HIBP_API_KEY` | A personal lookup sends your confirmed account email when you explicitly request it. This requires a subscription. Public catalog search works without that key. |

For Supabase, enable email and password authentication and add `http://127.0.0.1:5180` as the site and redirect URL. Use a publishable key. Keep service-role credentials out of this project. Leave both Supabase settings blank for local mode. Once configured, signed-out users see the introduction and sign-in screen.

If you launched the app with the Windows script, open a second PowerShell window in the repository root after changing settings and run the restart command.

```powershell
.\start.ps1 -RestartApi -StayOpen
```

Refresh the dashboard and open **Integrations & engine**. A configured key may still fail a live request. Check the [API health endpoint](http://127.0.0.1:8780/api/health) and logs in `.logs/` if the dashboard cannot connect.

## Browser extension

Start the dashboard, then open `chrome://extensions` or `edge://extensions`. Enable **Developer mode**, select **Load unpacked** and choose the [extension](extension/) directory.

Click the extension on an HTTP or HTTPS page to see basic address warnings. **Copy origin** copies the scheme, hostname and optional port. **Review in CyberShield** opens the local dashboard with that origin prefilled. You choose when to scan. Reload the extension after editing its files.

## Interpreting a report

Local rules add points up to a maximum of 100. Use the score to prioritize review. It does not estimate the probability of phishing.

| Low | Medium | High | Critical |
| --- | --- | --- | --- |
| 0–29 | 30–59 | 60–79 | 80–100 |

A low score cannot establish safety. The fake website check compares hostnames and looks for common impersonation patterns. It cannot inspect a page's contents. Provider reports can be outdated, and generated explanations can contain errors.

### Experimental URL classifier

The [decision tree](backend/url_model.json) uses URL structure and reports its result separately from the rule score. It was trained on 8,844 rows from the UCI Phishing Websites dataset. Of 2,211 held-out rows, 1,132 were inconclusive. The other results included 214 true positives, 636 true negatives, 55 false positives and 174 false negatives. These figures describe a fixed dataset split. Performance on current websites is unknown.

To reproduce the model, download the original UCI dataset archive and run `python backend/train_url.py path/to/phishing+websites.zip`. This replaces the model file.

**Dataset** — Mohammad, R. and McCluskey, L. (2012). [Phishing Websites](https://doi.org/10.24432/C51W2X), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). CyberShield uses a subset of the features and approximates their extraction from submitted URLs.

## Privacy and storage

- Keep the app on loopback. Single-user mode has no login. A public deployment needs access controls, HTTPS, rate limits and a retention policy.
- The backend keeps reports in `backend/scans.db`. Reports include URL origins, findings and optional provider results. Raw message bodies, embedded URL credentials, paths and queries are omitted from saved scan targets.
- Widget preferences and quiz progress stay in browser storage. Exported reports are separate files. Review them before sharing.
- Keep private keys in the root `.env`. Never put them in browser code, screenshots or commits. Use only sample passwords in the strength checker.

## Development

| Directory | Responsibilities |
| --- | --- |
| [frontend](frontend/) | React, Vite, Three.js, D3, Motion and browser-side report export |
| [backend](backend/) | FastAPI, local scoring, SQLite, provider clients and automated tests |
| [extension](extension/) | Manifest V3 browser popup and dashboard handoff |

To start the services manually, run each command in a separate terminal from the repository root after installing dependencies.

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8780
```

```powershell
npm --prefix frontend run dev
```

The running API exposes [interactive endpoint documentation](http://127.0.0.1:8780/docs). To run the backend tests, check the extension script and build the frontend, use the following commands.

```powershell
.\backend\.venv\Scripts\python.exe -m pip install pytest
.\backend\.venv\Scripts\python.exe -m pytest backend -q
node --check extension/popup.js
npm --prefix frontend run build
```
## Deploy on Vercel and Render

Use the stable production URL from the Vercel project rather than a temporary preview URL. The following setup uses the existing private Git repository.

1. In Vercel, set the project's **Root Directory** to `frontend`. The included [vercel.json](frontend/vercel.json) runs `npm run build:pages` and serves `dist`. Leave `VITE_API_ORIGIN` unset for a browser-only demo. No account data or server credentials are needed for the demo.
2. For the full app, create a Render Blueprint from [render.yaml](render.yaml). Enter the exact Vercel production origin as `CYBERSHIELD_WEB_ORIGIN` (for example `https://my-app.vercel.app`, without a path). Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` on Render. Configure the same frontend URL in Supabase Auth, including the trailing slash in the allowed redirect URL.
3. Check that the Render URL followed by `/api/health` and `/api/config` returns JSON. Add optional Gemini, VirusTotal and HIBP credentials on Render only. Use fresh keys for hosting.
4. In Vercel's production environment variables set `VITE_API_ORIGIN` to the Render service origin, for example `https://my-api.onrender.com`. Do not append `/api`. Redeploy the frontend. The browser now requests the API host directly. A 404 at the frontend's own `/api/config` is expected with this split setup.

The free Blueprint is for testing. Its SQLite file can disappear when the service restarts or redeploys. For durable history use a persistent volume and set `CYBERSHIELD_DB` to a writable file on that volume. Keep the service on a single instance and add request limits before opening sign-ups to the public.

## Deploy the web interface on GitHub Pages

Choose **Settings → Pages → Build and deployment → Source → GitHub Actions** in the repository. Push the workflow to the default branch or choose **Actions → Deploy CyberShield to Pages → Run workflow**. The workflow publishes only the compiled `frontend/dist` directory. Branch publishing from the repository root displays this README instead.

With no backend URL configured, Pages displays a browser demo with four local URL checks, a QR decoder, a sample PDF export, a quiz and a simulated globe. The demo does not call the API, save scans or provide account access. Review site visibility before publishing. A private repository can have a public Pages site.

### Connect a hosted backend

1. Use a Python host with HTTPS and a persistent writable volume. Set the service root to `backend`, install with `pip install -r requirements.txt` and start with `python -m uvicorn hosted:app --host 0.0.0.0 --port $PORT`. Use a single instance for SQLite. Set `CYBERSHIELD_DB` to a file on the mounted volume.
2. On the Python host, configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `CYBERSHIELD_WEB_ORIGIN`. For a project site at `https://owner.github.io/project/`, the origin is `https://owner.github.io`. Enter provider secrets only on that host. Apply request limits at the host before enabling public access.
3. Allow the full Pages URL including the repository path and trailing slash in Supabase Auth redirect settings. Confirm the hosted API responds at `/api/health`.
4. In GitHub **Settings → Secrets and variables → Actions → Variables**, add `VITE_API_ORIGIN` with the HTTPS API origin, for example `https://api.example.org`. Omit the trailing `/api`. This is public build configuration. Rerun the Pages workflow to rebuild the site. Never put keys in this variable.

To reproduce the static build locally, run `npm --prefix frontend run build:pages` and serve `frontend/dist` with a static web server. The default `npm --prefix frontend run build` still targets the same-origin API.
