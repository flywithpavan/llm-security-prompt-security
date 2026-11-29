#!/bin/sh
set -eu
cd /app/app
exec uvicorn main:app --host 0.0.0.0 --port 8000 --limit-concurrency 8
