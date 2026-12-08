FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/app/.cache/huggingface \
    PORT=7860

WORKDIR /app

# Install CPU-only PyTorch first to keep the image lean and avoid CUDA downloads
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch

COPY requirements.docker.txt .
RUN pip install --no-cache-dir -r requirements.docker.txt

# Pre-download embedding model during build so container startup is fast
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

# Hugging Face Spaces runs containers as non-root uid 1000
RUN useradd -m -u 1000 user && mkdir -p /app/uploads /app/.cache/huggingface

COPY --chown=user:user app ./app
RUN chown -R user:user /app/uploads /app/.cache

USER user

EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
