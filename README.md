# SDO ConnectCalapan

Run `npx bun install --frozen-lockfile` and `npm run dev`. Use the local URL printed by Vite. Run `npm test`, `node node_modules/typescript/bin/tsc --noEmit` and `npm run build` before release.

## Accounts and permissions

Browse the directory while signed out. Select **Create an account**, confirm your email and sign in. Sessions are in memory, so reloading requires signing in again. The first booking or submission creates the saved profile. Ownership follows the authenticated user ID. Phone numbers and names cannot claim someone else's records.

| Account | Access |
| --- | --- |
| Public | Book a visit, present the QR pass at reception, track personal bookings and documents, submit files, answer a survey with a completed pass and propose partnerships |
| Front Desk | Manage appointments, walk-ins and visits across offices |
| Records Officer | Receive and route documents, access attached files and record release |
| Office Staff | Handle visits and documents in the assigned office |
| Admin | Manage staff access, reports, offices, services, holidays and partnerships. Use Workspaces for staff workflows |

Staff must register and confirm their email first. Under **Admin → Staff access**, enter the verified email, choose a role and, for Office Staff, select the office. Save permissions. Selecting Remove access restores personal services. Changes apply to the next server request. Refresh to load the new view. Use dedicated work accounts.

PDF, PNG and JPEG uploads are limited to 5 MiB. The server checks the file signature, extension and MIME type. Files are stored in the private sdo-files bucket. Authorized downloads use links valid for 60 seconds. A previously issued link remains valid until it expires. Validate your organization's malware scanning and retention procedures before accepting sensitive files.

## Backend

The connected Supabase project is provisioned. Keep email confirmation enabled and configure the Auth site URL for your deployment. Public build settings are VITE_SDO_URL and VITE_SDO_PUBLISHABLE_KEY. Never place service credentials in the client. The original Lovable demo environment variables do not configure the portal.

For a new Supabase project, run db/operators.sql then db/gateway.sql before accepting traffic. The latter revokes the old snapshot RPC. Run db/shared-demo.sql only in the original Lovable Cloud database to retire the 13 legacy demo tables without deleting their data. Verify 13 rows with rowsecurity true and both access columns false. Git sync alone does not run this SQL. The optional db/import-directory.sql copies active offices and services once from the original public directory schema. Otherwise set up Records first. Check service durations (default 15 minutes), contact details and approximate map locations with the offices.

Reserve initial administrator access in the Supabase SQL editor before registration.

```sql
insert into sdo_private.invites(email) values (lower('replace@example.org'));
```

The first verified sign-in consumes the matching invitation. Remove the user's ID from sdo_private.operators to revoke administrator access. Remove unclaimed invitations separately.

Deploy from the repository root with `supabase functions deploy sdo-portal --project-ref YOUR_PROJECT_REF`. The directory accepts anonymous reads. The handler verifies bearer tokens with Supabase Auth before protected actions. The service-only database function checks roles and revisions. The edge function returns only the authorized view and applies named domain actions. Existing public tables are independent. The private workspace uses a versioned JSONB snapshot. Concurrent saves can conflict. Refresh and retry after a conflict. The whole snapshot travels between Postgres and the edge function, so monitor size and latency as usage grows. In-app notifications are enabled. SMS and mock exports are disabled.

