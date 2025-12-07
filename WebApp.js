var TEST_MODE = true;

function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({
      service: "CV Scanner Pro API",
      version: "1.0",
      status: "active",
      timestamp: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var params = JSON.parse(e.postData.contents);
    
    var action = params.action;
    var licenseKey = params.licenseKey;
    var spreadsheetId = params.spreadsheetId;
    var data = params.data || {};
    
    Logger.log("📨 Request: " + action + " from " + spreadsheetId);
    
    var licenseValid = validateLicenseWebApp(licenseKey, spreadsheetId);
    
    if (!licenseValid.valid) {
      return createWebAppResponse(false, null, licenseValid.reason || "License không hợp lệ");
    }
    
    var result;
    
    switch(action) {
      case "extract_cv":
        result = handleExtractCV_WebApp(data);
        break;
        
      case "analyze_cv":
        result = handleAnalyzeCV_WebApp(data);
        break;
        
      case "enrich_cv":
        result = handleEnrichCV_WebApp(data);
        break;
        
      case "send_email":
        result = handleSendEmail_WebApp(data);
        break;
        
      case "get_stats":
        result = handleGetStats_WebApp(data);
        break;
        
      case "process_batch":
        result = handleProcessBatch_WebApp(data);
        break;
        
      default:
        result = { success: false, error: "Unknown action: " + action };
    }
    
    Logger.log("✅ Response: " + JSON.stringify(result).substring(0, 200));
    
    return createWebAppResponse(true, result);
    
  } catch (error) {
    Logger.log("❌ Error in doPost: " + error);
    return createWebAppResponse(false, null, error.toString());
  }
}

function validateLicenseWebApp(licenseKey, spreadsheetId) {
  try {
    if (TEST_MODE) {
      Logger.log("⚠️ TEST MODE: Skipping license validation");
      return { valid: true, testMode: true };
    }
    
    if (!licenseKey || !spreadsheetId) {
      return { valid: false, reason: "Thiếu license key hoặc spreadsheet ID" };
    }
    
    var cacheKey = "LICENSE_" + licenseKey + "_" + spreadsheetId;
    var cached = CacheService.get(cacheKey, false);
    
    if (cached && cached.valid === true) {
      Logger.log("✅ License valid (from cache)");
      return { valid: true };
    }
    
    var LICENSE_SERVER = "https://cv-scanner-license.hoailan-l97.workers.dev/validate";
    
    var response = UrlFetchApp.fetch(LICENSE_SERVER, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        licenseKey: licenseKey,
        spreadsheetId: spreadsheetId,
        timestamp: new Date().getTime(),
        product: "CV_SCANNER_PRO",
        version: "1.0"
      }),
      muteHttpExceptions: true
    });
    
    var responseCode = response.getResponseCode();
    
    if (responseCode !== 200) {
      Logger.log("❌ License validation failed: HTTP " + responseCode);
      return { valid: false, reason: "HTTP " + responseCode };
    }
    
    var result = JSON.parse(response.getContentText());
    
    if (!result.valid) {
      Logger.log("❌ License invalid: " + (result.reason || "Unknown"));
      return { valid: false, reason: result.reason || "License không hợp lệ" };
    }
    
    CacheService.set(cacheKey, { valid: true, timestamp: new Date().getTime() }, 3600, false);
    
    Logger.log("✅ License valid: " + licenseKey);
    return { valid: true };
    
  } catch (error) {
    Logger.log("⚠️ License validation error: " + error);
    return { valid: false, reason: "Lỗi kết nối: " + error.toString() };
  }
}

function handleExtractCV_WebApp(data) {
  try {
    var cvText = data.cvText;
    var jd = data.jd || "";
    
    if (!cvText) {
      return { success: false, error: "Thiếu CV text" };
    }
    
    var cvData = GeminiService.extractCVData(cvText, jd);
    
    if (!cvData) {
      return { success: false, error: "Không trích xuất được dữ liệu" };
    }
    
    return {
      success: true,
      data: cvData
    };
    
  } catch (error) {
    Logger.log("❌ Error in handleExtractCV_WebApp: " + error);
    return { success: false, error: error.toString() };
  }
}

function handleAnalyzeCV_WebApp(data) {
  try {
    var cvText = data.cvText;
    var jdText = data.jdText || "";
    
    if (!cvText) {
      return { success: false, error: "Thiếu CV text" };
    }
    
    var analysis = GeminiService.analyzeCV_WithReasoning(cvText, jdText);
    
    return {
      success: true,
      data: analysis
    };
    
  } catch (error) {
    Logger.log("❌ Error in handleAnalyzeCV_WebApp: " + error);
    return { success: false, error: error.toString() };
  }
}

