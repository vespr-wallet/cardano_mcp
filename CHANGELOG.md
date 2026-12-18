# Changelog

## Unreleased

- fastify 5.12.9 (security fixes).
- Requires Node 26.15.1 or newer (`engines.node`); the Docker image and CI use 26.15.1. Also @types/node 26.6.12 and
  lru-cache 11.6.0.
- Added `GET /version` on the hosted HTTP server. It returns `{"commit": "<sha>"}` for the deployed build, or
  `"unknown"` when the build had no git metadata.
- Dev tooling follow-up: TypeScript stays on `^6.0.3` until `ts-jest` supports TypeScript 7; the README records the
  retry condition and verification commands.
- Replaced ESLint with type-aware Oxlint for development and CI. The published server is unchanged.
