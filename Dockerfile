# ---- Stage 1: build the Next.js app (runs natively on your Mac, so it's fast) ----
    FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS web-builder
    WORKDIR /web
    COPY web/package.json web/package-lock.json ./
    RUN npm ci
    COPY web/ ./
    RUN npm run build
    
    # ---- Stage 2: the final image, with Node.js and Python together ----
    FROM node:22-bookworm-slim
    WORKDIR /app
    
    # Python, plus the system libraries OpenCV needs
    RUN apt-get update \
        && apt-get install -y --no-install-recommends python3 python3-venv libgl1 libglib2.0-0 curl \
        && rm -rf /var/lib/apt/lists/*
    
    RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir --upgrade pip
    ENV PATH="/opt/venv/bin:$PATH"
    
    # Python service (CPU-only PyTorch first: much smaller than the default build)
    COPY face-service/requirements.txt /app/face-service/requirements.txt
    RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu \
        && pip install --no-cache-dir -r /app/face-service/requirements.txt
    COPY face-service/ /app/face-service/
    
    # Next.js, as built in stage 1
    COPY --from=web-builder /web/.next/standalone /app/web/
    COPY --from=web-builder /web/.next/static /app/web/.next/static
    COPY --from=web-builder /web/public /app/web/public
    
    COPY start.sh /app/start.sh
    RUN chmod +x /app/start.sh
    
    ENV NODE_ENV=production \
        PORT=3000 \
        FACE_SERVICE_URL=http://127.0.0.1:8000
    
    EXPOSE 3000
    CMD ["/app/start.sh"]