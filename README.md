# FasalMitra
A mobile-first produce cooperative prototype for growers, collection centres, households, business buyers, storage partners and administrators.

## Run the panel demo

1. Open **index.html** in a recent browser with JavaScript and site storage enabled. The downloaded file contains the whole demo. If a phone's file viewer shows a preview, use a browser or serve the file as described below.
2. On the market home page, choose Sell my harvest to open Asha Devi's farmer dashboard. Select the FasalMitra logo to return to the market. Choose **Shop produce** to open the consumer market. [Ask Mitra](docs/Mitra.md) gives different guidance to farmers and shoppers. Use the button with the sparkle in the header. Use the **account menu at the top right** to register with fictional details or switch roles. Inside a deal, **Continue as…** opens the same record for the other participant.
3. Follow [the panel walkthrough](docs/Panel-guide.md). Use **Reset Demo Data** in the footer to clear this browser's local FasalMitra demo and restore initial stock. Close other demo tabs before a reset.

For predictable browser storage, use a stable localhost address. In the extracted FasalMitra directory run the following with Python 3.

```sh
python3 prepare_host.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory public-demo
```

Open [localhost port 8000](http://127.0.0.1:8000/) on the same machine. Stop with Ctrl+C. Windows installations may use `py -3` in place of `python3`. The first command simply copies index.html to an isolated folder for serving. No package install, build step, API key or running database is required to open the supplied demo.

Demo records live in this browser profile, under this address. A different browser, port, file path or device can have a separate store. Private browsing, clearing storage and some file viewers can remove or prevent persistence. Use fictional details and a disposable password. A local verifier and profile switcher demonstrate the workflow. Anyone controlling this browser can read or alter its data. Sign out from the account menu. The local reset-password form checks only the sample email and phone. The sample identities use the account picker without passwords.

## Farmer and consumer dashboards

- Farmers can check grade A and B buying rates, start an offer for a crop, find buyers and see active offers, drafts and payment due.
- Households can search the market, save favourites, adjust basket quantities and find the next pickup.
- **Ask Mitra** includes immediate help in 14 languages plus Hinglish. Select **Device AI** for optional multilingual generation on a compatible device. Allow roughly 550–610 MB for the first download. An optional Vercel endpoint supports hosted replies. See [languages, privacy and setup](docs/Mitra.md).

## What is real vs demo

| Service | Delivered behaviour | Needed for operational use |
|---|---|---|
| Authentication | Local demo registration, sign-in, session restoration, sign-out and password reset. Optional Supabase Auth code is included and unconfigured. | Configure the project, public client settings, verified email redirects, mail delivery and account approvals. |
| Database | Browser localStorage is the default. The SQL migration, RLS and Edge Function are supplied. No shared database was modified. | Install and test the Supabase backend. Configure backups and retention. |
| Hosting | Local files only. No account, hosting subscription or deployment was created. | Use an approved HTTPS static host. A hosted local demo still gives each browser separate records. |
| Weather | Open-Meteo forecast requests use the selected district coordinates. A failed request shows Cached snapshot. Offline displays Offline. The latest saved forecast within 24 hours or an explicit built-in sample remains visible. | Check source, timestamp, licensing and availability for the intended usage. No quality or payout depends on weather. |
| Centres, maps and buyers | Fictional centre locations, contact cards, distances, hours and availability in demo mode. The shared directory depends on registered users. Distances remain samples. | Verify partners and use consent-based location and routing data. |
| Rates and orders | District and grade prices, stock deductions, estimates, receipts and order states work. Prices, discounts and fees are illustrative. | Approved market feeds or staff rates, actual inventory, tax, fulfilment and reconciliation rules. |
| Ask Mitra | Local topic matching and sample rates. Optional on-device Qwen and an opt-in server route for OpenAI. | Validate answers in target languages. Hosted AI requires secure server settings and usage controls. |
| Messaging | Timestamped per-deal messages between accounts on this browser. Shared mode reads permitted records periodically while idle. | Configure shared accounts and backend, privacy controls, moderation and delivery guarantees. |
| Transport and inspection | The responsible party confirms the plan and records movement. Receiver records weight, grade, reasons and handling manually. | Dispatch integration, trained staff, calibrated scales and agreed grading procedures. |
| Storage | Listings, review, overlapping capacity checks and requests work. All bookings and estimates are for demonstration. | Verify facilities, dates, custody, temperature controls and pricing. |
| Payments | An explicit action records a simulated payment. No funds, banking details or payment APIs are involved. | Payment provider, verified settlement callbacks, refunds and reconciliation. |
| Notifications | In-app feedback and visible history only. | Opt-in email, SMS or push service for operational messages. |

## Architecture

```text
Browser
  index.html   HTML + embedded CSS, JavaScript, font and images
     ├── local demo   shared rules → browser localStorage
     ├── shared mode  Supabase Auth → Edge Function → PostgreSQL with RLS
     ├── Mitra → quick answers, optional Qwen in browser or optional Node endpoint → OpenAI
     ├── district weather → Open-Meteo → cached forecast or sample
     └── optional Tailwind and Chart.js CDNs → built-in CSS and numeric table fallback
```

- **Frontend** uses HTML5, vanilla JavaScript and CSS. Tailwind is loaded from a CDN with its resets disabled. Local CSS handles layout when offline. Chart.js draws the secondary ₹100 comparison under **About FasalMitra**. If it fails, the same figures and a message remain. DM Sans and field and crop artwork are embedded from the earlier project. The font licence is in `assets/OFL.txt`. No Figma runtime is required.
- **State and validation** live in `supabase/functions/fasal/domain.js`. The demo embeds those same functions. Each action checks role, ownership, inputs and previous status on a copy. A failed check leaves saved data unchanged.
- **Connected mode** uses Supabase's hosted Deno runtime for the small TypeScript request handler. It reuses the JavaScript rules and verifies the signed-in account before accessing the database. SQL defines storage, permissions and atomic commits. Neither mode needs a Node.js server.
- **Shared setup and hosting** are described in [Supabase and hosting](docs/Supabase.md). With no client configuration the default demo still opens. Explicit shared mode reports a configuration error instead of falling back to the demo.

## Important rules and boundaries

- All pickup and delivery times use Indian Standard Time. A proposed time must be after the present and on or after the latest harvest day. In the panel demo, staff can advance scheduled steps immediately.
- Kilograms are the common unit. One quintal is 100 kg and one tonne is 1,000 kg. A proposal stores its own price, quantity, transport, time, expected quality, inspection method and notes. Sending it records the sender's consent. A revision starts a new pair of approvals. Rejection keeps the discussion open. A draft needs complete fields and is hidden from the recipient.
- The receiver grades each crop. The demo limits credited weight to the agreed quantity. Differences and rejections need a reason. Payout is the sum of accepted kg times the agreed rate for each crop. Final grade does not silently reprice an agreement. A rejected crop adds zero. Staff must record payment separately.
- Accepted centre intake creates traceable lots. Purchases reserve stock at checkout. A cancellation before preparation restores stock. A confirmed bulk deal with a supplying centre reserves matching lots. Unaccepted weight returns to the original lots. The shop uses the first available centre in the selected district. Negotiated offers can use other centres.
- Grade B indicative rates use 80% of A. A basket of 25 kg or more gets an illustrative 5% discount. Centre pickup and platform fees are ₹0 in the demo. Storage estimates count both dates. Linking a booking to a deal records a reference, without transferring inventory to a real warehouse.
- The farmer can supply crop notes. Photo uploads are omitted. Hindi covers core navigation and many actions. Some operational forms, guides and status labels remain in English.
- Rates, crop advice, thresholds, distances and business assumptions require validation. The infrastructure figures in About are supplied project figures with sources to verify. No commercial integrations or buyer partnerships are implied.

## Source and checks

| File | Purpose |
|---|---|
| `src/template.html`, `src/style.css`, `src/art.js` | Shell, mobile layout and inline icons |
| `src/common.js`, `auth.js`, `actions.js` | Navigation, account switching, sessions and event routing |
| `src/dashboards.css`, `src/mitra*`, `api/mitra.mjs` | Role-specific styling, multilingual assistant and optional hosted replies |
| `src/home.js`, `guide.js` | Farmer home, district weather, directory and cultivation guidance |
| `src/offers.js`, `shop.js`, `storage.js`, `admin.js` | Transactions and operational views |
| `supabase/functions/fasal/` | Shared domain rules and optional server endpoint |
| `supabase/migrations/` | PostgreSQL tables, roles and write checks |
| `assemble.py` | Optional Python helper to regenerate index.html after editing sources |
| `prepare_host.py` | Optional static upload folder preparation |
| `tests/browser.py` | Offline browser journey checks for three viewport widths |

After editing `src/`, artwork or domain rules, run `python3 assemble.py`. Restarting the browser from a different origin creates a separate demo. To run the optional automated browser tests, install Playwright in a Python virtual environment and run the commands below. The tests use isolated storage and block all external requests. Set `CHROMIUM_PATH` to a compatible installed browser executable if preferred.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
python3 tests/mitra.py
```

The optional hosted endpoint has a separate test. Run `node --test tests/mitra-api.mjs` with a recent Node.js release. It replaces the provider with a test response.

The migration was exercised against a local PostgreSQL-compatible PGlite instance with mock Auth identities. Live Supabase email, redirects, database policies in the selected project and cross-device sync still require the integration checks in the setup guide.

For isolated business-rule checks, use the optional [Deno CLI](https://deno.com/) and run `deno test tests/rules.js` from the extracted folder. This uses the same runtime family as the optional Edge Function. Run `deno check supabase/functions/fasal/index.ts` to type-check the handler. Neither command needs a project account.
