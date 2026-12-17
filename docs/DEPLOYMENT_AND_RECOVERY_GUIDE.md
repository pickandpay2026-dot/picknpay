# Deployment and Recovery Guide

**Status:** Runbook template; no production deployment, production-like upgrade, or backup/restore rehearsal has been performed. A clean local schema migration rehearsal passed.  
This guide assumes the API uses Laravel/PostgreSQL and the web app uses Next.js. Fill in hostnames, operators, backup retention, RPO/RTO, and alert destinations before release.

## Release prerequisites

- Complete the gates in [PRODUCTION_READINESS_CHECKLIST.md](PRODUCTION_READINESS_CHECKLIST.md), especially the delivery-fee decision and production database/restore rehearsal.
- Use separate production secrets and services. Do not copy the local testing environment, verification database, test users, or test payment references.
- Confirm the release commit, migration list, rollback plan, backup location, operator, release window, and traffic-control mechanism.
- Back up PostgreSQL and uploaded files, then verify that the backups can be read. Record backup identifiers and restore point.
- Confirm `DB_SEARCH_PATH` points to the intended PostgreSQL schema. The application defaults to `public`; non-default schemas must be set consistently for web, queue, scheduler, migrations, and operational commands.

## API deployment sequence

On the API release host, from the picknpay-api directory:

1. Deploy the reviewed application version and install locked production dependencies:

       composer install --no-dev --optimize-autoloader

2. Configure production environment outside source control. Verify production mode, debug off, unique application key, public API URL, frontend URL, exact CORS origins, PostgreSQL connection, durable session/cache settings, mail, and storage.
3. Verify the web server can reach PostgreSQL and that its database account has only required privileges.
4. Use the host's approved traffic/maintenance control during schema change. Apply migrations only after backup and migration rehearsal:

       php artisan migrate --force
       php artisan config:cache
       php artisan route:cache

5. Restart PHP application processes and any configured queue workers using the host's process manager. Start scheduler/worker services only if the deployed app requires them.
6. Check deployment logs for migration errors, startup failures, and configuration leaks. Do not log secrets or payment credentials.

## Web deployment sequence

On the web release host, from the picknpay-web directory:

1. Set NEXT_PUBLIC_API_URL to the HTTPS API origin before building. The value is included in the browser bundle, so changing it requires a new build.
2. Install the lockfile dependencies and run the verified checks:

       npm ci
       npm run lint
       npm run build
       npm run start

3. Run the Next.js server behind the selected HTTPS proxy/load balancer. Confirm proxy headers, health monitoring, and origin/CORS alignment.
4. Test a customer page, admin sign-in, a nonfinancial checkout path, the manifest, service worker, and offline navigation in the deployed environment. Use synthetic accounts; do not resolve a receipt as paid unless an authorized operator matched a real merchant statement.

The service worker caches only the public offline shell assets. It does not make authenticated or commerce workflows available offline.

## Post-release verification

- Confirm release version and migration state through the host's normal operations channel.
- Review API/web logs and alert status; verify database connections, storage, mail, and configured workers.
- Confirm admin access and customer-facing delivery-fee wording reflects the approved policy.
- Verify merchant destination instructions and manual receipt review with an approved merchant/operator. Do not create artificial successful payment state in production.
- Record operator, time, checks, exceptions, and rollback decision.

## Backup and restore rehearsal

Perform this rehearsal in a non-production environment before launch. Use an isolated restore target and synthetic or approved masked data; never test restore commands against the live database.

1. Name the database and uploads/storage backup locations, retention period, encryption owner, access roles, and restore operator. Set approved `PGSERVICE`/`.pgpass` credentials outside the application repository; do not put passwords in shell history or these instructions.
2. Quiesce writes or use the database/storage provider's coordinated snapshot procedure so the database and uploaded files represent a consistent point in time.
3. Create a PostgreSQL custom-format backup and verify its table of contents:

       pg_dump --format=custom --no-owner --file="$BACKUP_DIR/picknpay-$TIMESTAMP.dump" --dbname="service=$PGSERVICE"
       pg_restore --list "$BACKUP_DIR/picknpay-$TIMESTAMP.dump"

4. Back up uploaded files using the selected storage provider's versioned snapshot or archive procedure. Record the database and file snapshot identifiers together.
5. Create an empty, isolated restore database and restore into it. Do not use `--clean` against a production database:

       createdb --maintenance-db="service=$PGSERVICE" picknpay_restore_rehearsal
       pg_restore --no-owner --dbname="service=$PGSERVICE dbname=picknpay_restore_rehearsal" "$BACKUP_DIR/picknpay-$TIMESTAMP.dump"

6. Restore uploaded files to a separate test location. Point a staging API at the restored database and files, with production outbound payment integrations disabled.
7. Verify migration status, key table counts, foreign-key/integrity checks, user login, product images, order/payment/refund history, health checks, and application logs. Run read-only queries or synthetic workflows; do not mark a real transaction paid or send a real refund.
8. Measure elapsed restore and validation time. Record achieved RPO/RTO, failures, missing files, operator, backup identifiers, and corrective actions. Repeat after material database, storage, or deployment changes.

The local environment used for Phase 17 did not include `pg_dump` or `pg_restore`, so these steps have not yet been exercised. Assign a production-like staging environment and an operator before treating backup/recovery as ready.

## Recovery procedure

1. **Protect records first.** Stop or gate new order/payment actions using the approved traffic-control mechanism. Capture release version, error window, order/payment/refund identifiers, logs, and current database restore point.
2. **Classify the failure.** Separate application/runtime faults from data integrity, migration, provider, and infrastructure faults. Escalate ambiguous payment/refund status to the finance operator; never retry a real payment/refund based only on a browser timeout.
3. **Application-only failure.** Roll back the web/API artifact to the previous known-good release if the current schema remains backward-compatible. Restart processes and repeat smoke checks.
4. **Database/migration failure.** Do not blindly run destructive down-migrations. Follow the rehearsed migration-specific procedure. If restoring PostgreSQL, restore database and uploaded files to a consistent point using the approved recovery operator, then run the matching application version.
5. **Reconcile financial records.** Compare every in-flight receipt, verified payment, pending refund, and external merchant statement/refund reference before reopening order actions. Preserve audit history.
6. **Reopen traffic** only after an authorized operator verifies application health, order state consistency, logs/alerts, and required financial reconciliation.
7. **Document the incident** with impact, recovery point, actions, unresolved orders/refunds, and follow-up work.

## Recovery limits

No production backup, restore, rollback, or RPO/RTO has been verified. The current manual merchant payment flow records statement review; it does not transfer money. The merchant sends refunds outside PicknPay, and an administrator records evidence after checking it. Do not use local acceptance data as production evidence.
