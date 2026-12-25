# Docker commands

This project uses Docker Compose to run the FastAPI backend. Compose has two profiles:

- `local` runs the backend against the Supabase CLI stack on your machine.
- `supabase` runs the backend against a hosted Supabase project.

Both services publish port `8000`, so run only one profile at a time. The Supabase CLI stack is managed separately from Compose.

Run these commands from the repository root, where `compose.yaml` lives.

## Requirements

- Docker Desktop (or Docker Engine with the Compose plugin)
- Supabase CLI for the local profile
- The matching ignored environment file under `backend/`

Compose reads `backend/.env.local` for the local profile and `backend/.env.supabase` for the hosted profile. Keep real credentials in these ignored files; do not commit or paste them into logs or issue reports.

## Local Supabase profile

Create the local environment file from the template, then set the values for the local Supabase stack and backend:

```powershell
Copy-Item backend/.env.local.example backend/.env.local
```

Start Supabase, then build and start the backend container:

```powershell
supabase start
docker compose --profile local up --build -d backend-local
```

The backend is at `http://localhost:8000`. The Supabase CLI also prints its local API and Studio URLs when it starts. The container reaches host services through `host.docker.internal`.

To run in the foreground and watch logs directly:

```powershell
docker compose --profile local up --build backend-local
```

## Hosted Supabase profile

Create `backend/.env.supabase` with the settings required by `backend/app/core/config.py`, using the hosted database URL and credentials:

```powershell
Copy-Item backend/.env.example backend/.env.supabase
```

Fill in the environment file locally, then start the backend:

```powershell
docker compose --profile supabase up --build -d backend-supabase
```

Do not run this profile alongside `backend-local`; both publish host port `8000`.

## Everyday commands

Check running containers:

```powershell
docker compose ps
docker compose --profile local ps
docker compose --profile supabase ps
```

Follow backend logs (replace the service name for the profile in use):

```powershell
docker compose --profile local logs -f backend-local
docker compose --profile supabase logs -f backend-supabase
```

Restart or stop a backend without removing its container:

```powershell
docker compose --profile local restart backend-local
docker compose --profile local stop backend-local
docker compose --profile local start backend-local
```

Run a command inside the running local backend container:

```powershell
docker compose --profile local exec backend-local sh
docker compose --profile local exec backend-local alembic current
docker compose --profile local exec backend-local alembic upgrade head
```

For the hosted profile, substitute `--profile supabase` and `backend-supabase`.

Validate the Compose file without printing resolved environment values:

```powershell
docker compose --profile local config --quiet
```

Rebuild after changing dependencies or the Dockerfile:

```powershell
docker compose --profile local up --build -d backend-local
```

The backend source is bind-mounted into the container and Uvicorn runs with reload enabled, so ordinary Python source edits are picked up automatically.

## Stop the local environment

Stop and remove the local backend container, then stop the Supabase CLI stack:

```powershell
docker compose --profile local down
supabase stop
```

For hosted mode, stop the backend with:

```powershell
docker compose --profile supabase down
```

`docker compose down` does not remove named volumes by default. Avoid `docker compose down --volumes` unless you intend to delete Compose-managed database data. The legacy PostgreSQL service in `compose.yaml` is disabled and is not part of either active profile.

## Build and run the backend image directly

Compose is the recommended local workflow. To build the backend image without starting Compose:

```powershell
docker build -t cognitia-backend:local ./backend
```

The image's default command runs Uvicorn on port `8000`. To run it directly, provide a local environment file that works from inside the container and map the port:

```powershell
docker run --rm --name cognitia-backend `
  --add-host host.docker.internal:host-gateway `
  --env-file backend/.env.local `
  -p 8000:8000 `
  cognitia-backend:local
```

Use a separate container name and the hosted environment file when connecting to hosted Supabase. Do not start this direct container while either Compose backend is using port `8000`.

## Common troubleshooting

**Port 8000 is already in use**

Stop the other backend profile or direct container before starting this one:

```powershell
docker compose --profile local down
docker compose --profile supabase down
docker ps
```

**The backend exits immediately**

Check that the selected environment file exists and has a valid `DATABASE_URL`, then inspect logs:

```powershell
docker compose --profile local logs --tail 100 backend-local
```

**Database connection fails in local mode**

Make sure `supabase start` completed. From the backend container, the local database host is `host.docker.internal` and the Supabase PostgreSQL port is `54322`; `127.0.0.1` inside the container points back to the container itself.

**A dependency change is not showing up**

Rebuild and recreate the service:

```powershell
docker compose --profile local up --build -d --force-recreate backend-local
```

**The API is responding**

```powershell
Invoke-RestMethod http://localhost:8000/
```

API docs are disabled unless `ENABLE_API_DOCS=true` is set in the backend environment.