function handleEnrichCV_WebApp(data) {
  try {
    var basicData = data.basicData;
    var jdText = data.jdText || "";
    
    if (!basicData) {
      return { success: false, error: "Thiếu basic data" };
    }
    
    Logger.log("🔥 AI_Engine enriching CV for: " + (basicData.fullName || "Unknown"));
    
    var enrichedData = AI_Engine.enrichCV(basicData, jdText);
    
    if (!enrichedData) {
      return { success: false, error: "Không làm giàu được dữ liệu" };
    }
    
    Logger.log("✅ Enriched - Score: " + enrichedData.aiScore + ", Priority: " + enrichedData.priority);
    
    return {
      success: true,
      data: enrichedData
    };
    
  } catch (error) {
    Logger.log("❌ Error in handleEnrichCV_WebApp: " + error);
    return { success: false, error: error.toString() };
  }
}

function handleSendEmail_WebApp(data) {
  try {
    var candidate = data.candidate;
    var templateType = data.templateType || "NEW_CV";
    
    if (!candidate || !candidate.email) {
      return { success: false, error: "Thiếu thông tin candidate" };
    }
    
    if (!Validators.validateEmail(candidate.email)) {
      return { success: false, error: "Email không hợp lệ" };
    }
    
    var template = EmailService._getTemplateByStatus(templateType);
    
    var sent = EmailService.sendEmail(candidate, template);
    
    return {
      success: true,
      message: "Đã gửi email đến " + candidate.email
    };
    
  } catch (error) {
    Logger.log("❌ Error in handleSendEmail_WebApp: " + error);
    return { success: false, error: error.toString() };
  }
}

function handleGetStats_WebApp(data) {
  try {
    var geminiStats = GeminiService.getStats();
    
    var cacheReport = CacheService.getReport ? CacheService.getReport() : null;
    
    return {
      success: true,
      data: {
        gemini: geminiStats,
        cache: cacheReport,
        timestamp: new Date().toISOString()
      }
    };
    
  } catch (error) {
    Logger.log("❌ Error in handleGetStats_WebApp: " + error);
    return { success: false, error: error.toString() };
  }
}

function handleProcessBatch_WebApp(data) {
  try {
    var cvList = data.cvList;
    
    if (!cvList || cvList.length === 0) {
      return { success: false, error: "Không có CV để xử lý" };
    }
    
    var queueResult = QueueService.addToQueue(cvList);
    
    return {
      success: true,
      data: queueResult
    };
    
  } catch (error) {
    Logger.log("❌ Error in handleProcessBatch_WebApp: " + error);
    return { success: false, error: error.toString() };
  }
}

function createWebAppResponse(success, data, error) {
  var response = {
    success: success,
    timestamp: new Date().toISOString()
  };
  
  if (data) {
    response.data = data;
  }
  
  if (error) {
    response.error = error;
  }
  
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function testWebAppLocal() {
  Logger.log("🧪 Testing Web App locally...\n");
  
  Logger.log("--- Test 1: Extract CV ---");
  var testCV = {
    action: "extract_cv",
    licenseKey: "ABC123-XYZ789-TEST01",
    spreadsheetId: "test_sheet_id",
    data: {
      cvText: "Nguyễn Văn A\nEmail: test@example.com\nSĐT: 0901234567",
      jd: ""
    }
  };
  
  var e = {
    postData: {
      contents: JSON.stringify(testCV)
    }
  };
  
  var response = doPost(e);
  Logger.log("Response: " + response.getContent());
  
  Logger.log("\n✅ Test completed!");
}

function testEnrichCV_WebApp() {
  Logger.log("🧪 Testing Enrich CV endpoint...\n");
  
  var testData = {
    action: "enrich_cv",
    licenseKey: "ABC123-XYZ789-TEST01",
    spreadsheetId: "test_sheet_id",
    data: {
      basicData: {
        fullName: "Nguyễn Văn A",
        email: "nguyenvana@gmail.com",
        phone: "0901234567",
        dob: "15/03/1995",
        gender: "Nam",
        address: "123 Nguyễn Huệ, Q1",
        city: "Hồ Chí Minh",
        educationLevel: "Đại học",
        expectedSalary: "15-20 triệu"
      },
      jdText: "Cần tuyển Backend Developer có kinh nghiệm Node.js, MongoDB, AWS. Yêu cầu có từ 3 năm kinh nghiệm."
    }
  };
  
  var e = {
    postData: {
      contents: JSON.stringify(testData)
    }
  };
  
  var response = doPost(e);
  Logger.log("Response: " + response.getContent());
  
  Logger.log("\n✅ Test enrich CV completed!");
}

function getWebAppUrl() {
  var url = ScriptApp.getService().getUrl();
  Logger.log("🔗 Web App URL: " + url);
  return url;
}