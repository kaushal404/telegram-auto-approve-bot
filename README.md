# Telegram Auto Approval Bot

**Free & Open Source — Dev Kaushal**

Automatically approve Telegram join requests, welcome members and manage multiple channels. Free Cloudflare hosting within usage limits. No terminal, GitHub account or local files needed for the basic setup.

[Copy worker.js](https://github.com/kaushal404/telegram-auto-approve-bot/blob/main/worker.js) · [Download ZIP (optional)](https://github.com/kaushal404/telegram-auto-approve-bot/archive/refs/heads/main.zip) · [YouTube tutorial (Hindi)](https://youtu.be/10kOrnQQ-7w)

## Mobile setup — only ONE code file

1. Open [worker.js](worker.js) and use GitHub's Copy raw file button (or open Raw and Select All → Copy).
2. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) in your phone browser. Enable Desktop site if needed.
3. Compute → Workers & Pages → Create application → Start with Hello World → Deploy.
4. Open Edit code, select all existing code and paste the copied worker.js.
5. At the top, fill only the three lines shown below in **your own private Worker editor**. Never edit or publish the filled file on GitHub.

```js
const CONFIG = {
  BOT_TOKEN: "",     // BotFather token
  OWNER_ID: "",      // Telegram numeric user ID
  MONGODB_URI: ""    // Leave blank for basic setup
};
```

Get your token from [BotFather](https://t.me/BotFather) using /newbot. Choose a bot name and a unique username ending in bot. OWNER_ID can temporarily be empty; /id works after webhook connection. Do not edit anything below the settings section. Deploy.

**Security:** putting a token in private Worker source is convenient but less secure than Cloudflare Secrets: anyone with code access or old deployment access may see it. Recommended production option: leave token and URI blank in code and add individual Secrets named BOT_TOKEN and (only if needed) MONGODB_URI in Worker Settings → Variables and Secrets. OWNER_ID can also be set as a variable or Secret. Existing BOT_CONFIG JSON Secret takes precedence; remove or update it if migrating. Never show credentials in recordings. If exposed, revoke the token in BotFather, update it, and reconnect the webhook.

## Required: add the free D1 database

1. Storage & databases → D1 SQL Database → Create database.
2. Name: telegram-auto-approve-db.
3. Worker → Bindings → Add binding → D1 database.
4. Binding name: **DB**. Select your database, save/deploy.

No SQL commands are needed. The setup page creates tables automatically.

## Connect your bot (no second file)

1. Open your **production** Worker URL with /setup at the end, e.g. https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/setup.
2. Enter your BotFather token on your own Worker page, then click Connect webhook. The form derives a setup password in your browser and submits only that derived value, not the token. Existing users with an explicit SETUP_SECRET can select the existing-password checkbox instead.
3. Open your bot in Telegram and send /id if you don't know your numeric ID. Set OWNER_ID in your Worker configuration and deploy again.
4. Send /start. Source code and YouTube buttons are visible to every user. Settings and Statistics are owner-only.

If the bot token or webhook secret changes, reconnect /setup. Only one webhook can be active per bot; stop any other instance first.

## Enable automatic approval

Add your bot as an administrator to a channel/group you manage. Both you and the bot need Invite Users permission (the creator has full rights).

Send /chats privately to your bot and copy your actual chat ID. If a public chat is missing, use /add @yourchannel; for private chats, re-add the bot after setting OWNER_ID or use /add CHAT_ID.

```text
/on -1001234567890
/welcome -1001234567890 Welcome to our channel!
/invite -1001234567890
```

Replace the example ID with your actual ID. Open the generated join-request invite link with a different non-member account and test. /stats shows recorded approvals, /off CHAT_ID pauses approval. Welcome messages are best effort and may fail without blocking approval. Old pending requests are not automatically processed.

## MongoDB (optional)

Keep MONGODB_URI empty for the one-file browser setup. D1 is still required for bot settings and statistics. MongoDB individual user storage needs the bundled driver and additional deployment steps in [advanced/README.md](advanced/README.md); a raw MongoDB URL cannot work by itself with the dependency-free dashboard editor. This advanced integration is not yet live-tested.

## Commands and troubleshooting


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


- /delete_me removes your own optional MongoDB user record if storage is enabled.
- No reply? Check token, DB binding, production URL and /setup.
- Settings missing? Check OWNER_ID.
- Approval not working? Check /on, Invite Users admin permission and join-request links.
- No welcome? Telegram temporary private contact is limited; delivery is not guaranteed.

## हिंदी में आसान तरीका

1. GitHub पर worker.js खोलकर पूरा code copy करें। ZIP डाउनलोड करना जरूरी नहीं।
2. मोबाइल Chrome में Cloudflare खोलें, जरूरत हो तो Desktop site ON करें। Workers & Pages → Hello World → Deploy → Edit code.
3. पुराना code हटाकर अपना code paste करें। ऊपर सिर्फ BOT_TOKEN और OWNER_ID भरें; MongoDB खाली रखें। Credentials को public GitHub पर कभी न डालें। बेहतर सुरक्षा के लिए token को Cloudflare Secret में रखें।
4. Free D1 database बनाकर DB नाम से binding जोड़ें।
5. Worker की production URL के अंत में /setup लगाएं। अपने bot का token डालकर Connect webhook दबाएं। यह page token से setup password browser में बनाता है।
6. Telegram में /id भेजकर अपना ID लें, अगर पहले नहीं भरा था। OWNER_ID update करके Deploy करें। /start भेजें।
7. Channel में bot को admin बनाएं, Invite Users permission दें। /chats से ID लेकर /on CHAT_ID और /invite CHAT_ID भेजें।
8. दूसरे account से join request भेजकर test करें।

केवल worker.js को Cloudflare editor में paste करना है। README और advanced folder को upload न करें। Static files upload विकल्प न चुनें।

## Free limits and license

Cloudflare responds on demand even when your phone or computer is off, subject to [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 limits](https://developers.cloudflare.com/d1/platform/pricing/). No uptime guarantee. D1 stores chat configuration, update IDs and approval timestamps; approval statistics may be incomplete after failures. /remove retains historical counts.

MIT — [LICENSE](LICENSE). Independent project. Subscribe to Dev Kaushal if useful; not required. Watch the [dedicated Hindi setup tutorial](https://youtu.be/10kOrnQQ-7w).
