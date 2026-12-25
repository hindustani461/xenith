# Optional shared setup and hosting

**No deployment was performed.** The shipped standalone demo works without this setup. No publishable client value was available in the active files or configuration. This guide is for the project owner when shared testing is authorised. Use fictional test data until a production security and operations review is complete.

## 1. Choose the intended mode

| Entry | Behaviour |
|---|---|
| `index.html` or `/` | Local sample accounts and records. No Supabase calls. |
| `/?shared=1` | Requires the supplied project's public client configuration, Supabase Auth, database schema and deployed function. No sample role switcher. |

The two modes do not import each other's data. In connected mode, sign in with the same verified email on a second device to retrieve server records. A shopping basket still stays on the original device. Frontend hosting by itself cannot share browser storage.

## 2. Set up an isolated Supabase pilot

Use the project at `https://flflubmuzkotgdfjpved.supabase.co` only with the owner's approval. Check project and email limits, data residency and backups first. Use an isolated test environment if other services already rely on that project. The current frontend only accepts the supplied project URL.

1. Review [the migration](../supabase/migrations/0001_fasalmitra.sql) and run it **once** in the project's SQL Editor as owner. It runs in a transaction, creates only `fm_` objects and stops on a name collision. Keep RLS enabled.
2. In Authentication, enable email and password sign-in, confirm the email verification policy and configure a mail sender for verification and password recovery. Set Site URL to your approved frontend origin. Allow the exact redirect URL with `/?shared=1` for every test origin. For localhost use `http://127.0.0.1:8000/?shared=1`. Open the root route with the trailing slash as shown.
3. Install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) using its standalone binary or a supported package manager. From the extracted project directory, the owner can use the commands below when ready to deploy the server function. Authenticate in the CLI's own sign-in flow. The project reference is public.

```sh
supabase login
supabase functions deploy fasal --project-ref flflubmuzkotgdfjpved
```

The included `supabase/config.toml` selects handler-level token verification. Every data request is verified with Supabase Auth's user endpoint before an RPC. A missing, invalid or anonymous session is denied. The Edge runtime provides its own privileged credentials. Keep them on the server. Never copy database passwords, service credentials or personal access tokens into the app, frontend deployment settings, source control, messages or screenshots. There is no need to paste them into this project.

## 3. Configure the public client

Use the static host's build environment to set these **public** values.

| Environment variable | Value source |
|---|---|
| `SUPABASE_URL` | The supplied project URL above. The helper defaults to it. |
| `SUPABASE_PUBLISHABLE_KEY` | The public publishable value in the Supabase dashboard's API Keys section. The helper accepts only the publishable format. |

For localhost testing, supply the same public settings in the local process environment, then run the following.

```sh
python3 prepare_host.py --shared
python3 -m http.server 8000 --bind 127.0.0.1 --directory public-shared
```

