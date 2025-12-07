var QUEUE_CONFIG = {
  ENABLED: true,
  BATCH_SIZE_MIN: 8,
  BATCH_SIZE_DEFAULT: 12,
  BATCH_SIZE_MAX: 20,
  TRIGGER_INTERVAL_MINUTES: 5,
  AUTO_NOTIFY: true,
  MAX_GEMINI_CALLS_PER_MIN: 14,
  MAX_GEMINI_CALLS_PER_DAY: 1400,
  MAX_RETRIES: 3,
  RETRY_DELAY_BASE_MS: 5000,
  AUTO_PAUSE_ON_QUOTA: true,
  RESUME_NEXT_DAY: true,
  NOTIFICATION_EMAIL: "",
  NOTIFY_ON_RATE_LIMIT: true,
  NOTIFY_ON_QUOTA_WARNING: true
};

var LICENSE_CONFIG = {
  ENABLED: true,
  SERVER_URL: "https://cv-scanner-license-hoailan-l97.workers.dev/validate",
  CACHE_TTL_SECONDS: 3600,
  OFFLINE_GRACE_HOURS: 24,
  STRICT_MODE: false,
  CHECK_ON_STARTUP: true,
  CHECK_BEFORE_SCAN: true,
  CHECK_BEFORE_EMAIL: true
};

function isQueueEnabled() {
  return typeof QUEUE_CONFIG !== 'undefined' && QUEUE_CONFIG.ENABLED === true;
}

function isLicenseEnabled() {
  return typeof LICENSE_CONFIG !== 'undefined' && LICENSE_CONFIG.ENABLED === true;
}

function logConfigInfo() {
  Logger.log("CONFIG INFO:");
  Logger.log("  - Queue enabled: " + isQueueEnabled());
  Logger.log("  - License enabled: " + isLicenseEnabled());
  
  if (isQueueEnabled()) {
    Logger.log("  - Batch size: " + QUEUE_CONFIG.BATCH_SIZE_DEFAULT);
    Logger.log("  - Trigger interval: " + QUEUE_CONFIG.TRIGGER_INTERVAL_MINUTES + " minutes");
  }
  
  if (isLicenseEnabled()) {
    Logger.log("  - License server: " + LICENSE_CONFIG.SERVER_URL);
    Logger.log("  - Strict mode: " + LICENSE_CONFIG.STRICT_MODE);
  }
}