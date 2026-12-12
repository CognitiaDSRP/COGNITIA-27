FROM python:3.12.16-slim-trixie
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
# If GOOGLE_OAUTH_TOKEN_B64 is set (Railway), write it to a file at startup. Production runs without --reload.
CMD ["sh", "-c", "if [ -n \"${GOOGLE_OAUTH_TOKEN_B64:-}\" ]; then token_file=\"${GOOGLE_OAUTH_TOKEN_FILE:-/tmp/google_oauth_token.json}\"; mkdir -p \"$(dirname \"$token_file\")\"; if ! printf '%s' \"$GOOGLE_OAUTH_TOKEN_B64\" | base64 -d > \"$token_file\"; then echo 'Failed to decode GOOGLE_OAUTH_TOKEN_B64' >&2; exit 1; fi; chmod 600 \"$token_file\"; export GOOGLE_OAUTH_TOKEN_FILE=\"$token_file\"; fi; exec uvicorn app.main:app --host 0.0.0.0 --port \"${PORT:-8000}\" --proxy-headers --forwarded-allow-ips '*'"]
