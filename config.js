// ========================================
// SHEET NAMES
// ========================================
var SHEET_NAMES = {
  CV_DATABASE: "Tổng hợp CV",
  CONFIG: "Cấu hình folder", 
  JD_LIBRARY: "JD Library",
  EMAIL_TEMPLATE: "Email Template",
  TALENT_POOL: "CV Database",
  APPLICATION_HISTORY: "Application History",
  DASHBOARD: "Dashboard",
  SYSTEM_LOGS: "System Logs",
  STATISTICS: "Thống kê"
};

// ========================================
// 🎨 NEW: COLOR SCHEME (Modern Design System)
// ========================================
var COLOR_SCHEME = {
  PRIMARY: "#2563eb",        // Modern Blue
  SUCCESS: "#10b981",        // Green
  WARNING: "#f59e0b",        // Amber
  ERROR: "#ef4444",          // Red
  INFO: "#3b82f6",           // Blue
  PURPLE: "#8b5cf6",         // Purple
  TEAL: "#14b8a6",           // Teal
  
  // Neutral colors
  GRAY_50: "#f9fafb",
  GRAY_100: "#f3f4f6",
  GRAY_200: "#e5e7eb",
  GRAY_300: "#d1d5db",
  GRAY_400: "#9ca3af",
  GRAY_500: "#6b7280",
  GRAY_600: "#4b5563",
  GRAY_700: "#374151",
  GRAY_800: "#1f2937",
  GRAY_900: "#111827",
  
  // Backgrounds
  BG_LIGHT: "#ffffff",
  BG_GRAY: "#f8f9fa",
  BG_BLUE: "#e3f2fd",
  BG_GREEN: "#e8f5e9",
  BG_YELLOW: "#fff3cd",
  BG_RED: "#ffebee",
  
  // Status colors (with backgrounds)
  STATUS: {
    NEW: { color: "#2563eb", bg: "#dbeafe", label: "Mới nhận" },
    REVIEWING: { color: "#8b5cf6", bg: "#ede9fe", label: "Đang xem xét" },
    QUALIFIED: { color: "#10b981", bg: "#d1fae5", label: "Đạt sơ tuyển" },
    INTERVIEW: { color: "#f59e0b", bg: "#fef3c7", label: "Hẹn phỏng vấn" },
    PASS: { color: "#059669", bg: "#d1fae5", label: "Pass phỏng vấn" },
    FAIL: { color: "#ef4444", bg: "#fee2e2", label: "Fail phỏng vấn" },
    OFFER: { color: "#f97316", bg: "#ffedd5", label: "Gửi Offer" },
    HIRED: { color: "#16a34a", bg: "#dcfce7", label: "Đã tuyển" },
    REJECTED: { color: "#dc2626", bg: "#fee2e2", label: "Từ chối" }
  }
};

// ========================================
// 🎨 NEW: UI CONFIGURATION
// ========================================
var UI_CONFIG = {
  // Typography
  FONT_SIZE: {
    HEADER: 11,
    BODY: 10,
    SMALL: 9
  },
  
  // Column widths
  COL_WIDTH: {
    NARROW: 80,
    NORMAL: 120,
    WIDE: 150,
    EXTRA_WIDE: 200,
    TEXT: 300
  },
  
  // Spacing
  PADDING: {
    SMALL: 5,
    NORMAL: 10,
    LARGE: 15
  },
  
  // Header style
  HEADER: {
    BG: COLOR_SCHEME.PRIMARY,
    COLOR: "#ffffff",
    FONT_WEIGHT: "bold",
    FONT_SIZE: 11
  }
};

// ========================================
// 📧 NEW: EMAIL TEMPLATE TYPES
// ========================================
var EMAIL_TEMPLATE_TYPES = {
  NEW_CV: "NEW_CV",
  INTERVIEW_INVITE: "INTERVIEW_INVITE", 
  INTERVIEW_REMINDER: "INTERVIEW_REMINDER",
  OFFER_LETTER: "OFFER_LETTER",
  REJECTION: "REJECTION",
  DECISION_PENDING: "DECISION_PENDING",
  SECOND_INTERVIEW: "SECOND_INTERVIEW"
};

