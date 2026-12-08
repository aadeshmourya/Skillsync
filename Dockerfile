FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    LIGHTWEIGHT_MATCHER=true \
    PORT=10000

WORKDIR /app

COPY requirements.docker.txt .
RUN pip install --no-cache-dir -r requirements.docker.txt

RUN useradd -m -u 1000 user && mkdir -p /app/uploads

COPY --chown=user:user app ./app
RUN chown -R user:user /app/uploads

USER user

EXPOSE 10000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-10000}"]
