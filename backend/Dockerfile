FROM node:20-alpine AS base

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
COPY prisma/seed.js ./prisma/seed.js

ENV NODE_ENV=production

FROM node:20-alpine AS runtime

WORKDIR /app

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/package*.json ./
COPY --from=base /app/prisma ./prisma
COPY --from=base /app/src ./src

RUN mkdir -p /app/uploads /app/logs && chown -R node:node /app

USER node
EXPOSE 5000

CMD ["npm", "start"]
