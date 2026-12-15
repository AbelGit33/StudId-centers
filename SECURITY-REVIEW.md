# Security Review Summary

| # | Severity | Area | Finding | Status |
|---|---|---|---|---|
| 1 | HIGH | Docker PostgreSQL | Port and credential fallback | Port removed; password requires environment value |
| 2 | HIGH | Demo seed | Known password and rerun reset | Production guard and upsert password reset removal |
| 3 | MEDIUM | Manual verify | Public PII enumeration | Requires Verifier/Registrar/Registrar session |
| 4 | MEDIUM | Password reset | Reset URL written to logs | Reset URLs are never logged |
| 5 | MEDIUM | Rate limiting | Forwarded IP spoofing | Trusted proxy allowlist helper added |
| 6 | MEDIUM | Temporary passwords | Weak `Math.random()` passwords | Cryptographically secure random bytes |

Additional checks:
- CSP, HSTS, frame denial and content sniffing headers.
- CORS origin allow-list.
- CSRF checks remain on state-changing endpoints.
- Prisma parameterized queries.
- React text escaping and no personal QR payload.
- Upload MIME/magic validation and private storage.
- Secrets are environment-driven.
- Public verification and API responses use no-store caching.
