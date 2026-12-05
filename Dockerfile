FROM node:22-bookworm-slim

# Build tools and native libraries required by node-canvas, sharp and ffmpeg.
# yt-dlp (via pip) powers the .play/.song audio downloads.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg python3 python3-pip make g++ pkg-config \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    && pip3 install --break-system-packages yt-dlp \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV PORT=8000

COPY package*.json .npmrc ./
RUN npm ci

COPY . .

EXPOSE 8000
CMD ["npm", "start"]
