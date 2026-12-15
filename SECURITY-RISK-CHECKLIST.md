# Pre-Production Risk Checklist

| Area | Status | Remaining action |
|---|---|---|
| Secrets | Mitigated | Replace every example secret and use a secret manager |
| Demo seed | Mitigated | Keep `ALLOW_DEMO_SEED=false` outside isolated demo environments |
| Database | Needs review | Configure PostgreSQL credentials and TLS, or document the supported SQLite deployment |
| Reverse proxy | Needs review | Set `TRUSTED_PROXY_IPS` and `CORS_ALLOWED_ORIGINS` from deployment topology |
| SMTP/SMS | Needs review | Configure and test a real provider; no reset token is logged |
| Photo storage | Needs review | Use private S3-compatible storage and bucket policies for production |
| Verification privacy | Mitigated | Do not add PII to QR URLs; keep public responses minimal |
| Session/CSRF | Mitigated | Use HTTPS, secure cookies and the existing strict CSRF checks |
| Rate limits | Needs review | Replace process-memory limits with a shared Redis/store for multi-instance deployments |
| Audit/logging | Mitigated | Continue to exclude raw passwords, reset tokens and card tokens |
| Backups | Needs review | Encrypt and test database plus private photo/document restore |
| Retention | Needs review | Run a scheduled retention job for expired students, photos and logs |
| Dependency patching | Needs review | Re-run `npm audit` in CI and patch dependencies before release |
| Browser security | Needs review | Validate CSP in the production reverse proxy and add nonce-based CSP if inline scripts remain |
| E2E coverage | In progress | Extend Playwright through register, photo approval, card print, QR scan and revoke |
| Monitoring | Needs review | Add centralized alerting, uptime checks and audit anomaly alerts |
| Disaster recovery | Needs review | Document RTO/RPO and perform a restore exercise |
