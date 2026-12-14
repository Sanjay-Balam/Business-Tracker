# Salesbook API image. Build from the repo root (the API needs the shared package and the root lockfile):
#   docker build -f apps/api/Dockerfile -t sanjay0701/salesbook-api:latest .

# Every workspace's package.json must be present, or bun sees the lockfile as out of date.
FROM oven/bun:1.4.5 AS manifests
WORKDIR /app
COPY package.json bun.lock bunfig.toml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared/package.json packages/shared/

# Build: dev tools included, to generate the Prisma client.
FROM manifests AS build
RUN bun install --frozen-lockfile --filter @bt/api --ignore-scripts
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN cd apps/api && bunx --bun prisma generate

# Runtime: production packages only, no Expo, no Prisma CLI.
FROM oven/bun:1.4.5-slim
WORKDIR /app
COPY --from=manifests /app ./
# Bun ignores --production together with --filter, so remove the devDependencies from the manifests instead.
# Versions still come from bun.lock; the lockfile can't be frozen only because the edited manifests no longer match it.
RUN bun -e 'for (const f of ["package.json", "apps/api/package.json"]) { const p = await Bun.file(f).json(); delete p.devDependencies; await Bun.write(f, JSON.stringify(p)); }' \
 && bun install --filter @bt/api --ignore-scripts \
 && rm -rf /root/.bun/install/cache
ENV NODE_ENV=production
COPY packages/shared/src packages/shared/src
COPY apps/api/src apps/api/src
COPY --from=build /app/apps/api/generated apps/api/generated
WORKDIR /app/apps/api
USER bun
EXPOSE 3000
CMD ["bun", "src/index.ts"]
