"""Load and refresh the user's local Google OAuth credentials."""
from pathlib import Path
import os
import shutil
import tempfile

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials

from app.core.config import settings

SCOPES = ["https://www.googleapis.com/auth/drive", "https://www.googleapis.com/auth/spreadsheets"]


def _backend_path(value: str) -> Path:
    path = Path(value)
    return path if path.is_absolute() else Path(__file__).resolve().parents[2] / path


def _writable_token_path(token_path: Path) -> Path:
    """Return a token path we can rewrite after a refresh.

    On Cloud Run the token is mounted from Secret Manager, which is read-only.
    In that case copy it once to /tmp and work from the copy, so refreshed
    access tokens can be saved without touching the mounted secret.
    """
    if os.access(token_path.parent, os.W_OK):
        return token_path
    working = Path(tempfile.gettempdir()) / token_path.name
    if not working.is_file():
        shutil.copyfile(token_path, working)
    return working


def load_google_credentials() -> Credentials:
    source_path = _backend_path(settings.GOOGLE_OAUTH_TOKEN_FILE)
    if not source_path.is_file():
        raise FileNotFoundError(f"Google OAuth token not found at {source_path}; run scripts/authorize_google_drive.py")
    token_path = _writable_token_path(source_path)
    credentials = Credentials.from_authorized_user_file(str(token_path), scopes=SCOPES)
    if not credentials.valid:
        if not credentials.expired or not credentials.refresh_token:
            raise RuntimeError("Google OAuth credentials are invalid; rerun scripts/authorize_google_drive.py")
        credentials.refresh(Request())
        temporary = token_path.with_suffix(token_path.suffix + ".tmp")
        temporary.write_text(credentials.to_json(), encoding="utf-8")
        os.replace(temporary, token_path)
    return credentials
