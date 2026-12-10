from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from app.core.config import settings
from app.api.routes import (
    auth,
    user,
    event,
    registration,
    team,
    team_info,
    facility,
    facility_availed,
    transaction,
    attendance,
    admin,
    me,
)
app = FastAPI(
    title = "Catalyst API",
    description= "Backend API for Catalyst Techfest",
    version="1.0.0",
    # the public API docs and schema are only served when ENABLE_API_DOCS is set
    docs_url="/docs" if settings.ENABLE_API_DOCS else None,
    redoc_url="/redoc" if settings.ENABLE_API_DOCS else None,
    openapi_url="/openapi.json" if settings.ENABLE_API_DOCS else None,
)

_SECURITY_HEADERS = {
    "Strict-Transport-Security": "max-age=63072000",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
}
# JSON responses never need to load anything; HTML pages (the /dashboard) keep their own needs
_API_CSP = "default-src 'none'; frame-ancestors 'none'"


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    for name, value in _SECURITY_HEADERS.items():
        response.headers.setdefault(name, value)
    if "text/html" not in response.headers.get("content-type", ""):
        response.headers.setdefault("Content-Security-Policy", _API_CSP)
    return response

origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]
if origins:
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True,
                       allow_methods=["*"], allow_headers=["*"])

app.include_router(user.router)
app.include_router(auth.router)
app.include_router(event.router)
app.include_router(registration.router)
app.include_router(team.router)
app.include_router(team_info.router)
app.include_router(facility.router)
app.include_router(facility_availed.router)
app.include_router(transaction.router)
app.include_router(attendance.router)
app.include_router(admin.router)
app.include_router(me.router)

@app.get("/dashboard", include_in_schema=False)
def admin_dashboard_page():
    if local_frontend.is_dir():
        return RedirectResponse("/local-dashboard/", status_code=307)
    return FileResponse(Path(__file__).resolve().parent.parent / "static" / "admin.html")

# Local-only frontend files are Git-ignored and mounted into the dev container at /frontend.
local_frontend = Path(__file__).resolve().parents[2] / "mockup"
if not local_frontend.is_dir():
    local_frontend = Path("/frontend")
if local_frontend.is_dir():
    app.mount("/local-dashboard", StaticFiles(directory=local_frontend, html=True), name="local-dashboard")

@app.get("/")
def root():
    return {"message": "Catalyst API is running"}
