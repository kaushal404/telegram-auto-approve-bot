import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.js';
test('setup, owner permissions, approval, duplicate, welcome and pause',async()=>{
  const sql=new DatabaseSync(':memory:');
  const DB={prepare(query){const s=sql.prepare(query);return {bind(...p){return {run:async()=>s.run(...p),first:async()=>s.get(...p)||null,all:async()=>({results:s.all(...p)})}},run:async()=>s.run(),first:async()=>s.get()||null,all:async()=>({results:s.all()})}}};
  const cfg={BOT_TOKEN:'123456:mock_token_abcdefghijklmnopqrstuvwxyz',OWNER_ID:'42',SETUP_SECRET:'s'.repeat(40),WEBHOOK_SECRET:'w'.repeat(40),BOT_NAME:'Test Bot',DEFAULT_WELCOME_MESSAGE:'Default hello',SOURCE_URL:'https://github.com/kaushal404/telegram-auto-approve-bot',TUTORIAL_URL:'https://youtu.be/acbHmJb6RM4'};
  const env={DB,BOT_CONFIG:JSON.stringify(cfg)};
  const calls=[]; const realFetch=globalThis.fetch;
  globalThis.fetch=async(url,opts)=>{const method=url.split('/').pop(),body=JSON.parse(opts.body);calls.push({method,body});const result={getMe:{id:99,username:'ExampleBot'},getChat:{id:-100123,type:'channel',title:'Test'},getChatMember:{status:'administrator',can_invite_users:true},createChatInviteLink:{invite_link:'https://t.me/+example'}}[method]??true;return Response.json({ok:true,result});};
  const base='https://example.workers.dev';
  const req=(path,body,headers={})=>worker.fetch(new Request(base+path,{method:'POST',body,headers}),env);
  const update=(u,secret=cfg.WEBHOOK_SECRET)=>req('/webhook',JSON.stringify(u),{'X-Telegram-Bot-Api-Secret-Token':secret});
  const msg=(text,from=42)=>update({message:{text,from:{id:from},chat:{id:from,type:'private'}}});
  try{
    assert.equal((await req('/setup',new URLSearchParams({secret:'wrong'}))).status,403);
    assert.equal((await req('/setup',new URLSearchParams({secret:cfg.SETUP_SECRET}))).status,200);
    assert.equal(calls.find(c=>c.method==='setWebhook').body.url,base+'/webhook');
    assert.equal((await update({},'wrong')).status,403);
    await msg('/start'); assert.match(calls.at(-1).body.text,/Test Bot/);
    for(const who of [42,12]){await msg('/start',who);const buttons=calls.at(-1).body.reply_markup.inline_keyboard.flat();assert.ok(buttons.some(b=>b.url===cfg.SOURCE_URL));assert.ok(buttons.some(b=>b.url===cfg.TUTORIAL_URL));assert.equal(buttons.some(b=>b.callback_data==='settings'),who===42);assert.equal(buttons.some(b=>b.callback_data==='stats'),who===42);}
    await update({callback_query:{id:'fake',from:{id:12},message:{chat:{type:'private',id:12}},data:'stats'}});assert.equal(calls.at(-1).body.text,'Owner only.');
    assert.equal((await worker.fetch(new Request(base+'/webhook',{method:'POST',body:'{}'}),{DB,BOT_CONFIG:'invalid'})).status,503);
    await msg('/add @example',12); assert.equal(sql.prepare('SELECT COUNT(*) n FROM chats').get().n,0);
    await msg('/add @example'); assert.equal(sql.prepare('SELECT welcome FROM chats').get().welcome,'Default hello'); await msg('/on -100123'); await msg('/welcome -100123 Hello friend');
    const join={update_id:1,chat_join_request:{chat:{id:-100123},from:{id:77},user_chat_id:88}};
    assert.equal((await update(join)).status,200);
    assert.equal(calls.filter(c=>c.method==='approveChatJoinRequest').length,1);
    const w=calls.findIndex(c=>c.method==='sendMessage'&&c.body.chat_id===88);
    assert.ok(w>=0 && w<calls.findIndex(c=>c.method==='approveChatJoinRequest'));
    assert.equal(calls[w].body.text,'Hello friend');
    await update(join); assert.equal(calls.filter(c=>c.method==='approveChatJoinRequest').length,1);
    await msg('/off -100123',12); assert.equal(sql.prepare('SELECT enabled FROM chats').get().enabled,1);
    await msg('/stats'); assert.match(calls.at(-1).body.text,/Total recorded: 1/);
    await msg('/off -100123'); await update({...join,update_id:2}); assert.equal(calls.filter(c=>c.method==='approveChatJoinRequest').length,1);
    await msg('/on -100123'); await msg('/welcome -100123 off'); await update({...join,update_id:3}); assert.equal(calls.filter(c=>c.method==='approveChatJoinRequest').length,2);assert.equal(calls.filter(c=>c.method==='sendMessage'&&c.body.chat_id===88).length,1);
    await msg('/invite -100123');assert.ok(calls.some(c=>c.method==='createChatInviteLink'&&c.body.creates_join_request));
    await update({my_chat_member:{chat:{id:-100123,type:'channel'},new_chat_member:{status:'left'}}});assert.equal(sql.prepare('SELECT enabled FROM chats').get().enabled,0);
  }finally{globalThis.fetch=realFetch;sql.close();}
});

test('minimal configuration derives secrets and rejects unbundled MongoDB',async()=>{
  const token='123456:mock_token_abcdefghijklmnopqrstuvwxyz';
  const hash=async(label)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('auto-approval-v1.2:'+label+':'+token))),x=>x.toString(16).padStart(2,'0')).join('');
  const body=JSON.stringify({BOT_TOKEN:token,OWNER_ID:'42',MONGODB_URI:''});
  const request=(secret)=>new Request('https://example.workers.dev/webhook',{method:'POST',body:'{}',headers:{'X-Telegram-Bot-Api-Secret-Token':secret}});
  assert.equal((await worker.fetch(request(await hash('setup')),{BOT_CONFIG:body,DB:{}})).status,403);
  assert.equal((await worker.fetch(request(await hash('webhook')),{BOT_CONFIG:body,DB:{}})).status,200);
  const mongo=JSON.stringify({BOT_TOKEN:token,OWNER_ID:'42',MONGODB_URI:'mongodb+srv://example.invalid'});
  assert.equal((await worker.fetch(request(await hash('webhook')),{BOT_CONFIG:mongo,DB:{}})).status,503);
});

test('single-file config accepts separate secret bindings', async()=> {
  const token='123456:mock_token_abcdefghijklmnopqrstuvwxyz';
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('auto-approval-v1.2:webhook:'+token));
  const secret=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
  const env={BOT_TOKEN:token,OWNER_ID:'42',DB:{}};
  const req=new Request('https://example.workers.dev/webhook',{method:'POST',body:'{}',headers:{'X-Telegram-Bot-Api-Secret-Token':secret}});
  assert.equal((await worker.fetch(req,env)).status,200);
  const form=await worker.fetch(new Request('https://example.workers.dev/setup'),env);
  assert.match(await form.text(),/crypto.subtle.digest/);
});