// ========================================
// CV COLUMN MAPPING
// ========================================
var CV_COL = {
  LINK_CV: 0,
  THOI_GIAN: 1,
  VI_TRI: 2,
  PHONG_BAN: 3,
  HO_TEN: 4,
  EMAIL: 5,
  DIEN_THOAI: 6,
  GIOI_TINH: 7,
  NGAY_SINH: 8,
  DIA_CHI: 9,
  TINH_TP: 10,
  HOC_VAN: 11,
  LUONG_MONG_MUON: 12,
  NGUON_CV: 13,
  NGAY_NHAN: 14,
  TINH_TRANG: 15,
  CHECKBOX: 16,
  EMAIL_DA_GUI: 17,
  TEN_CONG_TY: 18,
  TEN_NTD: 19,
  AI_SCORE: 20,
  NGAY_PV: 21,
  GIO_PV: 22,
  CO_DEN_PV: 23,
  NGUOI_PV: 24,
  KET_QUA_PV: 25,
  DIEM_PV: 26,
  GHI_CHU_PV: 27,
  NGAY_GUI_OFFER: 28,
  LUONG_OFFER: 29,
  NHAN_OFFER: 30,
  LY_DO_TU_CHOI: 31,
  NGAY_OB_DU_KIEN: 32,
  NGAY_OB_THUC_TE: 33,
  TINH_TRANG_OB: 34,
  LY_DO_KHONG_OB: 35,
  GHI_CHU: 36,
  AI_DIEM_MANH: 37,
  AI_DIEM_YEU: 38,
  AI_RED_FLAGS: 39,
  AI_TOM_TAT: 40,
  NEN_GOI: 41,
  UU_TIEN_GOI: 42,
  TAGS: 43
};

var CV_TOTAL_COLUMNS = 44;

var EDUCATION_LEVELS = [
  "THPT",
  "Trung cấp", 
  "Cao đẳng",
  "Đại học",
  "Thạc Sỹ",
  "Tiến Sỹ"
];

var CV_SOURCES = [
  "FB Organic",
  "FB Ads",
  "TikTok",
  "Jobsgo",
  "TopCV",
  "VietnamWorks",
  "CareerBuilder",
  "LinkedIn",
  "Referral",
  "Walk-in",
  "Email",
  "Website",
  "Khác"
];

var CV_STATUSES = [
  "Mới nhận",
  "Đang xem xét",
  "Đạt sơ tuyển",
  "Hẹn phỏng vấn",
  "Đã phỏng vấn",
  "Pass phỏng vấn",
  "Fail phỏng vấn",
  "Gửi Offer",
  "Nhận Offer",
  "Từ chối Offer",
  "Onboarding",
  "Đã tuyển",
  "Từ chối",
  "Lưu Talent Pool",
  "Không phù hợp"
];

var INTERVIEW_RESULTS = [
  "Pass",
  "Fail",
  "Cần phỏng vấn lại",
  "Chưa đánh giá"
];

var ONBOARDING_STATUSES = [
  "Chưa Onboard",
  "Đang Onboard",
  "Hoàn thành Onboard",
  "Không Onboard",
  "Nghỉ trong thử việc"
];

var GEMINI_CONFIG = {
  MODEL: "gemini-2.0-flash-lite",
  API_ENDPOINT: "https://generativelanguage.googleapis.com/v1beta/models/",
  MAX_RETRIES: 3,
  BASE_DELAY_MS: 2000,
  MAX_OUTPUT_TOKENS: 2048,
  TEMPERATURE: 0.1,
  TOP_P: 0.8,
  TOP_K: 10,
  MAX_INPUT_CHARS: 8000
};

var OCR_CONFIG = {
  MAX_RETRIES: 2,
  RETRY_DELAY_MS: 2000,
  OCR_WAIT_MS: 3000,
  TEMP_FILE_PREFIX: "temp_ocr_"
};

var RESUME_CONFIG = {
  MAX_EXECUTION_TIME: 280000,
  RESUME_DELAY_MINUTES: 1,
  CHECKPOINT_KEY: "CV_EXTRACTION_STATE",
  BATCH_SIZE: 10,
  SAVE_INTERVAL: 5
};

var CACHE_CONFIG = {
  OCR_TTL_SECONDS: 7 * 24 * 3600,
  GEMINI_TTL_SECONDS: 7 * 24 * 3600,
  JD_TTL_SECONDS: 24 * 3600,
  MAX_VALUE_SIZE: 9000,
  MAX_TOTAL_SIZE: 500000,
  SCRIPT_CACHE_MAX_TTL: 21600,
  PREFIX_OCR: "OCR_",
  PREFIX_GEMINI: "GEMINI_",
  PREFIX_JD: "JD_",
  PREFIX_GENERAL: "CACHE_"
};

