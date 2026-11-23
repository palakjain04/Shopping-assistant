# Store front + chat API ("shop" on Cloud Run). Built from the repo root because the
# app imports the shared catalog in /data.
#   gcloud run deploy shop --source . ...   (see scripts/deploy_shop.sh)

FROM node:22-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/package.json web/package-lock.json ./web/
RUN cd web && npm ci --no-audit --no-fund
COPY data ./data
COPY web ./web
RUN cd web && npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=8080 \
    HOSTNAME=0.0.0.0
# Standalone output (outputFileTracingRoot = repo root) puts the server at web/server.js
COPY --from=build /app/web/.next/standalone ./
COPY --from=build /app/web/.next/static ./web/.next/static
COPY --from=build /app/web/public ./web/public
USER node
EXPOSE 8080
CMD ["node", "web/server.js"]
