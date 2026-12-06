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

Open the public repository and choose **Code → Download ZIP** (or use [Download ZIP](https://github.com/kaushal404/telegram-auto-approve-bot/archive/refs/heads/main.zip) once the files are published). Extract the ZIP. `worker.js` is the only code file needed for the online editor; `config.example.json` is the separate setup template. Do not use Workers & Pages → Upload your static files for this bot: that option is for static assets, not this Worker backend.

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

## 4. One configuration file — no edits to worker.js

Copy `config.example.json` to a private file named `config.json`. Open it in Notepad and fill in your bot token, owner ID (leave empty if unknown), two different random secrets and optional display settings. Keep JSON quotation marks and commas intact. Generate both secrets independently with your password manager; use 32–256 letters, digits, underscores or hyphens. The public template contains placeholders only.

In your Worker → Settings → Variables and Secrets → Add, select **Secret**, name it **BOT_CONFIG**, and paste the entire contents of your private `config.json`. Save/deploy. Do not add the individual fields separately. The D1 binding must still be named `DB`.

| JSON field | Meaning |
|---|---|
| `BOT_TOKEN` | BotFather token (private) |
| `OWNER_ID` | Your numeric Telegram user ID as a quoted string; empty until known |
| `SETUP_SECRET` | Private random setup password, 32–256 characters |
| `WEBHOOK_SECRET` | A separate random Telegram webhook secret, 32–256 characters |
| `BOT_NAME` | Display name in the bot welcome text (actual Telegram name is set in BotFather) |
| `START_MESSAGE` | Text shown in the start menu |
| `DEFAULT_WELCOME_MESSAGE` | Default for newly registered chats; empty disables welcome |
| `SOURCE_URL` | Public HTTPS source link; shown to every user |
| `TUTORIAL_URL` | Public HTTPS YouTube link; shown to every user |

Do not upload your filled `config.json` to GitHub or display it on screen. `.gitignore` protects it from normal Git adds, not manual browser uploads. Keep the file private. Cloudflare Secrets is the runtime source of truth: after editing the file, replace the entire BOT_CONFIG secret and deploy again. Existing per-chat welcome settings stay intact; change those with `/welcome`.

## 5. Connect the webhook — no command line

1. Visit your production Worker URL followed by `/setup`.
2. Enter only the `SETUP_SECRET` value from your JSON and click **Connect webhook**. This creates the database tables and registers the webhook.
3. If OWNER_ID is empty, send `/id` to your bot privately. Put the returned numeric ID (in quotes) into your private config.json, replace the BOT_CONFIG secret and deploy. Do not share this configuration.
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

- **Bot does not reply:** confirm the production Worker URL, valid BOT_CONFIG JSON, correct token, secrets, DB binding, and successful `/setup`. Re-run setup after changing the webhook secret. Check Worker logs without sharing secrets.
- **Settings missing:** send `/id` and check `OWNER_ID` in BOT_CONFIG, then `/start` again.
- **Approval does not work:** enable the chat with `/on`, ensure both owner and bot have invite permission, and test a join-request invite link.
- **No welcome:** Telegram's temporary private contact is limited (up to five minutes before the request is processed, if another administrator has not contacted the user). Delivery is not guaranteed.
- **Security:** only configure chats you own or administer. The webhook checks Telegram's secret header; setup requires a different private secret. Never share your credentials or collect login codes. Each installation uses its own DB. Stored data consists of chat IDs/titles, configuration, update IDs and approval timestamps; no member list or bot token is stored in D1. Disable or remove the bot when no longer needed. Removing a chat preserves historical counts; to erase all stored configuration/statistics delete your dedicated D1 database (irreversible).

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
5. `config.example.json` की निजी copy `config.json` बनाकर सभी values भरें। Settings → Variables and Secrets में एक Secret `BOT_CONFIG` बनाकर पूरा JSON paste करें। दोनों random secrets अलग रखें।
6. अपने Worker की URL के अंत में `/setup` लगाकर खोलें। Setup secret डालकर webhook connect करें।
7. Telegram bot में `/id` भेजें। अपना ID config.json में `OWNER_ID` में लिखें और पूरा BOT_CONFIG Secret update करके deploy करें। फिर `/start` भेजें। Source code और YouTube buttons सभी users को दिखेंगे।
8. अपने channel/group में bot को admin बनाकर Invite Users permission दें। `/chats` से chat ID लें, `/on CHAT_ID` से approval चालू करें और `/invite CHAT_ID` से join request link बनाएं।
9. दूसरे account से join request भेजकर test करें। `/stats` में count देखें।

अगर project उपयोगी लगा तो Dev Kaushal के YouTube channel को subscribe कर सकते हैं। यह पूरी तरह optional है।

## License

MIT — see [LICENSE](LICENSE). Telegram and Cloudflare are independent third-party services; this project is not officially affiliated with either.