var PARALLEL_CONFIG = {
  BATCH_SIZE: 3,
  BATCH_WRITE_SIZE: 5,
  RATE_LIMIT_DELAY_MS: 1000
};

var EMAIL_CONFIG = {
  FROM_NAME: "CV Scanner Pro",
  REPLY_TO: "",
  MAX_RECIPIENTS: 50,
  RATE_LIMIT_DELAY_MS: 2000
};

var DASHBOARD_CONFIG = {
  AUTO_REFRESH_HOUR: 8,
  KPI_ROW_START: 4,
  CHART_ROW_START: 9,
  TIMELINE_WEEKS: 12
};

var TALENT_POOL_CONFIG = {
  MAX_SEARCH_RESULTS: 50,
  AUTO_TAG_ENABLED: true,
  DEDUP_BY_EMAIL: true
};

// ✅ AI Score Configuration with modern colors
var AI_SCORE_CONFIG = {
  THRESHOLDS: {
    VERY_LOW: { min: 0, max: 40, label: "Rất thấp", color: COLOR_SCHEME.ERROR, bgColor: COLOR_SCHEME.BG_RED },
    LOW: { min: 41, max: 60, label: "Thấp", color: COLOR_SCHEME.WARNING, bgColor: COLOR_SCHEME.BG_YELLOW },
    MEDIUM: { min: 61, max: 79, label: "Trung bình", color: COLOR_SCHEME.INFO, bgColor: COLOR_SCHEME.BG_BLUE },
    HIGH: { min: 80, max: 89, label: "Cao", color: COLOR_SCHEME.SUCCESS, bgColor: COLOR_SCHEME.BG_GREEN },
    VERY_HIGH: { min: 90, max: 100, label: "Rất cao", color: COLOR_SCHEME.PURPLE, bgColor: "#f3e8ff" }
  },
  PRIORITY_THRESHOLD: 60
};

var REGEX_PATTERNS = {
  EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
  PHONE: /\b(?:\+84|84|0)[\d\s\-]{8,11}\b/,
  PHONE_CLEAN: /[\s\-]/g,
  NAME: /(?:Họ và tên|Họ tên|Full name)[:\s]*([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s[A-ZÀ-Ỹa-zà-ỹ]+){1,4})/i,
  DATE_DMY: /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/,
  DATE_YMD: /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/,
  ADDRESS: /(?:Địa chỉ|Address)[:\s]*(.*?)(?:\n|$)/i,
  CITY: /(?:Tỉnh|Thành phố|City)[:\s]*(.*?)(?:\n|$)/i,
  EDU_UNIVERSITY: /(?:Đại học|University|Bachelor)/i,
  EDU_MASTER: /(?:Thạc sĩ|Master)/i,
  EDU_PHD: /(?:Tiến sĩ|PhD|Doctor)/i,
  EDU_COLLEGE: /(?:Cao đẳng|College)/i,
  EDU_VOCATIONAL: /(?:Trung cấp|Vocational)/i,
  EDU_HIGH_SCHOOL: /(?:THPT|High school)/i,
  GENDER_MALE: /(?:Nam|Male|M)/,
  GENDER_FEMALE: /(?:Nữ|Female|F)/,
  SALARY: /(?:Lương|Salary|Mong muốn)[:\s]*[\d,.\s]+(?:tr|triệu|VND|đồng)/i
};

var KPI_CONFIG = {
  SHEET_NAME_FORMAT: "YYYY.MM",
  PATTERNS: {
    PASSED_CV: ["đạt", "pass", "hẹn", "offer", "onboard", "tuyển"],
    ATTENDED_INTERVIEW: ["phỏng vấn", "pv", "mời", "interview"],
    PASSED_INTERVIEW: ["pass pv", "qua pv", "đạt pv", "offer"],
    HAS_OFFER: ["offer", "gửi offer", "nhận offer"],
    ACCEPTED_OFFER: ["nhận offer", "accept", "chấp nhận"],
    ONBOARDED: ["onboard", "làm việc", "bắt đầu", "đã tuyển"]
  },
  COLUMNS: [
    "Mã JD", "Tên vị trí", "Phòng ban",
    "Tổng CV", "CV đạt", "Đến PV", "Qua PV", "Có Offer", "Nhận Offer", "Onboard",
    "% CV đạt", "% Đến PV", "% Qua PV", "% Có Offer", "% Nhận", "% Onboard",
    "CV → PV", "PV → Offer", "Offer → OB", "Overall",
    "CV/Hire", "Drop rate", "ROI", "Cập nhật"
  ]
};

