# Telegram Auto Approval Bot

Free and open source by **Dev Kaushal**. Automatically approve Telegram join requests, send welcome messages and manage multiple channels/groups using Cloudflare Workers and D1.

**No coding, no CMD, no GitHub account, no paid server needed for the basic setup (within free limits).**

[⬇ Download ZIP](https://github.com/kaushal404/telegram-auto-approve-bot/archive/refs/heads/main.zip) · [YouTube — previous video](https://youtu.be/acbHmJb6RM4) · [Website](https://autoforwarder.in/)

## START HERE — only two files to use

Extract the downloaded ZIP first.

| File | What to do |
|---|---|
| **01-OPEN-SETUP.html** | Double-click to open in Chrome/Edge. Fill your own details in the form. Do not edit its source. |
| **worker.js** | Open in Notepad, copy all code, paste into Cloudflare Worker → Edit code. Do not modify it. |
| README.md | Read these instructions. Do not upload to Cloudflare. |
| LICENSE | Open-source license. Keep unchanged. |
| advanced/ | Optional MongoDB and developer tools. Ignore for basic setup. |
| .gitignore | Protects private local configuration in Git. Keep unchanged. |

> **Which file to upload?** Only the contents of `worker.js` go into the Cloudflare Worker code editor. Do not upload the ZIP, HTML, README, or the advanced folder. Do not select “Upload your static files.” Your private configuration goes into a Secret, not a code file.

## हिंदी में Step-by-Step Setup

### Step 1 — BotFather
Open [BotFather](https://t.me/BotFather), send `/newbot`, enter a name and a unique username ending in `bot`. Copy the token privately. Recording रोक दें जब token दिखे।

### Step 2 — Cloudflare Worker
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) and sign in on the Free plan.
2. Compute → Workers & Pages → Create application → **Start with Hello World!**
3. Name: `telegram-auto-approve-bot` → Deploy.
4. Open **Edit code**.
5. अपने extracted folder में `worker.js` को Notepad में खोलें। Ctrl+A, Ctrl+C करें।
6. Worker editor में पुराना code Ctrl+A से select करके Ctrl+V करें। Deploy दबाएं।
7. Copy your production `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev` URL (not a preview URL).

### Step 3 — D1 database (required)
1. Storage & databases → D1 SQL Database → Create database.
2. Name: `telegram-auto-approve-db`.
3. Return to your Worker → Bindings (or Settings → Bindings) → Add binding → D1 database.
4. Binding name: **DB** (uppercase). Select the database and save/deploy.

No SQL commands required; setup creates the tables automatically.

### Step 4 — Fill only your details
Double-click **01-OPEN-SETUP.html** in your extracted folder. Enter:
- Bot Token: required, from BotFather.
- Owner ID: your Telegram numeric ID. Leave empty temporarily if unknown.
- MongoDB URL: **leave blank for the basic tutorial**. Optional advanced deployment only.

Click **Generate private configuration** → **Copy BOT_CONFIG**.

In Cloudflare Worker → Settings → Variables and Secrets → Add:
- Type: **Secret**
- Name: **BOT_CONFIG**
- Value: paste the complete generated JSON.
- Save/deploy.

No source-code editing or manual secret generation needed. The local form makes no network requests and does not persist your credentials. Generated values are private; pause recording before entering or displaying them.

### Step 5 — Connect your bot
1. Open the production Worker URL with `/setup` appended.
2. In the local setup form, click **Copy setup password**.
3. Paste that password into the Worker setup page → **Connect webhook**.
4. Open your Telegram bot and send `/id` if you didn't fill Owner ID.
5. If needed, return to the local form, fill Owner ID, regenerate/copy BOT_CONFIG and replace the existing Cloudflare Secret. Save/deploy.
6. Send `/start`. Source code and YouTube buttons appear for everyone; Settings and Statistics are owner-only.

### Step 6 — Auto Approval ON and live test
1. Add the bot to a channel/group you administer. Give it **Invite Users** admin permission. You must also have this permission or own the chat.
2. Send `/chats` in the private bot chat. Copy your actual chat ID. If the chat is missing, use `/add @yourchannel` for a public channel, or `/add CHAT_ID`. For a private chat, remove and re-add the bot after Owner ID is set.
3. Send these commands using your real chat ID (the number below is only an example):
```text
/on -1001234567890
/welcome -1001234567890 Welcome to our channel!
/invite -1001234567890
```
4. Open the generated join-request link with another account that isn't a member. Confirm auto approval, then send `/stats`.

Use `/off CHAT_ID` to pause. Pending requests are not automatically processed retroactively. Welcome delivery is best effort; a failed welcome does not block approval.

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


## Optional MongoDB

Basic setup does **not** need MongoDB. Leave it empty and the bot still approves join requests. D1 stores chat settings and approval statistics. Optional individual /start user storage requires the bundled Worker and extra deployment steps described in [advanced/README.md](advanced/README.md). A MongoDB URL alone will not work in the browser-paste Worker. Do not enter it unless following the advanced guide.

## Security & troubleshooting

Never upload a filled configuration, token, setup password or MongoDB URI to GitHub. Use Cloudflare Secrets. If a token leaks, revoke it in BotFather. If the token or webhook secret changes, rerun /setup. Stop any previous polling/webhook instance for the same bot before setup.

- No reply? Check BOT_CONFIG, DB binding, production URL and successful /setup.
- No settings? Check OWNER_ID, save/deploy, and send /start again.
- No approval? Check /on, admin permission and join-request invite link.
- No welcome? Telegram's temporary private contact is limited; delivery is not guaranteed.
- D1 stores chat IDs/titles, settings, update IDs and approval timestamps. Recorded approval counts may be incomplete if an API success is followed by a network/database failure. /remove retains historical statistics.

## Free hosting
The Worker responds to requests even when your computer is off, within Cloudflare Free plan limits. No guaranteed uptime or unlimited usage. See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).

## English quick guide
Download and extract ZIP → create bot with BotFather → deploy Hello World Worker → paste worker.js → bind D1 as DB → open 01-OPEN-SETUP.html → generate BOT_CONFIG → save as a Secret → open Worker URL /setup and enter setup password → configure Owner ID if needed → add bot as admin → /chats, /on CHAT_ID, /invite CHAT_ID → test.

## License and support
MIT — [LICENSE](LICENSE). Independent project, not affiliated with Telegram or Cloudflare. Subscribe to Dev Kaushal if you find the project useful (optional). Live deployment must be verified on your own instance. The dedicated tutorial link will be updated when published.
