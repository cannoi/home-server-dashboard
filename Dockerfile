FROM node:20-bookworm-slim
WORKDIR /app
RUN mkdir -p /app/data && chown -R node:node /app/data || true
COPY package.json package-lock.json* ./
RUN npm install && apt-get clean && rm -rf /var/lib/apt/lists/*
COPY . .
EXPOSE 8080
CMD ["npm", "start"]