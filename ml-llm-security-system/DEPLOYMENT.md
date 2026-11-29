# GuardrailX: zero-cost deployment guide

## What the package does

- Builds the React frontend, Express backend and FastAPI service with Docker Compose; the browser sees one origin, with Nginx forwarding `/api/` to the internal backend. No public ML or MongoDB ports. This is simpler than independently deploying three free services and avoids cross-origin and mixed-content issues.
- Supports a MongoDB Atlas free cluster or an optional private local MongoDB container.
- Uses Groq remotely for chat and audio transcription, not a local large language model or GPU.
- Model training is CPU-only. Existing full-size datasets and both original model algorithms are retained. New artifacts, if present, are pre-trained using the portable preprocessing mode.

## You must do these account steps (no secrets in the ZIP)

1. Rotate the Groq API key found in the original ZIP; delete/revoke the old key at https://console.groq.com/keys. Create a new key. Also rotate any reused JWT secret or database password.
2. Create a free MongoDB Atlas cluster at https://www.mongodb.com/atlas (or use the local override below). Create a database user with a strong password and `readWrite` permissions scoped to `llm_security`. Add the VM public IP to the network access list, not `0.0.0.0/0`. Copy the driver URI, URL-encode special password characters and include `/llm_security` before the query string.
3. For a cloud demo, create an eligible free Oracle Cloud VM at https://www.oracle.com/cloud/free/ (Ubuntu, Arm or x86_64 depending on account/capacity; prefer at least 2 vCPU/6–12 GB RAM). Free compute availability is not guaranteed; confirm the console shows no recurring charge and do not select paid resources. Use SSH key auth. For an entirely local demo, skip the VM.
4. Copy/upload the unzipped private project folder to the VM, e.g. `scp -r ml-llm-security-system ubuntu@YOUR_VM_IP:~/` from your computer. Or use a **private** repository if you have verified dataset rights and secrets. Do not publish the bundled PII dataset without verifying its origin/licence and privacy. The package has the original dataset files for training; review their distribution rights.

## On the VM (Ubuntu)

Install Docker Engine and Compose using the official instructions at https://docs.docker.com/engine/install/ubuntu/. Ensure `docker compose version` works for your account (use `sudo docker compose` if needed, or follow Docker's group instructions). Docker group membership is root-equivalent. Make sure disk space is sufficient for models, datasets and Docker layers; allow at least 10 GB free.

```sh
cd ~/ml-llm-security-system
sh scripts/setup-env.sh
nano backend/.env
```

Set `MONGO_URI` to your Atlas URI and `GROQ_API_KEY` to the new key. The script generates the JWT secret; do not replace it with a fixed example. Keep `LLM_PROVIDER=groq`, `GROQ_MODEL=openai/gpt-oss-120b`, `PREPROCESS_MODE=portable`, and `FORWARD_WARNINGS=false`. Never put secrets into frontend variables or commit `.env`. Keep `ENABLE_IP_BANS=false` unless you have verified trusted per-client IP forwarding; account-based throttling remains active.

Start the stack:

```sh
docker compose --env-file backend/.env up -d --build
docker compose --env-file backend/.env ps
sh scripts/smoke-test.sh http://localhost:8080
```

If using the private local database instead of Atlas:

```sh
docker compose --env-file backend/.env -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

The default listener is `127.0.0.1:8080`, not internet-facing. Test safely over SSH from your computer:

```sh
ssh -L 8080:127.0.0.1:8080 ubuntu@YOUR_VM_IP
```

Open http://localhost:8080. Sign up, test a harmless message, a known synthetic test prompt, the dashboard and a small file. Use dummy data only. Groq and Atlas free quotas apply, and account creation or verification may require your action.

## Public HTTPS: choose one

**Temporary free demonstration:** install Cloudflare's `cloudflared` from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ on the same host. Run `cloudflared tunnel --url http://127.0.0.1:8080`. Share the generated `https://...trycloudflare.com` link. A quick tunnel is temporary, rate-limited and must stay running; no guarantee of a permanent URL. The same procedure works from your laptop while the laptop remains online.

