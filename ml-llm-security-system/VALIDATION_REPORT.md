# Validation report — deployment-prepared package

## Completed

- Removed original `.env` and `.env.test`, created a safe template and random JWT secret generator. Original secret values checked against the revised source files without printing them. Rotate the original key separately.
- Removed TLS verification bypasses, restricted CORS, enforced JWT login on scanning/dashboard routes, scoped dashboard queries to the signed-in user, stopped raw prompt retention in security event logs, added auth throttling and safer error messages.
- WARN is held by default (optional original WARN-forward behavior). IP-based bans disabled by default behind shared proxy ingress; account-based backoff remains. Raw chat history remains in the account's database records.
- Added private Docker service networking, same-origin Nginx routing and SPA fallback, optional Caddy HTTPS profile, optional local MongoDB, Atlas configuration, deployment guide, smoke-test scripts, CI syntax/build workflow.
- Trained both original algorithm stages with the bundled full datasets and existing portable fallback preprocessing. Artifacts compressed and saved. No GPU or external API used in training.
- Recomputed research evaluation with `paper_evaluation.py`; results and ROC/PR curves are in `ml-service/evaluation/`. Original paper and older metrics are historical only.

## New measured results

Stage 1: 45,279 deduplicated rows; 36,223 train and 9,056 held-out test. Accuracy 95.88%, precision 97.27%, recall 96.82%, F1 97.04%, false-positive rate 6.29%, ROC AUC 0.9922 (threshold 0.5). Confusion matrix: TN 2562, FP 172, FN 201, TP 6121. Fit time 209.43 s in this environment; not a cloud benchmark.

Stage 2: 19,468 malicious samples; 15,574 train and 3,894 test. Accuracy 94.14%, macro F1 70.66%. Weak supervision for most attack types, 89% of samples labeled Other; this is not an independently manually labeled six-class benchmark. The Stage 2 split may overlap Stage 1 training data. The separate SQL-injection test had only 24 malicious and 14 safe samples; see results.json, including false flags. No broad security guarantee is implied.

At live thresholds (0.4 warn, 0.7 block), the raw Stage 1 score evaluation on the same test split gives:

| True class | ALLOW | WARN | BLOCK |
|---|---:|---:|---:|
| Safe | 2527 | 86 | 121 |
| Malicious | 172 | 106 | 6044 |

This policy evaluation excludes finance-specific deterministic escalation. Since WARN is held in the current default, both WARN and BLOCK withhold prompts from the LLM. False negatives remain.

## Actual checks run

| Check | Result |
|---|---|
| Stage 1 full training | PASS |
| Stage 2 full training | PASS |
| Research evaluation | PASS |
| FastAPI model readiness | HTTP 200; both models loaded |
| Safe prompt classification | ALLOW (0.0022) |
| Synthetic attack classification | BLOCK (0.9958), Prompt Injection, ML model |
| Finance prompt classification | ALLOW (0.0987) |
| Batch, null domain, input limit validation | PASS |
| Email regex redaction | PASS |
| Plain text document extraction / empty rejection | PASS |
| Actual Tesseract image OCR / invalid image rejection | PASS |
| Actual FFmpeg silent video extraction and OCR | PASS, 5 sampled frames |
| Python compileall | PASS |
| Node.js backend syntax | PASS |
| Frontend JS/JSX parse (17 source files) | PASS |
| Compose and workflow YAML parse | PASS |

## Not verified in this environment

Docker Engine and Node project dependencies were unavailable, and external DNS/network access failed. Therefore Docker build, npm installation/audit, actual React build/browser UI, Express integration, Atlas live connection, Groq chat/Whisper, spaCy model download/NER, legacy XLS, and public HTTPS deployment were not tested. The Dockerfile is configured to install the spaCy model with normal TLS. Run the CI workflow and the deployment smoke tests on your actual host. The Python smoke test uses `httpx`; install it separately for local testing (`pip install -r ml-service/requirements-dev.txt`).

The original dataset licence/PII provenance, paper metrics update, ongoing quota/availability and production security review remain the owner's responsibility. No external accounts were created or modified. No old secret was used in a live API request. This is a deployment-prepared academic demo, not a claim of production certification.
