FROM python:3.12.16-slim-trixie

WORKDIR /app

# python env settings setup

ENV PYTHONDONTWRITEBYTECODE=1
# restrict python from creating .pyc files aka __pycache__
ENV PYTHONUNBUFFERED=1 
# makes logs appear immediately

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

# now copying the source code 
COPY . .

# Railway routes traffic to the port provided in the PORT environment variable.
EXPOSE 8000

# Railway injects secrets as environment variables. When the OAuth token is
# configured as base64, materialize it at startup so the app can read and
# refresh it. /tmp is writable for the life of the container; Railway recreates
# the file from the variable on each deployment.
CMD ["sh", "-c", "if [ -n \"${GOOGLE_OAUTH_TOKEN_B64:-}\" ]; then token_file=\"${GOOGLE_OAUTH_TOKEN_FILE:-/tmp/google_oauth_token.json}\"; mkdir -p \"$(dirname \"$token_file\")\"; if ! printf '%s' \"$GOOGLE_OAUTH_TOKEN_B64\" | base64 -d > \"$token_file\"; then echo 'Failed to decode GOOGLE_OAUTH_TOKEN_B64' >&2; exit 1; fi; chmod 600 \"$token_file\"; export GOOGLE_OAUTH_TOKEN_FILE=\"$token_file\"; fi; exec uvicorn app.main:app --host 0.0.0.0 --port \"${PORT:-8000}\" "]
