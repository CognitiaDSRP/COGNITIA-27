#!/usr/bin/env bash
# Deploy the Cognitia backend (FastAPI) to Google Cloud Run.
# Run from the Cognitia27 repo root in Git Bash or Google Cloud Shell:
#     bash deploy-cloudrun.sh
# Safe to run again: it creates what is missing and updates the rest.
set -euo pipefail

# ---------- 1. Fill these in ----------
PROJECT_ID="cognitia-27"                     # your Google Cloud project id (must be globally unique)
FRONTEND_ORIGINS="https://cognitia.in,https://www.cognitia.in"   # comma separated, no trailing slash
BUDGET_INR="1000"                            # budget alert amount in INR
BACKEND_DIR="backend"                        # folder with Dockerfile and .env
# --------------------------------------

REGION="asia-northeast3"                     # Seoul, next to Supabase ap-northeast-2
SERVICE="cognitia-api"
REPO="cognitia"
IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO}/${SERVICE}:$(date +%Y%m%d-%H%M%S)"
RUN_SA="cognitia-run@${PROJECT_ID}.iam.gserviceaccount.com"
TOKEN_FILE="${BACKEND_DIR}/secrets/google_oauth_token.json"

# Read one value from backend/.env (handles quotes); empty if missing.
env_value() {
  local line
  line=$(grep -E "^$1=" "${BACKEND_DIR}/.env" | tail -n1 || true)
  line="${line#*=}"; line="${line%$'\r'}"
  line="${line#\"}"; line="${line%\"}"; line="${line#\'}"; line="${line%\'}"
  printf '%s' "$line"
}

# Create the secret if needed, then add the value as a new version.
put_secret() {  # name value
  if ! gcloud secrets describe "$1" >/dev/null 2>&1; then
    gcloud secrets create "$1" --replication-policy=automatic >/dev/null
  fi
  printf '%s' "$2" | gcloud secrets versions add "$1" --data-file=- >/dev/null
  echo "  secret $1 updated"
}

echo "== Project and APIs"
gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  cloudbuild.googleapis.com secretmanager.googleapis.com billingbudgets.googleapis.com

echo "== Artifact Registry"
gcloud artifacts repositories describe "$REPO" --location="$REGION" >/dev/null 2>&1 || \
  gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGION"

echo "== Runtime service account"
gcloud iam service-accounts describe "$RUN_SA" >/dev/null 2>&1 || \
  gcloud iam service-accounts create cognitia-run --display-name="Cognitia Cloud Run"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${RUN_SA}" --role="roles/secretmanager.secretAccessor" --condition=None >/dev/null

echo "== Secrets (read from ${BACKEND_DIR}/.env)"
# DATABASE_URL: switch Supabase pooler from session mode (5432) to transaction mode (6543).
DB_URL=$(env_value DATABASE_URL)
DB_URL="${DB_URL/pooler.supabase.com:5432/pooler.supabase.com:6543}"
put_secret cognitia-database-url       "$DB_URL"
put_secret cognitia-supabase-url       "$(env_value SUPABASE_URL)"
put_secret cognitia-supabase-anon-key  "$(env_value SUPABASE_ANON_KEY)"
put_secret cognitia-google-client-id   "$(env_value GOOGLE_CLIENT_ID)"
put_secret cognitia-jwt-secret         "$(env_value JWT_SECRET)"
put_secret cognitia-service-api-key    "$(env_value SERVICE_API_KEY)"
PAYMENT_FORM_URL_VALUE=$(env_value PAYMENT_FORM_URL)
if [ -n "$PAYMENT_FORM_URL_VALUE" ]; then
  put_secret cognitia-payment-form-url "$PAYMENT_FORM_URL_VALUE"
  PAYMENT_SECRET=",PAYMENT_FORM_URL=cognitia-payment-form-url:latest"
else
  PAYMENT_SECRET=""   # not set in .env, so the app keeps its default (none)
fi
[ -f "$TOKEN_FILE" ] || { echo "Missing $TOKEN_FILE (run scripts/authorize_google_drive.py)"; exit 1; }
gcloud secrets describe cognitia-google-oauth-token >/dev/null 2>&1 || \
  gcloud secrets create cognitia-google-oauth-token --replication-policy=automatic >/dev/null
gcloud secrets versions add cognitia-google-oauth-token --data-file="$TOKEN_FILE" >/dev/null
echo "  secret cognitia-google-oauth-token updated"

echo "== Build image with Cloud Build"
gcloud builds submit "$BACKEND_DIR" --tag "$IMAGE"

echo "== Deploy to Cloud Run"
gcloud run deploy "$SERVICE" \
  --image "$IMAGE" \
  --region "$REGION" \
  --service-account "$RUN_SA" \
  --allow-unauthenticated \
  --port 8000 \
  --cpu 1 --memory 512Mi \
  --concurrency 30 --timeout 60 \
  --min-instances 0 --max-instances 3 \
  --cpu-boost \
  --set-env-vars "^@^CORS_ORIGINS=${FRONTEND_ORIGINS}@JWT_ALGORITHM=HS256@ACCESS_TOKEN_EXPIRE_MINUTES=10080@GOOGLE_OAUTH_TOKEN_FILE=/secrets/google/google_oauth_token.json" \
  --set-secrets "DATABASE_URL=cognitia-database-url:latest,SUPABASE_URL=cognitia-supabase-url:latest,SUPABASE_ANON_KEY=cognitia-supabase-anon-key:latest,GOOGLE_CLIENT_ID=cognitia-google-client-id:latest,JWT_SECRET=cognitia-jwt-secret:latest,SERVICE_API_KEY=cognitia-service-api-key:latest${PAYMENT_SECRET},/secrets/google/google_oauth_token.json=cognitia-google-oauth-token:latest"

URL=$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')
echo "== Health check: $URL"
curl -fsS "$URL/" && echo

echo "== Budget alert (${BUDGET_INR} INR, emails billing admins at 50/90/100%)"
BILLING_ACCOUNT=$(gcloud billing projects describe "$PROJECT_ID" --format='value(billingAccountName)' | sed 's#billingAccounts/##')
if [ -n "$BILLING_ACCOUNT" ] && ! gcloud billing budgets list --billing-account="$BILLING_ACCOUNT" \
     --format='value(displayName)' | grep -qx "Cognitia budget"; then
  gcloud billing budgets create --billing-account="$BILLING_ACCOUNT" \
    --display-name="Cognitia budget" --budget-amount="${BUDGET_INR}INR" \
    --filter-projects="projects/${PROJECT_ID}" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
fi

cat <<EOF

Done. Backend URL: $URL
Next:
  1. Frontend: set VITE_API_URL=$URL and redeploy the site.
  2. Google OAuth client: add your frontend domain to Authorised JavaScript origins.
  3. Fest week: gcloud run services update $SERVICE --region $REGION --min-instances 1
     After the fest: gcloud run services update $SERVICE --region $REGION --min-instances 0
EOF
