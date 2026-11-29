# GuardrailX — ML-based LLM security framework

Two-stage prompt-attack classifier with React/Vite UI, Node.js/Express API, Python/FastAPI ML service, MongoDB and Groq. Text, image, audio, video and document scanning; general/finance modes; response redaction and per-account security analytics.

**Start here:** [DEPLOYMENT.md](DEPLOYMENT.md). For architecture and research context, see `docs/ORIGINAL_README.md` and the IEEE paper in `docs/`. Original documentation and paper contain historical configurations and metrics; they are NOT the current deployment instructions or validated results.

This package is an academic/demo system, not a certified production security boundary. No real API credentials are included. Never submit confidential or regulated data; prompts sent to Groq leave your environment, and account chat history is stored in MongoDB. Security event logs no longer retain raw prompts. Warned prompts are withheld from Groq by default. See deployment guide for settings and limitations.

## Quick local run (Docker, Linux/macOS/WSL)

```sh
sh scripts/setup-env.sh
# Edit backend/.env; add a NEW Groq key.
docker compose --env-file backend/.env -f docker-compose.yml -f docker-compose.local.yml up -d --build
sh scripts/smoke-test.sh http://localhost:8080
```

Open http://localhost:8080, sign up, log in and start chatting. Local MongoDB is only accessible on the Docker network. The default compose file uses MongoDB Atlas instead; set `MONGO_URI` before running it without the local override.

Model artifacts and current metrics, when available, are in `ml-service/app/models/`. If they are missing, Docker builds them automatically (both stages, using bundled datasets). Use `scripts/train-models.sh` for reproducible explicit training in a configured Python 3.13 environment. The new default is `PREPROCESS_MODE=portable` (existing simple stopword/tokenization fallback, without WordNet lemmatization); training and runtime must use the same preprocessing. This avoids silent feature mismatches and NLTK downloads at runtime. The deployed Docker image installs spaCy's NER model separately for response filtering.
