# syntax=docker/dockerfile:1
FROM node:20-slim AS base
# Keep in step with packageManager in package.json.
RUN npm install -g pnpm@10.24.0 --no-audit --no-fund

# Dependencies only depend on the manifest and lockfile, so source changes never reinstall them.
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod --prefer-offline --store-dir=/pnpm/store --package-import-method=copy

FROM deps AS build
COPY . .
RUN pnpm run build

# The node-server preset bundles its runtime dependencies into .output.
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.output ./.output
EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]
