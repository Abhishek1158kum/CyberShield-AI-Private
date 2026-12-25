"""Optional, privacy-conscious provider integrations. Secrets stay server-side."""
import base64
import ipaddress
import json
import os
import re
from urllib.parse import urlsplit
from uuid import UUID

import httpx
from fastapi import HTTPException


def env(name, default=""):
    return os.environ.get(name, default).strip()


def supabase_config():
    url = env("SUPABASE_URL").rstrip("/")
    key = env("SUPABASE_PUBLISHABLE_KEY")
    required = bool(url or key)
    try:
        parsed = urlsplit(url)
        valid_url = parsed.scheme == "https" and bool(parsed.hostname) and not (parsed.path or parsed.query or parsed.fragment or parsed.username or parsed.password)
    except ValueError:
        valid_url = False
    public = key.startswith("sb_publishable_")
    # Accept legacy anon keys, but never return a service-role/secret key to the browser.
    if not public and key.count(".") == 2:
        try:
            part = key.split(".")[1]
            claim = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))
            public = claim.get("role") == "anon"
        except (ValueError, TypeError, UnicodeError, AttributeError):
            public = False
    ready = bool(valid_url and public)
    return {"required": required, "configured": ready, "url": url if ready else None, "publishable_key": key if ready else None}


def public_config():
    return {"gemini": {"configured": bool(env("GEMINI_API_KEY")), "model": env("GEMINI_MODEL", "gemini-helium")},
            "virustotal": {"configured": bool(env("VIRUSTOTAL_API_KEY")), "scope": "origin"},
            "supabase": supabase_config()}


def verify_user(authorization):
    config = supabase_config()
    if not config["required"]:
        return "local"
    if not config["configured"]:
        raise HTTPException(503, "Supabase configuration is incomplete or invalid. Use the project URL and publishable key.")
    if not authorization or not authorization.startswith("Bearer ") or not authorization[7:].strip():
        raise HTTPException(401, "Sign in to access your workspace.")
    try:
        response = httpx.get(config["url"] + "/auth/v1/user", headers={"apikey": config["publishable_key"], "Authorization": authorization}, timeout=8, follow_redirects=False)
        if response.status_code in (400, 401, 403):
            raise HTTPException(401, "Your session is invalid or expired. Sign in again.")
        if response.status_code != 200:
            raise HTTPException(503, "Supabase authentication is temporarily unavailable.")
        return str(UUID(response.json()["id"]))
    except HTTPException:
        raise
    except (httpx.HTTPError, ValueError, KeyError, TypeError, AttributeError):
        raise HTTPException(503, "Unable to verify your session with Supabase.") from None


def vt_origin_lookup(origin):
    """Read an existing report only, never submit a URL for scanning."""
    key = env("VIRUSTOTAL_API_KEY")
    if not key:
        return {"status": "not_configured", "scope": "origin", "message": "VirusTotal API key is not configured."}
    host = (urlsplit(origin).hostname or "").lower().rstrip(".")
    try:
        private = not ipaddress.ip_address(host).is_global
    except ValueError:
        private = host.endswith((".local", ".internal", ".localhost", ".example", ".test", ".invalid", ".home.arpa")) or host in {"localhost", "example.com", "example.org", "example.net"} or host.endswith((".example.com", ".example.org", ".example.net"))
    if private:
        return {"status": "skipped", "scope": "origin", "message": "Private, reserved and synthetic destinations are not sent to VirusTotal."}
    identifier = base64.urlsafe_b64encode(origin.encode()).decode().rstrip("=")
    try:
        resp = httpx.get("https://www.virustotal.com/api/v3/urls/" + identifier, headers={"x-apikey": key, "accept": "application/json"}, timeout=10, follow_redirects=False)
        if resp.status_code == 404:
            return {"status": "not_found", "scope": "origin", "message": "No existing VirusTotal report was found. The URL was not submitted for scanning."}
        if resp.status_code in (401, 403):
            return {"status": "error", "scope": "origin", "message": "VirusTotal rejected the API key or access."}
        if resp.status_code == 429:
            return {"status": "error", "scope": "origin", "message": "VirusTotal quota reached. Try again later."}
        resp.raise_for_status()
        attributes = resp.json()["data"]["attributes"]
        stats = attributes["last_analysis_stats"]
        counts = {name: max(0, int(stats.get(name, 0))) for name in ("malicious", "suspicious", "harmless", "undetected", "timeout")}
        return {"status": "found", "scope": "origin", "counts": counts, "last_analysis_date": attributes.get("last_analysis_date"), "message": "Existing origin-level report; not a reputation verdict for the full URL path."}
    except (httpx.HTTPError, KeyError, ValueError, TypeError, AttributeError):
        return {"status": "error", "scope": "origin", "message": "VirusTotal lookup failed or returned an unexpected response. Local results remain available."}


