FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY infra/docker/package.docker.json package.json
COPY pnpm-lock.yaml* pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/domain/package.json packages/domain/package.json
RUN pnpm install \
  --filter . \
  --filter @pos/config \
  --filter @pos/domain \
  --filter @pos/database \
  --filter @pos/api \
  --frozen-lockfile=false \
  --trust-lockfile

FROM deps AS build
COPY . .
COPY infra/docker/package.docker.json package.json
RUN cd packages/config \
  && ../../node_modules/.bin/tsc -p tsconfig.json \
  && cd ../domain \
  && ../../node_modules/.bin/tsc -p tsconfig.build.json \
  && cd ../database \
  && PRISMA_GENERATE_SKIP_AUTOINSTALL=1 ../../node_modules/.bin/prisma generate --schema prisma/schema.prisma \
  && ../../node_modules/.bin/tsc -p tsconfig.json \
  && cd ../../apps/api \
  && ../../node_modules/.bin/nest build

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S pos && adduser -S pos -G pos
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
USER pos
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]
