import { MongoClient } from 'mongodb';
import worker from '../worker.js';

// Optional bundled entry; default browser-paste worker.js needs no packages.
// Keep the URI only in BOT_CONFIG Secret. Require TLS.
async function userStore(action, env, userId) {
  const client = new MongoClient(env.MONGODB_URI, {
    tls: true, serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000,
    maxPoolSize: 1, minPoolSize: 0
  });
  try {
    await client.connect();
    const db = client.db('telegram_auto_approve');
    if (action === 'ping') return await db.command({ping: 1});
    const collection = db.collection('users');
    const botId = env.BOT_TOKEN.split(':')[0];
    const id = String(userId);
    const key = botId + ':' + id;
    if (action === 'delete') return await collection.deleteOne({_id:key});
    if (action !== 'save') throw new Error('Unknown operation');
    const now = new Date();
    return await collection.updateOne({_id:key}, {
      $setOnInsert: {botId, telegramUserId:id, firstStartedAt:now},
      $max: {lastStartedAt:now}
    }, {upsert:true});
  } finally { await client.close(); }
}
export default {fetch(request, env) {
  return worker.fetch(request, {DB:env.DB, BOT_CONFIG:env.BOT_CONFIG, BOT_TOKEN:env.BOT_TOKEN, OWNER_ID:env.OWNER_ID, MONGODB_URI:env.MONGODB_URI, USER_STORE:userStore});
}};
