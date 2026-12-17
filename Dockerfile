FROM node:26.15.0-alpine AS builder

RUN npm install -g npm@12.2.3

WORKDIR /app

COPY package*.json .npmrc ./
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    npm ci --ignore-scripts

COPY tsconfig.json tsconfig.docker.json ./
COPY src ./src
RUN npx tsc --project tsconfig.docker.json
# Commit for GET /version, resolved from the build context's .git (detached
# HEAD, loose ref or packed ref); no .git writes an empty file ("unknown").
# No ${var...} operators: App Platform's kaniko rejects them in RUN lines.
COPY . /tmp/context/
RUN cd /tmp/context && head="$(cat .git/HEAD 2>/dev/null)"; \
    ref="$(printf '%s\n' "$head" | sed -n 's/^ref: //p')"; \
    if [ -n "$ref" ]; then \
      head="$(cat ".git/$ref" 2>/dev/null || awk -v ref="$ref" '$2 == ref { print $1 }' .git/packed-refs 2>/dev/null)"; \
    fi; \
    printf '%s\n' "$head" > /app/dist/commit.txt

FROM node:26.15.0-alpine

RUN npm install -g npm@12.2.3

WORKDIR /app

COPY package*.json .npmrc ./
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    npm ci --omit=dev --ignore-scripts

COPY --from=builder /app/dist ./dist

USER node

CMD ["node", "dist/index.js"]
