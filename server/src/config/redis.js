const Redis = require("ioredis");
const env = require("./env");

let redisClient = null;
let warnedUnavailable = false;

function getRedisClient() {
  if (!env.redisUrl) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(env.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy(times) {
        if (times > 2) {
          return null;
        }
        return Math.min(times * 200, 1000);
      },
    });

    redisClient.on("error", (err) => {
      if (!warnedUnavailable && !env.isTest) {
        warnedUnavailable = true;
        console.warn(
          `Redis unavailable (${err.code || err.message}); continuing without cache.`
        );
      }
    });
  }

  return redisClient;
}

async function ensureRedisConnected() {
  const client = getRedisClient();
  if (!client) {
    return null;
  }
  if (client.status === "ready") {
    return client;
  }
  if (client.status === "wait") {
    try {
      await client.connect();
      return client;
    } catch {
      return null;
    }
  }
  return null;
}

async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    } finally {
      redisClient = null;
    }
  }
}

module.exports = {
  getRedisClient,
  ensureRedisConnected,
  closeRedis,
};

