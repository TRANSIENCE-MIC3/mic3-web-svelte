FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# sv lists every package under devDependencies and the server bundle imports some at
# runtime, so node_modules is kept whole (moving runtime deps to `dependencies` would
# allow `npm prune --omit=dev` and a smaller image).
RUN npm test && npm run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
# OKD assigns an arbitrary UID in group 0; nothing at runtime needs write access.
USER 1001:0
EXPOSE 3000
CMD ["node", "build"]