var PERF_CONFIG = {
  ENABLE_MONITORING: true,
  LOG_THRESHOLD_MS: 1000,
  TRACK_OPERATIONS: [
    "OCR",
    "GEMINI",
    "SHEET_READ",
    "SHEET_WRITE",
    "CACHE_READ",
    "CACHE_WRITE"
  ]
};

var ABUSE_CONFIG = {
  MAX_CV_PER_RUN: 500,
  MAX_RUNS_PER_DAY: 10,
  COOLDOWN_MINUTES: 5
};

var SYSTEM_INFO = {
  VERSION: "3.1.0-PRODUCTION",
  BUILD_DATE: "2025-02-01",
  PRODUCT_NAME: "CV Scanner Pro",
  FEATURES: [
    "OCR + AI Extraction",
    "Smart Email Automation",
    "Power BI Dashboard",
    "Talent Pool Management",
    "AI Reasoning & Prioritization",
    "Custom Email Templates"
  ]
};

// ========================================
// HELPER FUNCTIONS
// ========================================

function getSheetId() {
  try {
    return SpreadsheetApp.getActiveSpreadsheet().getId();
  } catch (e) {
    Logger.log("❌ Cannot get sheet ID: " + e);
    return null;
  }
}

function getGeminiApiKey() {
  var userProps = PropertiesService.getUserProperties();
  var apiKey = userProps.getProperty("GEMINI_API_KEY");
  
  if (apiKey && apiKey.trim() !== "") {
    return apiKey.trim();
  }
  
  var scriptProps = PropertiesService.getScriptProperties();
  apiKey = scriptProps.getProperty("GEMINI_API_KEY");
  
  if (apiKey && apiKey.trim() !== "") {
    return apiKey.trim();
  }
  
  Logger.log("❌ Gemini API key not configured");
  return null;
}

function setGeminiApiKey(apiKey) {
  try {
    var userProps = PropertiesService.getUserProperties();
    userProps.setProperty("GEMINI_API_KEY", apiKey);
    Logger.log("✅ API key saved successfully");
    return true;
  } catch (error) {
    Logger.log("❌ Error saving API key: " + error);
    return false;
  }
}

function getProjectFolders() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var configSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
    
    if (!configSheet) {
      Logger.log("⚠️ Config sheet not found");
      return [];
    }
    
    var lastRow = configSheet.getLastRow();
    if (lastRow <= 1) {
      return [];
    }
    
    var data = configSheet.getRange(2, 1, lastRow - 1, 6).getValues();
    var folders = [];
    
    for (var i = 0; i < data.length; i++) {
      var folderName = data[i][0];
      var folderId = data[i][1];
      
      if (folderId && folderId.trim() !== "" && folderId !== "YOUR_FOLDER_ID_HERE") {
        folders.push({
          name: folderName || "Unnamed",
          id: folderId.trim(),
          position: data[i][2] || "N/A",
          department: data[i][3] || "N/A",
          source: data[i][4] || "N/A",
          jdCode: data[i][5] || ""
        });
      }
    }
    
    Logger.log("✅ Found " + folders.length + " configured folders");
    return folders;
    
  } catch (error) {
    Logger.log("❌ Error in getProjectFolders: " + error);
    return [];
  }
}

function getCurrentDateTime() {
  var now = new Date();
  var day = Utilities.formatDate(now, Session.getScriptTimeZone(), "dd/MM/yyyy");
  var time = Utilities.formatDate(now, Session.getScriptTimeZone(), "HH:mm:ss");
  return day + " " + time;
}

function getAIScoreTier(score) {
  if (score >= 90) return AI_SCORE_CONFIG.THRESHOLDS.VERY_HIGH;
  if (score >= 80) return AI_SCORE_CONFIG.THRESHOLDS.HIGH;
  if (score >= 61) return AI_SCORE_CONFIG.THRESHOLDS.MEDIUM;
  if (score >= 41) return AI_SCORE_CONFIG.THRESHOLDS.LOW;
  return AI_SCORE_CONFIG.THRESHOLDS.VERY_LOW;
}

function shouldPrioritizeCandidate(score) {
  return score >= AI_SCORE_CONFIG.PRIORITY_THRESHOLD;
}

