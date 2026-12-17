# PicknPay Prototype 1 Deployment Guide

This guide describes the application shape and the checks needed for a controlled deployment. Production deployment has not been performed or verified. Prototype 1 browser acceptance passed locally; see [PHASE_16_ACCEPTANCE_REPORT.md](PHASE_16_ACCEPTANCE_REPORT.md).

## Runtime

- API: Laravel 13, PHP 8.3 or newer (the verified local runtime is PHP 8.5.12), Composer, PostgreSQL.
- Web: Next.js 16.4.6, React 19.3.0, Node.js/npm; build with the checked-in `picknpay-web/package-lock.json`.
- Serve the web app and API over HTTPS. Configure browser origin/CORS, API URL, mail, queue, database backups, logs, and monitoring for the host.

## API setup

1. Install Composer dependencies in `picknpay-api` with `composer install --no-dev --optimize-autoloader`.
2. Create the production `.env` from `.env.example`; set a unique `APP_KEY`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `FRONTEND_URL`, and the production `CORS_ALLOWED_ORIGINS`.
3. Configure PostgreSQL credentials. The checked-in `.env.example` defaults to SQLite, so explicitly set `DB_CONNECTION=pgsql` and the host, port, database, username, and password for the deployment.
4. Configure durable queue/cache/session and mail services appropriate to the host. Do not use development defaults for a public deployment.
5. Run `php artisan migrate --force` during the release window after taking a database backup. Rehearse this migration chain on a disposable clean database and a copy of the existing database first.
6. Run `php artisan config:cache` and `php artisan route:cache` where supported by the deployment process. Start the Laravel application behind the HTTPS web server and configure queue workers/scheduler if enabled.

## Web setup

1. In `picknpay-web`, set `NEXT_PUBLIC_API_URL` to the HTTPS API origin (for example, `https://api.example.test`). The client adds `/api/...` to that origin itself.
2. Install the locked dependencies with `npm ci`.
3. Run `npm run lint` and `npm run build`; the current verified build generated 43 routes.
4. Run `npm run start` with `NODE_ENV=production` behind the HTTPS reverse proxy. Keep the origin consistent with the configured API CORS allowlist.

The manifest and service worker require a secure context for normal installation outside localhost. The worker caches only the offline fallback and its public icon; it does not cache authenticated or commerce responses.

## Payment and refund operations

- Before taking orders, an administrator must verify every merchant payment destination against the merchant account and record the verification reference.
- Administrators compare customer receipt claims to the merchant statement before marking them paid or rejected.
- For a cancellation with paid obligations, the merchant sends each refund directly. An administrator records each refund reference and outcome. The parent order remains cancellation-pending until every required refund is recorded.
- The separate legacy Daraja STK configuration is sandbox-oriented in `.env.example`. Configure real credentials and callback security only after a dedicated live-payment readiness review; this guide does not claim that the new direct merchant flow has a live Daraja integration.

## Release checks

- Take a database backup and verify rollback/recovery before migration.
- Confirm administrator access, merchant destination verification, customer receipt submission, delivery assignment, service-provider confirmation, and external refund recording in a browser against the deployed environment.
- Confirm customer-facing delivery pricing before launch; no delivery fee is currently included.
- Verify TLS, CORS, logging, backups, queue/mail behavior, PWA install prompt, and offline navigation on supported devices.
- Keep provider credentials and application secrets out of source control and logs.

See [DEPLOYMENT_AND_RECOVERY_GUIDE.md](DEPLOYMENT_AND_RECOVERY_GUIDE.md) for the release and recovery sequence, and [PRODUCTION_READINESS_CHECKLIST.md](PRODUCTION_READINESS_CHECKLIST.md) for open launch gates.
