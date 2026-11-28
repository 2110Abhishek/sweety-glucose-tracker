const { ensureRedisConnected } = require("../config/redis");

const REPORT_TTL_SECONDS = 300;

let customClientProvider = null;

function _setClientProviderForTesting(provider) {
  customClientProvider = provider;
}

async function getActiveClient() {
  if (customClientProvider) {
    return customClientProvider();
  }
  return ensureRedisConnected();
}

function buildReportCacheKey(userId, date) {
  return `reports:${userId}:${date}`;
}

async function getCachedReport(userId, date) {
  const client = await getActiveClient();
  if (!client) {
    return null;
  }
  try {
    const raw = await client.get(buildReportCacheKey(userId, date));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function setCachedReport(userId, date, reportData, ttlSeconds = REPORT_TTL_SECONDS) {
  const client = await getActiveClient();
  if (!client) {
    return false;
  }
  try {
    await client.set(
      buildReportCacheKey(userId, date),
      JSON.stringify(reportData),
      "EX",
      ttlSeconds
    );
    return true;
  } catch {
    return false;
  }
}

async function invalidateUserReports(userId) {
  const client = await getActiveClient();
  if (!client) {
    return 0;
  }
  try {
    const pattern = `reports:${userId}:*`;
    const keys = await client.keys(pattern);
    if (!keys || keys.length === 0) {
      return 0;
    }
    return await client.del(...keys);
  } catch {
    return 0;
  }
}

module.exports = {
  buildReportCacheKey,
  getCachedReport,
  setCachedReport,
  invalidateUserReports,
  _setClientProviderForTesting,
};

