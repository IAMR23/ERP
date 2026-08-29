FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY infra/docker/package.web.docker.json package.json
COPY pnpm-lock.yaml* pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN pnpm install \
  --filter . \
  --filter @pos/contracts \
  --filter @pos/ui \
  --filter @pos/web \
  --frozen-lockfile=false \
  --trust-lockfile

FROM deps AS build
COPY . .
COPY infra/docker/package.web.docker.json package.json
RUN cd packages/contracts \
  && ../../node_modules/.bin/tsc -p tsconfig.json \
  && cd ../../apps/web \
  && ../../node_modules/.bin/tsc -p tsconfig.json \
  && ../../node_modules/.bin/vite build

FROM node:24-alpine AS runtime
WORKDIR /app
RUN addgroup -S pos && adduser -S pos -G pos
COPY --from=build /app/apps/web/dist ./dist
COPY infra/docker/static-server.mjs ./static-server.mjs
USER pos
EXPOSE 4173
CMD ["node", "static-server.mjs"]
