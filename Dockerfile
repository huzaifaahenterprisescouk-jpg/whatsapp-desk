# Debian (glibc) instead of Alpine (musl): Node uses clearly less memory on Debian (Alpine's memory allocator wastes a lot with big JSON / Buffers).
FROM node:22-bookworm-slim
WORKDIR /app
# ffmpeg: turns browser voice recordings into WhatsApp voice notes. git: needed once by npm to fetch the WhatsApp library.
# fontconfig + fonts: to draw the table picture of the daily dispatch report.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg git ca-certificates fontconfig fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*
COPY package.json ./
# These packages are only for "link your phone number" (QR code) and the report picture. If they cannot be installed the rest of the app still runs.
RUN npm install --omit=dev --no-audit --no-fund || echo "WARNING: WhatsApp link packages not installed"
COPY . .
# MALLOC_ARENA_MAX: keeps glibc from reserving a separate memory pool per thread (less wasted RAM).
ENV PORT=3000 DATA_FILE=/app/data/db.json MALLOC_ARENA_MAX=2
EXPOSE 3000
CMD ["node", "server.js"]
