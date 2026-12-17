# Changelog

## Unreleased

- Added `GET /version` on the hosted HTTP server. It returns `{"commit": "<sha>"}` for the deployed build, or
  `"unknown"` when the build had no git metadata.
- Dev tooling follow-up: TypeScript stays on `^6.0.3` until `ts-jest` supports TypeScript 7; the README records the
  retry condition and verification commands.
- Replaced ESLint with type-aware Oxlint for development and CI. The published server is unchanged.
