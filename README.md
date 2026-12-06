# Telegram Auto Approval Bot

Free, open-source Telegram join request automation by **Dev Kaushal**. Host your own instance on Cloudflare Workers using Telegram webhooks and Cloudflare D1. No paid subscription, no forced channel join, no external bot hosting service and no npm installation needed for the dashboard setup.

- Automatically approve new join requests for your configured channels and groups.
- Enable/disable each chat independently; new chats start disabled.
- Optional custom private welcome message (sent before approval, subject to Telegram's temporary contact permission).
- Create join-request invite links, view approval statistics and manage multiple chats.
- Only the owner can manage settings. Both bot and owner need the appropriate administrator rights.

[Dev Kaushal — previous YouTube video](https://youtu.be/acbHmJb6RM4) · [GitHub](https://github.com/kaushal404/telegram-auto-approve-bot) · [Website](https://autoforwarder.in/)

The dedicated deployment tutorial link can be added when the video is published. You can also set your own `TUTORIAL_URL` in the Worker.

## Download (no GitHub account needed)

Open the public repository and choose **Code → Download ZIP** (or use [Download ZIP](https://github.com/kaushal404/telegram-auto-approve-bot/archive/refs/heads/main.zip) once the files are published). Extract the ZIP. `worker.js` is the only code file needed for the online editor; open `setup.html` locally to generate the private configuration; `config.example.json` is the three-field template. Do not use Workers & Pages → Upload your static files for this bot: that option is for static assets, not this Worker backend.

## 1. Create a Telegram bot

1. Open the official [@BotFather](https://t.me/BotFather) and send `/newbot`.
2. Enter a name and a unique username ending in `bot`.
3. Copy the new token privately. Never include it in GitHub files, videos, URLs or screenshots. Use `/revoke` in BotFather if it leaks.
4. Open your new bot and press Start. It will begin replying after webhook setup.

## 2. Create a free Cloudflare Worker

1. Sign in to [Cloudflare](https://dash.cloudflare.com/) using your own account. Select the Free plan.
2. Go to Compute → Workers & Pages → Create application → Start with Hello World! Name it `telegram-auto-approve-bot` and deploy.
3. Open your Worker → Edit code. Replace all starter code with the contents of the extracted `worker.js` file. Deploy/save the changes.
4. Copy your production `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev` address. Use the production URL, not a preview URL.

## 3. Create the free D1 database

1. In the Cloudflare sidebar, select Storage & databases → D1 SQL Database. Create a database named `telegram-auto-approve-db`.
2. Return to your Worker. Open Bindings (or Settings → Bindings), choose Add binding → D1 database.
3. Set binding name to **DB** exactly, select the database you just created, and deploy/save.
4. The setup page creates the tables automatically. You do not need to run SQL manually.

## 4. Simple setup — only three fields

1. Double-click the extracted `setup.html` file to open it in Chrome or Edge. It runs locally, makes no network requests and does not persist your credentials.
2. Enter your BotFather token, numeric owner ID (or leave blank until you use /id), and an optional MongoDB URI. For the beginner browser-only tutorial, leave MongoDB blank.
3. Click **Generate private configuration** and **Copy BOT_CONFIG**. You do not need to manually generate either secret or edit any bot code.
4. In Worker → Settings → Variables and Secrets → Add, choose **Secret**, name it **BOT_CONFIG**, paste the copied JSON, and deploy.
5. Copy the private setup password from the local page and use it at the production Worker URL + /setup.

The JSON contains only `BOT_TOKEN`, `OWNER_ID`, and `MONGODB_URI`. Other settings have safe defaults. Two distinct secrets are derived from the token using SHA-256 with separate labels. Existing v1.1 JSON configurations with explicit setup and webhook secrets are still supported; use those original secrets until you intentionally replace the configuration and rerun setup.

If the owner ID is blank, get it using /id and regenerate the JSON with the same token. Never upload your populated JSON, token, setup password or MongoDB URI to GitHub. The local generator displays secrets after you click Generate; pause screen recording before entering or displaying them. Default branding, welcome text and public links remain customizable through optional legacy JSON fields if needed.

### Optional MongoDB user storage (advanced)

Leave MONGODB_URI empty for the normal dashboard-only `worker.js` deployment. The bot then runs normally without saving individual /start users to MongoDB; D1 is still required for chat settings and approval statistics.

To enable MongoDB, use the separately bundled `worker-mongo.js` entry. A raw MongoDB connection string does not work with the dependency-free dashboard-paste entry. Follow the [Cloudflare MongoDB guide](https://developers.cloudflare.com/workers/databases/third-party-integrations/mongodb/). Create a dedicated MongoDB database user with read/write permissions restricted to `telegram_auto_approve`, require TLS, and configure network access according to your provider. Do not grant broad administrator privileges.

For the optional bundled deployment, install Node.js and run the following from the extracted project:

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

Deploy with `npx wrangler deploy`. Set BOT_CONFIG in Cloudflare Secrets using the local generator with your MongoDB URI, then rerun /setup. The setup checks MongoDB connectivity before connecting Telegram. If you have an existing Worker, verify its bindings and secret after deployment. This advanced path needs additional setup; it is not required for the free browser-only tutorial.

With MongoDB enabled, private /start requests upsert the Telegram user ID and first/last start timestamps in the `telegram_auto_approve.users` collection, scoped to the bot ID. It does not collect phone numbers, Telegram login codes, or message history. Repeated /start does not create duplicate records. The welcome reply discloses user storage; /delete_me deletes that user's own record. If storage fails during /start, the bot still replies and reports that optional storage is unavailable. The MongoDB path must be tested with your own cluster; do not rely on it for production until verified.

## 5. Connect the webhook — no command line

1. Visit your production Worker URL followed by `/setup`.
2. Enter only the private setup password generated by setup.html (or your legacy SETUP_SECRET) and click **Connect webhook**. This creates the database tables and registers the webhook.
3. If OWNER_ID is empty, send `/id` to your bot privately. Enter the returned ID into setup.html, regenerate the JSON, replace the BOT_CONFIG secret and deploy. Do not share this configuration.
4. Send `/start`: every user sees Source code, Dev Kaushal on YouTube and How to use; only the owner sees Settings and Statistics.
5. If the token or webhook secret changes, rerun `/setup`. Telegram supports only one active webhook per bot. Stop any other polling/webhook instance first.

## 6. Enable automatic approval

1. As the instance owner, create/open your own Telegram channel or group, and add the bot as an administrator with **Invite Users** permission. The owner must have this permission too (or be the chat creator).
2. Send `/chats` in the bot's private conversation. Newly added chats are normally registered when the owner adds the bot. If not, use `/add @yourchannel` for a public channel, or `/add CHAT_ID` for a chat whose numeric ID you know. If a private chat does not register, remove and re-add the bot after setting OWNER_ID.
3. Copy the chat's actual numeric ID shown by the bot and use it in the commands below. `-1001234567890` is an example only.

```text
/on -1001234567890
/welcome -1001234567890 Hello! Thanks for requesting to join our channel.
/invite -1001234567890
```

4. Test the generated invite link using another Telegram account that is not already a member. The invite link must require admin approval. An ordinary invite link or direct public join may bypass join requests.
5. Confirm that the request is approved, then send `/stats` to the bot. Use `/off CHAT_ID` to pause approval. Ordinary pending requests remain pending while paused; the bot does not retroactively approve earlier requests.

## Commands

| Command | Purpose |
|---|---|
| `/start` | Main menu |
| `/id` | Show your own Telegram ID |
| `/help` | Usage instructions |
| `/chats` or `/settings` | List registered chats and settings commands |
| `/add CHAT_ID` | Register an authorized chat |
| `/on CHAT_ID` | Enable automatic approval |
| `/off CHAT_ID` | Pause approval |
| `/welcome CHAT_ID Your message` | Set welcome text (up to 1000 characters) |
| `/welcome CHAT_ID off` | Disable welcome |
| `/invite CHAT_ID` | Create a join-request invite link |
| `/stats` | Recorded successful approvals |
| `/remove CHAT_ID` | Remove configuration (historical counts retained) |

Management commands are owner-only and must be sent privately to the bot. Lists show up to 30 chats; additional chats can still be managed by ID. The welcome message is best effort and may fail if the user cannot be contacted. A welcome failure does not stop approval. Counts may be incomplete if a network or database failure occurs after Telegram approves a request. Replayed successfully recorded updates are skipped; a failed attempt may repeat a welcome on retry.

## Free hosting and limitations

This project has no subscription fee. Cloudflare Workers Free has request/CPU limits and D1 has separate storage, read/write limits; these may change. Review the current limits before relying on this for high traffic. The Worker responds to Telegram requests without needing your computer to run. It does not provide a guaranteed uptime SLA or unlimited requests. No continuously running polling process, no VPS, no keep-alive pings are needed.

- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [D1 pricing and limits](https://developers.cloudflare.com/d1/platform/pricing/)
- [Telegram Bot API](https://core.telegram.org/bots/api)

## Troubleshooting

- **Bot does not reply:** confirm the production Worker URL, valid BOT_CONFIG JSON, correct token, setup password, DB binding, and successful `/setup`. Re-run setup after changing the webhook secret. Check Worker logs without sharing secrets.
- **Settings missing:** send `/id` and check `OWNER_ID` in BOT_CONFIG, then `/start` again.
- **Approval does not work:** enable the chat with `/on`, ensure both owner and bot have invite permission, and test a join-request invite link.
- **No welcome:** Telegram's temporary private contact is limited (up to five minutes before the request is processed, if another administrator has not contacted the user). Delivery is not guaranteed.
- **Security:** only configure chats you own or administer. The webhook checks Telegram's secret header; setup requires a different private secret. Never share your credentials or collect login codes. Each installation uses its own DB. D1 stores chat IDs/titles, configuration, update IDs and approval timestamps. Optional MongoDB stores only the user records described above; no bot token is stored in either database. Disable or remove the bot when no longer needed. Removing a chat preserves historical counts; to erase all stored configuration/statistics delete your dedicated D1 database (irreversible).

## Local development (optional)

Node.js 22.13+ required for the included mock test. No dependency install required.

```sh
npm test
```

The test uses in-memory SQLite and a mock Telegram API, not your real token or production database. Live Cloudflare/Telegram deployment still needs to be tested on your own instance.

## हिंदी में आसान तरीका

1. BotFather से अपना नया bot बनाएं और token सुरक्षित रखें।
2. ZIP डाउनलोड और extract करें। Cloudflare में Workers & Pages → Hello World से Worker बनाएं।
3. Edit code में `worker.js` का पूरा code paste करें और Deploy करें। Static files upload वाला option न चुनें।
4. D1 database बनाकर Worker में `DB` नाम से binding जोड़ें।
5. setup.html को double-click करके खोलें। Bot token और Owner ID भरें, MongoDB URL खाली छोड़ सकते हैं। Generate करें और Cloudflare में BOT_CONFIG नाम के Secret में JSON paste करें।
6. अपने Worker की URL के अंत में /setup लगाकर खोलें। setup.html से मिला private setup password डालकर webhook connect करें।
7. Telegram bot में `/id` भेजें। अपना ID setup.html में लिखें, JSON regenerate करें और BOT_CONFIG Secret update करके deploy करें। फिर `/start` भेजें। Source code और YouTube buttons सभी users को दिखेंगे।
8. अपने channel/group में bot को admin बनाकर Invite Users permission दें। `/chats` से chat ID लें, `/on CHAT_ID` से approval चालू करें और `/invite CHAT_ID` से join request link बनाएं।
9. दूसरे account से join request भेजकर test करें। `/stats` में count देखें।

अगर project उपयोगी लगा तो Dev Kaushal के YouTube channel को subscribe कर सकते हैं। यह पूरी तरह optional है।

## License

MIT — see [LICENSE](LICENSE). Telegram and Cloudflare are independent third-party services; this project is not officially affiliated with either.
