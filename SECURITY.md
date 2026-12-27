# Security Policy

## Supported Versions

Only the latest commit on the `main` branch receives security fixes.

## Reporting a Vulnerability

Please report security vulnerabilities privately via GitHub Security Advisories for `Satyamjha108/campus-os`. Include reproduction steps, affected endpoint/module, and expected impact.

## Implemented Controls

- Defensive HTTP response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`)
- Request correlation via `X-Request-ID` propagation/generation
- Sliding-window per-IP rate limiting (`RATE_LIMIT_MAX`, default 120 req/min) returning HTTP `429` with `Retry-After`
- Safe global exception handler returning `{error, request_id}` without leaking stack traces
- Configured CORS origin list via `settings.cors_origins` and Pydantic v2 validation across routers (`erp`, `rag`, `commerce`, `schemes`)

## Operational Guidance

- Store production database URLs, signing keys, and model endpoints in environment variables or a secret manager (never commit `.env` files).
- Add authentication/RBAC before exposing student ERP, commerce, or scholarship records outside a local demo environment.
