FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json server.mjs ./
COPY public ./public
ENV NODE_ENV=production
USER node
CMD ["node","server.mjs"]
