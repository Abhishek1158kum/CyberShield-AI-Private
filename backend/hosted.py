"""Hosted API entry point. Local development continues to use main:app."""
import os
from urllib.parse import urlsplit

from fastapi.middleware.cors import CORSMiddleware

from main import app
from integrations import supabase_config

origin = os.environ.get("CYBERSHIELD_WEB_ORIGIN", "").strip().rstrip("/")
url = urlsplit(origin)
if (url.scheme != "https" or not url.hostname or url.username is not None
        or origin != "https://" + url.netloc or "*" in origin):
    raise RuntimeError("Set CYBERSHIELD_WEB_ORIGIN to the exact HTTPS frontend origin without a path.")
if not supabase_config()["configured"]:
    raise RuntimeError("Hosted mode requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin],
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