def gemini_explanation(result):
    key = env("GEMINI_API_KEY")
    model = env("GEMINI_MODEL", "gemini-helium")
    if not key:
        return {"status": "not_configured", "message": "Gemini API key is not configured."}
    if not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", model):
        return {"status": "error", "message": "Gemini model configuration is invalid."}
    # No original target, raw email, URL path, account data, or credentials leave this app.
    safe = {"kind": result["kind"], "local_risk": result["risk"], "local_score": result["score"],
            "signals": [{"title": s["title"], "points": s["points"]} for s in result["signals"]]}
    vt = result.get("virustotal", {})
    if vt.get("status") == "found":
        safe["origin_reputation_counts"] = vt["counts"]
    prompt = ("You are assisting a defensive security analyst. Explain the following sanitized "
              "heuristic signals in 2–4 concise sentences and suggest safe verification steps. "
              "Do not assert maliciousness or safety, claim to have inspected a target, change the score, "
              "or invent evidence. This is unverified triage, not a confirmed verdict. Findings: " + json.dumps(safe))
    return generate(prompt)


def generate(prompt):
    key = env("GEMINI_API_KEY")
    model = env("GEMINI_MODEL", "gemini-helium")
    if not key:
        return {"status":"error","message":"Configure Gemini to use the assistant."}
    try:
        resp = httpx.post("https://generativelanguage.googleapis.com/v1beta/interactions",
             headers={"x-goog-api-key": key, "Api-Revision": "2026-05-20", "Content-Type": "application/json"},
             json={"model": model, "input": prompt, "store": False}, timeout=22, follow_redirects=False)
        if resp.status_code in (401, 403):
            return {"status": "error", "message": "Gemini rejected the API key or access."}
        if resp.status_code == 429:
            return {"status": "error", "message": "Gemini quota reached. Try again later."}
        resp.raise_for_status()
        body = resp.json()
        parts = [content.get("text", "") for step in body.get("steps", []) if step.get("type") == "model_output" for content in step.get("content", []) if content.get("type") == "text"]
        explanation = "\n".join(parts).strip()
        if not explanation:
            return {"status": "error", "message": "Gemini returned no explanation."}
        return {"status": "generated", "model": model, "text": explanation[:4000], "message": "AI-generated explanation of sanitized evidence; verify independently."}
    except (httpx.HTTPError, ValueError, TypeError, AttributeError):
        return {"status": "error", "message": "Gemini explanation unavailable. Local results remain available."}


def file_reputation(digest):
    key = env("VIRUSTOTAL_API_KEY")
    if not key:
        return {"status":"error","message":"VirusTotal is not configured."}
    try:
        response = httpx.get("https://www.virustotal.com/api/v3/files/"+digest,
                             headers={"x-apikey":key},timeout=10,follow_redirects=False)
        if response.status_code == 404:
            return {"status":"not_found","message":"No existing file report. Safety is unknown."}
        if response.status_code == 429:
            return {"status":"error","message":"VirusTotal quota reached. Try later."}
        response.raise_for_status()
        attrs = response.json()["data"]["attributes"]
        stats = attrs["last_analysis_stats"]
        counts = {k:max(0,int(stats.get(k,0))) for k in ("malicious","suspicious","harmless","undetected","timeout")}
        return {"status":"found","scope":"file","counts":counts,"last_analysis_date":attrs.get("last_analysis_date"),
                "message":"Existing file report. Zero detections cannot establish safety."}
    except (httpx.HTTPError,ValueError,TypeError,KeyError,AttributeError):
        return {"status":"error","message":"File report unavailable. Check your connection and VirusTotal key."}
