// Telegram Auto Approval Bot — Dev Kaushal, MIT License.
// Cloudflare Workers module. No npm dependencies for basic setup.

// ============================================================
// STEP 1: EDIT ONLY THESE THREE LINES IN YOUR PRIVATE WORKER.
// Never commit filled values to GitHub or share screenshots.
// Recommended for production: leave token/URI blank here and
// set BOT_TOKEN and MONGODB_URI as Cloudflare Secrets instead.
// ============================================================
const CONFIG = {
  BOT_TOKEN: "",     // Paste your BotFather token between quotes
  OWNER_ID: "",      // Your numeric Telegram user ID
  MONGODB_URI: ""    // OPTIONAL: advanced bundled deployment only
};
// ================= END OF SETTINGS ==========================
// Do not edit the code below.

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#
#   █▀▄ █▀▀ █ █    █▄▀ ▄▀█ █ █ █▀ █▄█ ▄▀█ █
#   █▄▀ ██▄ ▀▄▀    █ █ █▀█ █▄█ ▄█ █ █ █▀█ █▄▄
#
#               D E V   K A U S H A L
#
#   Developer  : Kaushal Chauhan
#   GitHub     : https://github.com/kaushal404
#   Website    : https://autoforwarder.in/
#
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, title TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0, welcome TEXT NOT NULL DEFAULT 'Welcome! Your join request is being processed.', updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS approvals (update_id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, approved_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS approvals_chat ON approvals(chat_id)`
];
const REPO = 'https://github.com/kaushal404/telegram-auto-approve-bot';
const VIDEO = 'https://youtu.be/B5THWxULHXw';
// Read a single JSON secret. Do not include actual credentials in source files.
async function derive(token,label) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('auto-approval-v1.2:'+label+':'+token));
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
async function config(bindings) {
  let c;
  if(bindings.BOT_CONFIG !== undefined) {
    try { c=JSON.parse(bindings.BOT_CONFIG); } catch { return null; }
  } else {
    c={...CONFIG};
    for(const key of ['BOT_TOKEN','OWNER_ID','MONGODB_URI']){
      if(bindings[key] !== undefined)c[key]=bindings[key];
    }
  }
  if(!c||typeof c!=='object'||Array.isArray(c))return null;
  if(typeof c.BOT_TOKEN!=='string'||!/^\d+:[A-Za-z0-9_-]{20,}$/.test(c.BOT_TOKEN))return null;
  if(c.SETUP_SECRET===undefined)c.SETUP_SECRET=await derive(c.BOT_TOKEN,'setup');
  if(c.WEBHOOK_SECRET===undefined)c.WEBHOOK_SECRET=await derive(c.BOT_TOKEN,'webhook');
  if(c.MONGODB_URI!==undefined&&(typeof c.MONGODB_URI!=='string'||(c.MONGODB_URI!==''&&!/^mongodb(?:\+srv)?:\/\//.test(c.MONGODB_URI))))return null;
  if(typeof c.SETUP_SECRET!=='string'||c.SETUP_SECRET.length<32||c.SETUP_SECRET.length>256||c.SETUP_SECRET.startsWith('REPLACE_'))return null;
  if(typeof c.WEBHOOK_SECRET!=='string'||!/^[A-Za-z0-9_-]{32,256}$/.test(c.WEBHOOK_SECRET)||c.WEBHOOK_SECRET.startsWith('REPLACE_')||c.SETUP_SECRET===c.WEBHOOK_SECRET)return null;
  if(typeof c.OWNER_ID!=='string'||(c.OWNER_ID!==''&&(!/^[1-9]\d{0,14}$/.test(c.OWNER_ID)||!Number.isSafeInteger(Number(c.OWNER_ID)))))return null;
  const str=(v,max,def)=>typeof v==='string'&&v.length<=max?v:def;
  const url=(v,def)=>{try {const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:def;}catch{return def;}};
  return {DB:bindings.DB,MONGODB_URI:c.MONGODB_URI||'',USER_STORE:bindings.USER_STORE,BOT_TOKEN:c.BOT_TOKEN,OWNER_ID:c.OWNER_ID,SETUP_SECRET:c.SETUP_SECRET,WEBHOOK_SECRET:c.WEBHOOK_SECRET,
    BOT_NAME:str(c.BOT_NAME,80,'Auto Approval Bot')||'Auto Approval Bot',
    START_MESSAGE:str(c.START_MESSAGE,2000,'Automatically approve join requests and welcome new members.'),
    DEFAULT_WELCOME_MESSAGE:str(c.DEFAULT_WELCOME_MESSAGE,1000,'Welcome! Your join request is being processed.'),
    SOURCE_URL:url(c.SOURCE_URL,REPO),TUTORIAL_URL:url(c.TUTORIAL_URL,VIDEO)};
}

const txt = (s, status=200) => new Response(s,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
async function tg(env, method, data={}) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  let j; try {j=await r.json()} catch {throw Error('Telegram response unavailable')}
  if(!r.ok || !j.ok) {const e=Error('Telegram API request failed'); e.code=j.error_code||r.status; throw e;}
  return j.result;
}
const send=(env,id,text,extra={})=>tg(env,'sendMessage',{chat_id:id,text,link_preview_options:{is_disabled:true},...extra});
const owner=(env,id)=>Boolean(env.OWNER_ID)&&String(id)===String(env.OWNER_ID).trim();
const admin=(m)=>m.status==='creator'||(m.status==='administrator'&&m.can_invite_users===true);
const chatRef=(s)=>/^(-?\d+|@[A-Za-z0-9_]{5,})$/.test(s||'');
async function checkAdmin(env,chat,user){
  const me=await tg(env,'getMe');
  const [a,b]=await Promise.all([tg(env,'getChatMember',{chat_id:chat,user_id:user}),tg(env,'getChatMember',{chat_id:chat,user_id:me.id})]);
  if(!admin(a)||!admin(b)) throw Error('Missing administrator rights');
  return me;
}
async function register(env,chat){
  await env.DB.prepare('INSERT INTO chats(id,title,welcome,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title, updated_at=excluded.updated_at').bind(String(chat.id),chat.title||String(chat.id),env.DEFAULT_WELCOME_MESSAGE,Date.now()).run();
}
const getChat=(env,id)=>env.DB.prepare('SELECT * FROM chats WHERE id=?').bind(String(id)).first();
function menu(env,me,isOwner){
  const rows=[[{text:'Add to channel',url:`https://t.me/${me.username}?startchannel&admin=invite_users`},{text:'Add to group',url:`https://t.me/${me.username}?startgroup&admin=invite_users`}]];
  if(isOwner)rows.push([{text:'Settings',callback_data:'settings'},{text:'Statistics',callback_data:'stats'}]);
  rows.push([{text:'How to use',callback_data:'help'}],[{text:'Source code',url:env.SOURCE_URL||REPO},{text:'Dev Kaushal on YouTube',url:env.TUTORIAL_URL||VIDEO}]);
  return {inline_keyboard:rows};
}
const help=`How to use\n1. Add this bot as administrator with Invite Users permission.\n2. Owner: /chats to find the chat ID, or /add @channelname to register a public chat.\n3. /on CHAT_ID enables approval.\n4. Create a join-request invite link with /invite CHAT_ID.\n5. /welcome CHAT_ID Your message sets a private welcome message before approval.\n6. /welcome CHAT_ID off disables the welcome.\n7. /off CHAT_ID pauses approval; /stats shows successful approvals.\n\nFree & open source. No compulsory subscription.\nOnly the instance owner can change settings. Use your own channels/groups.`;
async function settings(env,id){
  const {results=[]}=await env.DB.prepare('SELECT id,title,enabled FROM chats ORDER BY title LIMIT 30').all();
  const lines=results.map(c=>`${c.enabled?'ON':'OFF'} | ${c.title} | ${c.id}`);
  await send(env,id,`Your chats (up to 30)\n${lines.join('\n')||'No chats registered.'}\n\n/on CHAT_ID\n/off CHAT_ID\n/welcome CHAT_ID message\n/invite CHAT_ID\n/remove CHAT_ID`);
}
async function stats(env,id){
  const {results=[]}=await env.DB.prepare('SELECT c.title, COUNT(a.update_id) AS total FROM chats c LEFT JOIN approvals a ON a.chat_id=c.id GROUP BY c.id ORDER BY c.title LIMIT 30').all();
  const total=await env.DB.prepare('SELECT COUNT(*) AS total FROM approvals').first();
  await send(env,id,`Approval statistics\nTotal recorded: ${total.total}\n${results.map(c=>`${c.title}: ${c.total}`).join('\n')||'No registered chats.'}\nCounts record successful API approvals only; a network failure can leave a count incomplete.`);
}
async function callback(env,q){
  if(!q.message||q.message.chat.type!=='private')return tg(env,'answerCallbackQuery',{callback_query_id:q.id});
  if(q.data==='help'){await tg(env,'answerCallbackQuery',{callback_query_id:q.id});return send(env,q.message.chat.id,help);}
  if(!owner(env,q.from.id))return tg(env,'answerCallbackQuery',{callback_query_id:q.id,text:'Owner only.',show_alert:true});
  await tg(env,'answerCallbackQuery',{callback_query_id:q.id});
  if(q.data==='settings')return settings(env,q.message.chat.id);
  if(q.data==='stats')return stats(env,q.message.chat.id);
}
async function message(env,m){
  if(m.chat.type!=='private'||typeof m.text!=='string')return;
  const id=m.chat.id, raw=m.text.trim(), [command,...rest]=raw.split(/\s+/), cmd=command.split('@')[0].toLowerCase();
  if(cmd==='/id')return send(env,id,`Your Telegram user ID: ${m.from.id}\nSet OWNER_ID at the top of your private Worker, or in its configuration Secret. Keep your bot token private.`);
  if(cmd==='/delete_me'){if(!env.MONGODB_URI)return send(env,id,'Optional user storage is disabled.');try{await env.USER_STORE('delete',env,m.from.id);return send(env,id,'Your stored user record was deleted.');}catch{return send(env,id,'Unable to delete your record right now. Please contact the bot owner.');}}
  if(cmd==='/start'){const me=await tg(env,'getMe');let notice='';if(env.MONGODB_URI){try{await env.USER_STORE('save',env,m.from.id);notice='\n\nThis bot stores your Telegram ID and first/last start times. Use /delete_me to remove your record.';}catch{notice='\n\nOptional user storage is temporarily unavailable.';}}return send(env,id,`Welcome to ${env.BOT_NAME}!\n\n${env.START_MESSAGE}\nFree & open source • Dev Kaushal\nNo paid plan or compulsory channel joining.${notice}`,{reply_markup:menu(env,me,owner(env,m.from.id))});}
  if(cmd==='/help')return send(env,id,help);
  if(!owner(env,m.from.id))return send(env,id,'This bot is managed by its owner. Use /help for instructions.');
  if(cmd==='/chats'||cmd==='/settings')return settings(env,id);
  if(cmd==='/stats')return stats(env,id);
  if(!['/add','/on','/off','/welcome','/invite','/remove'].includes(cmd))return send(env,id,help);
  if(!chatRef(rest[0]))return send(env,id,`Usage: ${cmd} CHAT_ID${cmd==='/welcome'?' Your welcome message':''}`);
  try{
    const chat=await tg(env,'getChat',{chat_id:rest[0]});
    if(!['channel','group','supergroup'].includes(chat.type))return send(env,id,'Select a channel or group.');
    await checkAdmin(env,chat.id,m.from.id);
    const cid=String(chat.id);
    if(cmd==='/add'){await register(env,chat);return send(env,id,`Registered: ${chat.title}\nID: ${cid}\nEnable with /on ${cid}`);}
    if(!(await getChat(env,cid)))return send(env,id,`Register first with /add ${cid}`);
    if(cmd==='/on'||cmd==='/off'){await env.DB.prepare('UPDATE chats SET enabled=? WHERE id=?').bind(cmd==='/on'?1:0,cid).run();return send(env,id,`Auto approval ${cmd==='/on'?'enabled':'disabled'} for ${chat.title}.`);}
    if(cmd==='/welcome'){
      const value=raw.replace(/^\S+\s+\S+\s*/,'').trim();
      if(!value||value.length>1000)return send(env,id,'Enter a message between 1 and 1000 characters, or off.');
      await env.DB.prepare('UPDATE chats SET welcome=? WHERE id=?').bind(value.toLowerCase()==='off'?'':value,cid).run();
      return send(env,id,'Welcome setting saved.');
    }
    if(cmd==='/invite'){const link=await tg(env,'createChatInviteLink',{chat_id:chat.id,name:'Auto Approval',creates_join_request:true});return send(env,id,`Join-request invite link:\n${link.invite_link}`);}
    if(cmd==='/remove'){await env.DB.prepare('DELETE FROM chats WHERE id=?').bind(cid).run();return send(env,id,'Chat removed. Historical approval counts are retained.');}
  }catch{return send(env,id,'Unable to complete this action. Check the chat ID and ensure both you and the bot have Invite Users administrator permission.');}
}
async function membership(env,u){
  if(!['channel','group','supergroup'].includes(u.chat.type))return;
  const cid=String(u.chat.id);
  if(!admin(u.new_chat_member)){await env.DB.prepare('UPDATE chats SET enabled=0 WHERE id=?').bind(cid).run();return;}
  if(owner(env,u.from.id)){
    try{await checkAdmin(env,u.chat.id,u.from.id);await register(env,u.chat);await send(env,u.from.id,`Registered ${u.chat.title}\nChat ID: ${cid}\nEnable: /on ${cid}`);}catch{/* owner can register manually */}
  }
}
async function join(env,u,updateId){
  const cid=String(u.chat.id), key=String(updateId);
  const c=await getChat(env,cid);
  if(!c||!c.enabled)return;
  if(await env.DB.prepare('SELECT update_id FROM approvals WHERE update_id=?').bind(key).first())return;
  // Re-check the instance owner's permission, in case it was revoked.
  if(!env.OWNER_ID||!admin(await tg(env,'getChatMember',{chat_id:u.chat.id,user_id:Number(env.OWNER_ID)})))return;
  // Telegram allows temporary private contact BEFORE the request is processed.
  if(c.welcome&&u.user_chat_id){try{await send(env,u.user_chat_id,c.welcome);}catch{/* Welcome failure must never block approval. */}}
  try{await tg(env,'approveChatJoinRequest',{chat_id:u.chat.id,user_id:u.from.id});}catch(e){if(e.code===400||e.code===403)return;throw e;}
  await env.DB.prepare('INSERT OR IGNORE INTO approvals(update_id,chat_id,approved_at) VALUES(?,?,?)').bind(key,cid,Date.now()).run();
}
function equal(a,b){if(!a||!b||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
const form=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect your bot</title><style>body{font:16px system-ui;max-width:480px;margin:40px auto;padding:20px}input:not([type=checkbox]),button{padding:12px;margin:8px 0;width:100%;box-sizing:border-box}button{background:#1767ca;color:white;border:0;border-radius:8px}</style><h1>Connect your Telegram bot</h1><p>Use your own private Worker address. Paste your bot token here to derive the setup password locally in your browser. The raw token is never submitted by this form.</p><form method="post" action="/setup" id="connect"><label>BotFather token / existing setup password<input id="credential" type="password" required autocomplete="off"></label><label><input id="legacy" type="checkbox"> I already have a separate setup password</label><input type="hidden" name="secret" id="secret"><button type="submit">Connect webhook</button><p id="status" role="status"></p></form><script>
const f=document.getElementById('connect');
f.addEventListener('submit',async(e)=>{e.preventDefault();const input=document.getElementById('credential');const status=document.getElementById('status');const value=input.value.trim();try{let secret=value;if(!document.getElementById('legacy').checked){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('auto-approval-v1.2:setup:'+value));secret=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}document.getElementById('secret').value=secret;input.value='';HTMLFormElement.prototype.submit.call(f)}catch{status.textContent='Unable to generate password. Use a modern browser over HTTPS.'}});
</script></html>`;
export default {async fetch(request,bindings){
  const path=new URL(request.url).pathname;
  if(path==='/'&&request.method==='GET')return txt('Telegram Auto Approval Bot • Worker reachable');
  if(path==='/setup'&&request.method==='GET')return new Response(form,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",'referrer-policy':'no-referrer'}});
  if(path!=='/setup'&&path!=='/webhook')return txt('Not found',404);
  const env=await config(bindings);
  if(!env)return txt('Missing or invalid configuration: check BOT_TOKEN and OWNER_ID.',503);
  if(env.MONGODB_URI&&!env.USER_STORE)return txt('MongoDB requires the optional bundled advanced Worker. Clear MONGODB_URI for the basic single-file setup.',503);
  if(path==='/setup'&&request.method==='POST'){
    if(!env.BOT_TOKEN||!env.DB||!env.SETUP_SECRET||!env.WEBHOOK_SECRET)return txt('Missing required configuration',503);
    if(!/^[A-Za-z0-9_-]{32,256}$/.test(env.WEBHOOK_SECRET)||env.SETUP_SECRET.length<32||env.SETUP_SECRET===env.WEBHOOK_SECRET)return txt('Use two distinct strong secrets (32+ characters).',503);
    try{
      const data=await request.formData(); if(!equal(String(data.get('secret')||''),env.SETUP_SECRET))return txt('Forbidden',403);
      // Set up tables without destructively changing existing settings.
      if(env.MONGODB_URI)await env.USER_STORE('ping',env);
      for(const sql of SCHEMA)await env.DB.prepare(sql).run();
      await tg(env,'setWebhook',{url:new URL('/webhook',request.url).href,secret_token:env.WEBHOOK_SECRET,allowed_updates:['message','callback_query','chat_join_request','my_chat_member'],max_connections:1});
      return txt('Webhook connected! Open your bot and send /id, then configure OWNER_ID if needed.');
    }catch{return txt('Setup failed. Check token, D1 binding, Worker URL and optional MongoDB connection.',500);}
  }
  if(path!=='/webhook'||request.method!=='POST')return txt('Not found',404);
  if(!equal(request.headers.get('X-Telegram-Bot-Api-Secret-Token'),env.WEBHOOK_SECRET))return txt('Forbidden',403);
  if(!env.DB||!env.BOT_TOKEN)return txt('Missing configuration',503);
  try{
    const u=await request.json();
    if(u.chat_join_request)await join(env,u.chat_join_request,u.update_id);
    else if(u.my_chat_member)await membership(env,u.my_chat_member);
    else if(u.message)await message(env,u.message);
    else if(u.callback_query)await callback(env,u.callback_query);
    return txt('OK');
  }catch{return txt('Temporary failure',503);}
}};