Go to [the shared-mode route](http://127.0.0.1:8000/?shared=1). The preparation script copies index.html and writes `config.json` with the public client settings. This JSON is deliberately readable by visitors. It is excluded from source control. RLS and verified server actions protect records. The standalone HTML never contains a key. A configuration error remains visible if settings are missing. To return to the independent local demo, use the root route.

## 4. Initialise roles

- Register through the app first. Confirm the email and sign in. The server creates the validated profile from registration metadata on first authenticated view. New staff registrations wait for approval. Registration cannot select admin.
- The first account loads the nine illustrative crops and four districts' sample prices. Shared mode starts with empty stock and no fictional businesses, warehouses, centres or orders.
- To appoint the first admin, register a **dedicated consumer test account**. Verify its user UUID in Authentication and its profile in `fm_profiles`. With other testers signed out, the SQL owner may run this one-time statement after replacing the placeholder with that verified UUID. Check for one returned row. A subsequent login loads the admin view.

```sql
begin;
select revision from public.fm_revision where singleton for update;
with promoted as (
  update public.fm_profiles
  set data = jsonb_set(data, '{role}', '"admin"'::jsonb)
  where account = 'REPLACE_WITH_VERIFIED_UUID'::uuid
    and data->>'role' = 'consumer'
    and data->>'active' = 'true'
    and not exists (select 1 from public.fm_profiles where data->>'role' = 'admin')
  returning id
)
update public.fm_revision set revision = revision + 1
where singleton and exists (select 1 from promoted)
returning revision;
commit;
```

- Register a centre account. As admin open **Users → Enable**, then **Centres → Assign centre**. Add its location, name, hours and crops. Register distinct farmer, storage, consumer and business test accounts. Review submitted facilities in Storage. Receive and inspect a farmer offer before expecting stock to appear in the shop.

## 5. Host only the frontend when authorised

Netlify static hosting plus Supabase is a straightforward pilot path. A local demonstration needs no host. No current plan allowance or zero-cost claim is assumed. Before signup or publication, check [Netlify pricing](https://www.netlify.com/pricing/), [Supabase pricing](https://supabase.com/pricing), [Vercel pricing](https://vercel.com/pricing) and [Open-Meteo terms](https://open-meteo.com/en/terms). Consider traffic, build credits, Auth users, outbound email, function calls, database size, inactivity rules, backups and usage restrictions.

- **Static local-data demo**. Upload only a directory containing the supplied index.html to an approved HTTPS static site. The helper `python3 prepare_host.py` produces `public-demo/`. Each browser has its own fictional scenario.
- **Shared pilot**. In a Python-capable Netlify build environment use the extracted FasalMitra directory as the base, the public environment settings above, `python3 prepare_host.py --shared` as the command and `public-shared` as the publish directory. Alternatively upload just that prepared directory to an approved static host. Set the Auth redirects for the final origin and send testers the URL ending in `/?shared=1`. Never publish the workspace root, SQL, server files, environment files or admin instructions.
- The current prototype loads CDNs and Open-Meteo over HTTPS. Before handling real user data replace development CDN scripts with vetted, pinned local assets, add a Content Security Policy, and review data handling and retention.

## 6. Verify with two browsers

1. In two distinct browser profiles sign in as a farmer and the assigned centre. Reload each profile to check restored sessions. Try sign-out and the email recovery link. Sign in as the same farmer on a second device and verify the same history.
2. A saved draft must be invisible to its recipient. Send the offer, exchange messages, change the price and accept the latest proposal. Shared views poll every ten seconds while active and idle. Close open forms or reopen a record to refresh. A concurrent update can require refreshing and re-entering a form.
3. Confirm that the farmer cannot grade, record receipt or mark a payment complete. Inspect and accept as the centre. Confirm a new lot appears with the correct grade, location and weight. Test cancellation, an oversize order, competing storage requests and an unrelated account.
4. Check RLS with actual authenticated test sessions. Anonymous table queries must fail. Own profile and participating trades should be readable. A third party should see no private messages or receipts. Direct browser inserts, updates and privileged RPC calls must fail. Disable a test account and verify loss of access. Do not test RLS by reading as the SQL owner.
5. If a shared request fails, check Auth redirect settings, the function deployment and SQL migration. Do not disable RLS to work around a failure. Avoid sharing tokens or personal data in logs.

## How the backend works

The frontend sends an action and input to `fasal`. The server takes the caller's identity from a verified bearer session. The browser cannot supply database state. The server reads the pilot snapshot, applies the same role and transaction checks as the local demo, then requests a guarded atomic commit. A revision lock detects competing writes. The response contains the caller's permitted records and limited directory cards. Phone, village and farm details stay in private profiles.

The migration creates `fm_profiles`, `fm_centres`, `fm_crops`, `fm_rates`, `fm_offers`, `fm_crop_items`, `fm_terms`, `fm_messages`, `fm_inspections`, `fm_lots`, `fm_orders`, `fm_facilities`, `fm_bookings`, `fm_disputes`, `fm_history` and `fm_revision`. Each message is linked to its deal. RLS filters authenticated reads. Browser writes are revoked. The server-only commit rechecks role, party access, inspection authority, registration limits and protected history. Admins can review records and manage approvals. History and inspection rows are preserved through the application.

This small-cohort design reads a complete snapshot inside the trusted function. It has a global revision counter. Before broader rollout, use per-deal transactions, targeted queries, pagination, rate limits, audited administration, monitoring and independent tests against the actual Supabase project. The current local tests do not verify a hosted Supabase installation.
