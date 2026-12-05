FROM node:22-bookworm-slim

# Build tools and native libraries required by node-canvas, sharp and ffmpeg.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg python3 make g++ pkg-config \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV PORT=8000

COPY package*.json .npmrc ./
RUN npm ci

COPY . .

EXPOSE 8000
CMD ["npm", "start"]
