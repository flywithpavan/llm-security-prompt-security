FROM python:3.13-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl tesseract-ocr ffmpeg antiword poppler-utils && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl
ENV PREPROCESS_MODE=portable OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 PYTHONUNBUFFERED=1
COPY app/ ./app/
WORKDIR /app/app
RUN if [ ! -s models/ensemble_model.pkl ] || [ ! -s models/vectorizer.pkl ] || [ ! -s models/attack_type_model.pkl ]; then python train_model.py && python train_attack_type_model.py; fi
RUN useradd --system --create-home appuser
USER appuser
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--limit-concurrency", "8"]
