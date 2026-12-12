"""Best-effort mirror of submitted payments to Google Drive and Sheets."""
from pathlib import Path
from urllib.request import urlopen
import logging
import mimetypes
import threading
import time

import gspread
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload
import io

from app.core.config import settings
from app.models.transaction import Transaction
from app.models.user import User
from app.services.google_oauth import load_google_credentials

logger = logging.getLogger(__name__)
_local = threading.local()
_header_checked = False
CLIENT_TTL = 30 * 60


def _clients():
    """Drive service and sheet, built once per worker thread and reused for half an hour.

    Building them (credentials file, discovery, spreadsheet lookup) on every payment cost several
    API calls each time; the Drive client is not thread-safe, hence one per thread. The gspread
    client backs off and retries when Google's per-minute quota is hit during the rush.
    """
    now = time.monotonic()
    cached = getattr(_local, "clients", None)
    if cached and now - cached[2] < CLIENT_TTL:
        return cached[0], cached[1]
    credentials = load_google_credentials()
    drive = build("drive", "v3", credentials=credentials, cache_discovery=False)
    try:
        from gspread.http_client import BackOffHTTPClient
        client = gspread.authorize(credentials, http_client=BackOffHTTPClient)
    except (ImportError, TypeError):
        client = gspread.authorize(credentials)
    sheet = client.open_by_key(settings.GOOGLE_SPREADSHEET_ID).sheet1
    _local.clients = (drive, sheet, now)
    return drive, sheet


HEADERS = ["Transaction ID", "Registration Number", "First Name", "Last Name", "Email", "Phone", "School", "Order ID", "Amount (INR)", "UTR", "Payment Status", "Payment Screenshot (Drive)", "Submitted At (UTC)", "Events", "Team Codes"]


def mirror_payment(transaction: Transaction, user: User, events: list[str] | None = None, team_codes: list[str] | None = None) -> None:
    """Copy the screenshot and upsert its transaction row; caller handles failures."""
    registration_number = (user.university_id or "").strip()
    if not registration_number:
        raise ValueError("User has no university_id for the Drive folder")
    drive, sheets = _clients()

    escaped = registration_number.replace("'", "\\'")
    folders = drive.files().list(q=f"'{settings.GOOGLE_DRIVE_ROOT_ID}' in parents and name = '{escaped}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false", fields="files(id)", pageSize=1, supportsAllDrives=True, includeItemsFromAllDrives=True).execute().get("files", [])
    folder_id = folders[0]["id"] if folders else drive.files().create(body={"name": registration_number, "mimeType": "application/vnd.google-apps.folder", "parents": [settings.GOOGLE_DRIVE_ROOT_ID]}, fields="id", supportsAllDrives=True).execute()["id"]

    with urlopen(transaction.payment_image_url, timeout=30) as response:
        image = response.read(15 * 1024 * 1024 + 1)
        if len(image) > 15 * 1024 * 1024:
            raise ValueError("Payment screenshot exceeds 15 MB")
        mime = response.headers.get_content_type()
    extension = mimetypes.guess_extension(mime) or ".bin"
    filename = f"transaction-{transaction.transaction_id}{extension}"
    matches = drive.files().list(q=f"'{folder_id}' in parents and name = '{filename}' and trashed = false", fields="files(id)", pageSize=1, supportsAllDrives=True, includeItemsFromAllDrives=True).execute().get("files", [])
    media = MediaIoBaseUpload(io.BytesIO(image), mimetype=mime, resumable=False)
    metadata = {"name": filename, "parents": [folder_id]}
    if matches:
        file = drive.files().update(fileId=matches[0]["id"], media_body=media, fields="id,webViewLink", supportsAllDrives=True).execute()
    else:
        file = drive.files().create(body=metadata, media_body=media, fields="id,webViewLink", supportsAllDrives=True).execute()

    row = [transaction.transaction_id, registration_number, user.first_name, user.last_name, user.email, user.phone or "", user.school_name or "", transaction.order_id, str(transaction.amount), transaction.utr or "", transaction.order_status, file.get("webViewLink", ""), transaction.timestamp.isoformat() if transaction.timestamp else "", ", ".join(events or []), ", ".join(team_codes or [])]
    global _header_checked
    if not _header_checked:
        # the header row is checked once per server process, not on every payment
        if sheets.row_values(1)[:len(HEADERS)] != HEADERS:
            sheets.update(range_name="A1:O1", values=[HEADERS], value_input_option="RAW")
        _header_checked = True
    # a new submission (it comes with its events) is appended straight away; an update finds the
    # transaction's row from column A alone (one small read, not the whole sheet)
    existing_row = None
    if events is None:
        ids = sheets.col_values(1)
        existing_row = next((i + 1 for i, value in enumerate(ids) if i and value == str(transaction.transaction_id)), None)
    if existing_row:
        # a later update (e.g. a status change) keeps the events and team codes already recorded
        if not events:
            current = sheets.row_values(existing_row)
            if len(current) > 13:
                row[13:15] = (current + ["", ""])[13:15]
        sheets.update(range_name=f"A{existing_row}:O{existing_row}", values=[row], value_input_option="RAW")
    else:
        sheets.append_row(row, value_input_option="RAW")


def try_mirror_payment(transaction: Transaction, user: User, events: list[str] | None = None, team_codes: list[str] | None = None) -> None:
    try:
        mirror_payment(transaction, user, events, team_codes)
    except Exception:
        logger.exception("Google payment mirror failed for transaction_id=%s", transaction.transaction_id)
