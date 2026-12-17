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

# sops decrypts the file named by DECRYPT_ENV_FILE at startup with SOPS_AGE_KEY (src/utils/encryptedEnv.ts). Both are
# DigitalOcean app vars; without DECRYPT_ENV_FILE nothing is decrypted. A pinned release binary, checked by sha256.
# ponytail: linux amd64 only, which is what App Platform runs.
RUN wget -qO /usr/local/bin/sops https://github.com/getsops/sops/releases/download/v3.13.3/sops-v3.13.3.linux.amd64 \
    && echo "e5bec3346a873ae91d871550f3e698c1aad962aff462a080e40f25fde17fef6b  /usr/local/bin/sops" | sha256sum -c - \
    && chmod 755 /usr/local/bin/sops
COPY env ./env
COPY --from=builder /app/dist ./dist

USER node

CMD ["node", "dist/index.js"]