function getAIScoreBadge(score) {
  var tier = getAIScoreTier(score);
  return "🎯 " + tier.label + " (" + score + " điểm)";
}

// ========================================
// MENU & UI INITIALIZATION  
// ========================================

function createMenu() {
  SpreadsheetApp.getUi()
    .createMenu('CV Scanner Pro')
    .addItem('⚡ Quét CV mới', 'extractCVData')
    .addItem('📧 Gửi Email', 'openEmailSidebar')
    .addItem('📊 Dashboard', 'openDashboard')
    .addSeparator()
    .addItem('💾 Sync Talent Pool', 'syncTalentPool')
    .addItem('🔄 Refresh Sidebar', 'openSidebar')
    .addSeparator()
    .addItem('⚙️ Cài đặt', 'openSettings')
    .addToUi();
}

// ========================================
// SIDEBAR & UI FUNCTIONS
// ========================================

function openSidebar() {
  try {
    var html = HtmlService.createHtmlOutputFromFile('ui-sidebar')
      .setTitle('CV Scanner Pro')
      .setWidth(350);
    
    SpreadsheetApp.getUi().showSidebar(html);
    Logger.log("✅ Sidebar opened");
  } catch (error) {
    Logger.log("❌ Error opening sidebar: " + error);
    SpreadsheetApp.getUi().alert("Lỗi mở sidebar: " + error);
  }
}

function getQuickStats() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    
    if (!cvSheet) {
      return {
        totalCV: 0,
        newCV: 0,
        interviewed: 0,
        offered: 0,
        hired: 0
      };
    }
    
    var lastRow = cvSheet.getLastRow();
    if (lastRow <= 1) {
      return {
        totalCV: 0,
        newCV: 0,
        interviewed: 0,
        offered: 0,
        hired: 0
      };
    }
    
    var emailCol = cvSheet.getRange(2, CV_COL.EMAIL + 1, lastRow - 1, 1).getValues();
    var statusCol = cvSheet.getRange(2, CV_COL.TINH_TRANG + 1, lastRow - 1, 1).getValues();
    
    var totalCV = 0;
    var newCV = 0;
    var interviewed = 0;
    var offered = 0;
    var hired = 0;
    
    for (var i = 0; i < emailCol.length; i++) {
      var email = emailCol[i][0];
      var status = statusCol[i][0];
      
      if (email && email.toString().trim() !== "") {
        totalCV++;
        
        if (status) {
          var statusLower = status.toString().toLowerCase();
          
          if (statusLower.indexOf("mới") > -1) {
            newCV++;
          }
          if (statusLower.indexOf("phỏng vấn") > -1 || statusLower.indexOf("pv") > -1) {
            interviewed++;
          }
          if (statusLower.indexOf("offer") > -1) {
            offered++;
          }
          if (statusLower.indexOf("tuyển") > -1 || statusLower.indexOf("onboard") > -1) {
            hired++;
          }
        }
      }
    }
    
    Logger.log("✅ Quick stats: Total=" + totalCV + " (filtered from " + emailCol.length + " rows)");
    
    return {
      totalCV: totalCV,
      newCV: newCV,
      interviewed: interviewed,
      offered: offered,
      hired: hired
    };
    
  } catch (error) {
    Logger.log("❌ Error in getQuickStats: " + error);
    return {
      totalCV: 0,
      newCV: 0,
      interviewed: 0,
      offered: 0,
      hired: 0,
      error: error.message
    };
  }
}

function getPendingEmailsSummary() {
  try {
    var pending = EmailService.getPendingEmails();
    
    var total = 0;
    var groups = [];
    
    for (var status in pending) {
      var count = pending[status].length;
      total += count;
      
      groups.push({
        status: status,
        count: count,
        color: getStatusColor(status)
      });
    }
    
    return {
      total: total,
      groups: groups
    };
    
  } catch (error) {
    Logger.log("❌ Error in getPendingEmailsSummary: " + error);
    return {
      total: 0,
      groups: []
    };
  }
}