**Persistent VM HTTPS:** if you control a DNS hostname (e.g. an existing domain), point its A/AAAA record at your VM, allow TCP 80 and 443 in the cloud firewall and OS firewall, and expose no other application ports. Add `PUBLIC_HOSTNAME=your.actual.hostname` to `backend/.env`. Run:

```sh
docker compose --env-file backend/.env --profile https up -d --build
```

Caddy obtains HTTPS certificates when DNS/ports/ACME are correctly configured. Domain costs, DNS availability, compute capacity and free tier conditions are outside this package. If you need a stable Cloudflare Tunnel, configure a named tunnel and a hostname in your own Cloudflare account rather than relying on a quick tunnel. Do not expose HTTP-only credentials/login publicly.

**Optional Cloudflare Pages frontend**: only if you prefer separate hosting. Connect a private repository in Pages, root `frontend`, build `npm run build`, output `dist`; set `VITE_BACKEND_URL` to the API host's HTTPS origin. In `backend/.env`, set `CORS_ORIGINS` to your exact Pages origin, then recreate backend. The API host must already have public HTTPS and proxy `/api/` correctly. The default single-origin Docker deployment does not need this additional step.

## Test and troubleshooting

- `docker compose --env-file backend/.env logs --tail=100 ml-service backend frontend`
- `/api/health` must return HTTP 200, with model loaded and MongoDB connected. 503 means not ready.
- `sh scripts/smoke-test.sh https://YOUR_HOSTNAME` checks readiness and anonymous access rejection.
- If artifacts are absent, image build trains Stage 1 and Stage 2; don't interrupt. Incompatible artifacts cause startup readiness failure rather than silently retraining on requests. Remove all three `.pkl` files and rebuild only if you deliberately need to retrain.
- If Groq responds 401/429, verify the key or wait for quota reset. TLS failures should be fixed with CA certificates/system clock, never by disabling verification.
- Large uploads, OCR and audio/video can take longer than a reverse proxy permits. Uploads are limited to 15 MB; videos to 120 seconds and sampled frames (not every frame). External HTTP limits may be lower. If a free tunnel/proxy times out, test smaller files locally.
- If frontend separate hosting returns 404 on `/dashboard`, the bundled `frontend/public/_redirects` is intended to provide SPA routing; use the single-origin Docker method if unsure.
- Do not run `docker compose down -v` if you want to preserve local database or certificates.

## Research and security caveats

- This is a heuristic + ML guardrail; not a guarantee against all attacks. Stage 2 mostly learns weak keyword-generated labels with a large Other class. Its split can overlap Stage 1 training data; results are not an independent end-to-end attack benchmark. Finance rules add deterministic score floors, not an independently trained finance-only model. A real SQL application still requires parameterized queries and authorization.
- Stage 1 metrics use the classifier's 0.5 cutoff; live policy warns at 0.4 and blocks at 0.7. Do not conflate them. Current metrics supersede historical paper metrics; update the paper/notebook separately if needed.
- The current default preprocessing intentionally uses the original fallback (simple stopwords, no lemmatization) so the shipped artifacts can run offline with the same transformations. To switch to NLTK lemmatization, install the required corpora, set `PREPROCESS_MODE=nltk`, retrain both models, and rebuild with that same setting. Do not switch inference only. The Dockerfile default and training script are portable; adjust them explicitly if switching.
- WARN now stops forwarding by default; set `FORWARD_WARNINGS=true` only for an explicitly desired original demo behavior. The dashboard is per-account rather than public/global. The raw prompt security log is suppressed, but saved chat history can contain prompts and extracted text. Do not use real sensitive data. Existing database logs from earlier versions need separate removal/retention handling.
- Regex redaction and spaCy NER are imperfect; OCR, PDF parsing, transcription and sampled frames may miss content. Audio/video and LLM requests use Groq; review its privacy terms. Resource bounds help, but do not make untrusted file processing production-grade. Public registration, localStorage tokens, rate-limit persistence, multi-tab chat sync, quotas, monitoring, data retention and dependency security still require production review.
