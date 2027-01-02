FROM node:24-alpine AS build
WORKDIR /studio
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /studio
COPY --chown=node:node --from=build /studio/dist ./dist
COPY --chown=node:node agent.mjs blueprint.mjs telemetry.mjs server.mjs ./
ENV HOST=0.0.0.0
USER node
EXPOSE 3000
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000)).then(r=>process.exit(r.ok ? 0 : 1))"
CMD ["node", "server.mjs"]