function getPriorityCallsList(limit) {
  try {
    limit = limit || 5;
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    
    if (!cvSheet) {
      return [];
    }
    
    var lastRow = cvSheet.getLastRow();
    if (lastRow <= 1) {
      return [];
    }
    
    var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
    var candidates = [];
    
    for (var i = 0; i < data.length; i++) {
      var email = data[i][CV_COL.EMAIL];
      
      if (email && email.toString().trim() !== "") {
        var mustCall = data[i][CV_COL.NEN_GOI];
        var priority = data[i][CV_COL.UU_TIEN_GOI];
        var aiScore = parseFloat(data[i][CV_COL.AI_SCORE]) || 0;
        
        if (mustCall === "Có" || priority <= 2 || aiScore >= AI_SCORE_CONFIG.PRIORITY_THRESHOLD) {
          candidates.push({
            name: data[i][CV_COL.HO_TEN] || "N/A",
            position: data[i][CV_COL.VI_TRI] || "N/A",
            phone: data[i][CV_COL.DIEN_THOAI] || "N/A",
            aiScore: aiScore,
            mustCall: mustCall,
            priority: priority || 5
          });
        }
      }
    }
    
    candidates.sort(function(a, b) {
      if (a.aiScore !== b.aiScore) {
        return b.aiScore - a.aiScore;
      }
      
      if (a.mustCall === "Có" && b.mustCall !== "Có") return -1;
      if (a.mustCall !== "Có" && b.mustCall === "Có") return 1;
      
      return a.priority - b.priority;
    });
    
    return candidates.slice(0, limit);
    
  } catch (error) {
    Logger.log("❌ Error in getPriorityCallsList: " + error);
    return [];
  }
}

function getStatusColor(status) {
  if (!status) return COLOR_SCHEME.GRAY_500;
  
  var statusLower = status.toLowerCase();
  
  if (statusLower.indexOf("mới") > -1) return COLOR_SCHEME.INFO;
  if (statusLower.indexOf("pass") > -1 || statusLower.indexOf("đạt") > -1) return COLOR_SCHEME.SUCCESS;
  if (statusLower.indexOf("offer") > -1) return COLOR_SCHEME.WARNING;
  if (statusLower.indexOf("tuyển") > -1) return COLOR_SCHEME.SUCCESS;
  if (statusLower.indexOf("từ chối") > -1) return COLOR_SCHEME.ERROR;
  
  return COLOR_SCHEME.GRAY_500;
}

function openEmailSidebar() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    
    if (!sheet) {
      SpreadsheetApp.getUi().alert('❌ Lỗi', 'Không tìm thấy sheet "Tổng hợp CV"', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }
    
    var html = HtmlService.createHtmlOutputFromFile('email-detail-popup')
      .setWidth(700)
      .setHeight(600);
    
    SpreadsheetApp.getUi().showModalDialog(html, '📧 Gửi Email Hàng loạt');
    
  } catch (error) {
    SpreadsheetApp.getUi().alert('❌ Lỗi: ' + error, '', SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

function openDashboard() {
  try {
    DashboardService.refreshDashboard();
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var dashboard = ss.getSheetByName(SHEET_NAMES.DASHBOARD);
    
    if (dashboard) {
      dashboard.activate();
      SpreadsheetApp.getUi().alert("✅ Dashboard đã được cập nhật!");
    }
  } catch (error) {
    Logger.log("❌ Error opening dashboard: " + error);
    SpreadsheetApp.getUi().alert("Lỗi: " + error);
  }
}

function openSettings() {
  try {
    var html = HtmlService.createHtmlOutputFromFile('settings-dialog')
      .setWidth(500)
      .setHeight(400);
    
    SpreadsheetApp.getUi().showModalDialog(html, '⚙️ Cài đặt');
  } catch (error) {
    SpreadsheetApp.getUi().alert("Lỗi: " + error);
  }
}

// ========================================
// DEBUG FUNCTIONS
// ========================================

function debugQuickStats() {
  Logger.log("🧪 Testing getQuickStats()...\n");
  
  var stats = getQuickStats();
  
  Logger.log("Quick Stats:");
  Logger.log(JSON.stringify(stats, null, 2));
  
  Logger.log("\n✅ Test completed!");
}

function debugAIScoreTiers() {
  Logger.log("🧪 Testing AI Score Tiers...\n");
  
  var testScores = [10, 25, 50, 65, 70, 85, 95];
  
  for (var i = 0; i < testScores.length; i++) {
    var score = testScores[i];
    var tier = getAIScoreTier(score);
    var badge = getAIScoreBadge(score);
    
    Logger.log("Score " + score + ":");
    Logger.log("  - Label: " + tier.label);
    Logger.log("  - Color: " + tier.color);
    Logger.log("  - Should prioritize: " + shouldPrioritizeCandidate(score));
  }
  
  Logger.log("\n✅ Test completed!");
}