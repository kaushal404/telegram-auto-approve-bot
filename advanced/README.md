# Advanced setup (optional)

Leave MONGODB_URI empty for the normal dashboard-only `worker.js` deployment. The bot then runs normally without saving individual /start users to MongoDB; D1 is still required for chat settings and approval statistics.

To enable MongoDB, use the separately bundled `worker-mongo.js` entry. A raw MongoDB connection string does not work with the dependency-free dashboard-paste entry. Follow the [Cloudflare MongoDB guide](https://developers.cloudflare.com/workers/databases/third-party-integrations/mongodb/). Create a dedicated MongoDB database user with read/write permissions restricted to `telegram_auto_approve`, require TLS, and configure network access according to your provider. Do not grant broad administrator privileges.

For the optional bundled deployment, install Node.js and run the following from the extracted project's `advanced` folder:

```sh
npm install mongodb
npm install --save-dev wrangler
npx wrangler login
```

Create a Wrangler configuration for your own Worker, using its actual Worker name and existing D1 database ID. Example (wrangler.jsonc):

```json
{
  "name": "telegram-auto-approve-bot",
  "main": "worker-mongo.js",
  "compatibility_date": "2026-12-06",
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [
    {"binding": "DB", "database_name": "telegram-auto-approve-db", "database_id": "YOUR_D1_DATABASE_ID"}
  ]
}
```

Deploy with `npx wrangler deploy`. Set BOT_CONFIG in Cloudflare Secrets using the local `../01-OPEN-SETUP.html` generator with your MongoDB URI, then rerun /setup. The setup checks MongoDB connectivity before connecting Telegram. If you have an existing Worker, verify its bindings and secret after deployment. This advanced path needs additional setup; it is not required for the free browser-only tutorial.

With MongoDB enabled, private /start requests upsert the Telegram user ID and first/last start timestamps in the `telegram_auto_approve.users` collection, scoped to the bot ID. It does not collect phone numbers, Telegram login codes, or message history. Repeated /start does not create duplicate records. The welcome reply discloses user storage; /delete_me deletes that user's own record. If storage fails during /start, the bot still replies and reports that optional storage is unavailable. The MongoDB path must be tested with your own cluster; do not rely on it for production until verified.


## Developer tests

From the `advanced` folder, use Node.js 22.13+ and run `npm test`. No dependency installation is needed for the mock tests. These tests use SQLite and a mock Telegram API, not the live service. Live MongoDB/Cloudflare deployment remains unverified.
