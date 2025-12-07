/**
 * ========================================
 * INTEGRATION - QUEUE & LICENSE
 * ========================================
 * 
 * File này tích hợp Queue Service và License Service vào hệ thống
 * KHÔNG sửa đổi code gốc, chỉ wrap và extend functionality
 */

// ========================================
// ENHANCED CV EXTRACTION WITH QUEUE & LICENSE
// ========================================

/**
 * Quét CV với Queue System (Phiên bản mới - Không timeout)
 * Function này thay thế extractCVData() cũ
 */
function extractCVDataWithQueue() {
  logInfo("🚀 Bắt đầu quét CV - QUEUE VERSION...");
  
  try {
    // STEP 1: Kiểm tra license (nếu enabled)
    if (isLicenseEnabled() && LICENSE_CONFIG.CHECK_BEFORE_SCAN) {
      logInfo("🔐 Kiểm tra license...");
      
      var isValid = LicenseService.validate(false); // false = hiện dialog nếu invalid
      
      if (!isValid) {
        logError("❌ License không hợp lệ");
        return false;
      }
      
      logInfo("✅ License OK");
    }
    
    // STEP 2: Anti-abuse & Quota checks (giữ nguyên)
    logInfo("🔍 Kiểm tra anti-abuse...");
    var abuseCheck = checkAntiAbuse();
    if (!abuseCheck.allowed) {
      showErrorDialog("Giới hạn sử dụng", abuseCheck.message);
      return false;
    }
    
    logInfo("📊 Kiểm tra quota...");
    var quotaCheck = checkCVQuota();
    if (!quotaCheck.allowed) {
      showErrorDialog("Vượt quá giới hạn", quotaCheck.message);
      return false;
    }
    
    // STEP 3: Validate API key
    logInfo("⚙️ Kiểm tra API key...");
    var apiKey = getGeminiApiKey();
    if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
      showErrorDialog("Thiếu API Key", "Vui lòng cấu hình Gemini API key");
      return false;
    }
    
    // STEP 4: Prepare sheet & folders
    var sheet = standardizeCVSheet();
    var existingFiles = getProcessedFiles(sheet);
    logInfo("📋 Đã xử lý: " + existingFiles.length + " files");
    
    var folderList = readFolderConfig();
    if (folderList.length === 0) {
      showErrorDialog("Không có cấu hình", "Vui lòng cấu hình folder");
      return false;
    }
    
    // STEP 5: Load JD Library
    logInfo("📚 Loading JD Library...");
    if (typeof JDLibraryService !== 'undefined') {
      JDLibraryService.loadAll();
    }
    
    // STEP 6: Pre-scan folders
    logInfo("🔍 Pre-scanning folders...");
    var scanResult = preScanAllFolders(folderList, existingFiles);
    
    if (scanResult.totalNewFiles === 0) {
      showInfoDialog("Hoàn tất", "Không có CV mới để xử lý.");
      return true;
    }
    
    logInfo("📊 Tìm thấy: " + scanResult.totalNewFiles + " CVs mới");
    
    // STEP 7: Kiểm tra xem có dùng Queue không
    if (!isQueueEnabled() || scanResult.totalNewFiles <= 10) {
      // Nếu ít CV hoặc Queue tắt → Xử lý trực tiếp (cách cũ)
      logInfo("⚡ Xử lý trực tiếp (không dùng queue)...");
      return extractCVDataDirect(scanResult, apiKey, sheet, existingFiles);
    }
    
    // STEP 8: Thêm vào Queue
    logInfo("📦 Thêm " + scanResult.totalNewFiles + " CVs vào hàng đợi...");
    
    var cvList = buildCVListForQueue(scanResult);
    var queueResult = QueueService.addToQueue(cvList);
    
    if (!queueResult.success) {
      showErrorDialog("Lỗi Queue", queueResult.message);
      return false;
    }
    
    // STEP 9: Thông báo cho user
    var message = "✅ Đã thêm " + scanResult.totalNewFiles + " CV vào hàng đợi\n\n";
    message += "📊 Tổng trong hàng đợi: " + queueResult.totalPending + " CVs\n\n";
    
    var estimatedMinutes = Math.ceil(queueResult.totalPending / QUEUE_CONFIG.BATCH_SIZE) * QUEUE_CONFIG.TRIGGER_INTERVAL_MINUTES;
    message += "⏱️ Thời gian ước tính: ~" + estimatedMinutes + " phút\n\n";
    message += "ℹ️ Hệ thống sẽ tự động xử lý trong background.\n";
    message += "Bạn có thể đóng sheet và quay lại sau.";
    
    showInfoDialog("🎉 Đã thêm vào hàng đợi", message);
    
    logInfo("✅ Hoàn thành! CVs đã được thêm vào queue.");
    return true;
    
  } catch (error) {
    logError("❌ Critical error: " + error);
    logError(error.stack);
    showErrorDialog("Lỗi hệ thống", error.toString());
    return false;
  }
}

/**
 * Xử lý CV trực tiếp (cách cũ) - dùng khi ít CV
 * @private
 */
function extractCVDataDirect(scanResult, apiKey, sheet, existingFiles) {
  var startTime = Date.now();
  
  var result = processAllFoldersOptimized(scanResult, apiKey, sheet, existingFiles, startTime);
  
  if (result.needsResume) {
    logInfo("⏱️ Timeout - creating resume trigger...");
    saveProcessingState(scanResult.validFolders, result.currentFolderIndex || 0,
                       result.currentFileIndex || 0, result.totalProcessed, result.totalErrors);
    showInfoDialog("Tạm dừng", "Đã xử lý: " + result.totalProcessed + " CVs");
    return true;
  }
  
  var totalTime = Date.now() - startTime;
  
  showSuccessDialog("Hoàn tất!", 
    "✅ Đã xử lý: " + result.totalProcessed + " CVs\n" +
    "⏱️ Thời gian: " + Math.round(totalTime/1000) + "s\n" +
    "❌ Lỗi: " + result.totalErrors);
  
  return true;
}

/**
 * Build danh sách CV để thêm vào queue
 * @private
 */
function buildCVListForQueue(scanResult) {
  var cvList = [];
  
  for (var i = 0; i < scanResult.validFolders.length; i++) {
    var folderDetail = scanResult.validFolders[i];
    
    if (folderDetail.remainingFiles === 0) continue;
    
    for (var j = 0; j < folderDetail.remainingFilesList.length; j++) {
      var fileInfo = folderDetail.remainingFilesList[j];
      
      cvList.push({
        fileName: fileInfo.name,
        fileInfo: fileInfo,
        folderDetail: folderDetail
      });
    }
  }
  
  return cvList;
}

// ========================================
// WRAP EXISTING FUNCTIONS WITH LICENSE CHECK
// ========================================

/**
 * Wrapper cho function gửi email - Thêm license check
 */
function sendEmailWithLicenseCheck() {
  // Kiểm tra license trước khi gửi email
  if (isLicenseEnabled() && LICENSE_CONFIG.CHECK_BEFORE_EMAIL) {
    logInfo("🔐 Kiểm tra license trước khi gửi email...");
    
    var isValid = LicenseService.validate(false);
    
    if (!isValid) {
      logError("❌ License không hợp lệ - Không thể gửi email");
      return false;
    }
  }
  
  // Gọi function gửi email gốc
  openEmailSidebar();
}

// ========================================
// MENU INTEGRATION - ICONS KHÔNG TRÙNG + SVG SUPPORT
// ========================================

/**
 * Tạo menu với tính năng mới và icons đẹp
 * Function này THAY THẾ createMenu() cũ
 */
function createMenuWithQueueAndLicense() {
  var menu = SpreadsheetApp.getUi().createMenu('CV Scanner Pro');
  
  // Setup / Installation
  menu.addItem('🏗️ Khởi tạo hệ thống', 'runInstaller');
  menu.addSeparator();
  
  // Main features - ICONS KHÔNG TRÙNG
  if (isQueueEnabled()) {
    menu.addItem('⚡ Quét CV (Queue)', 'extractCVDataWithQueue');
    menu.addItem('📋 Xem hàng đợi', 'showQueueStatus');
  } else {
    menu.addItem('⚡ Quét CV', 'extractCVData');
  }
  
  menu.addItem('✉️ Gửi Email', 'sendEmailWithLicenseCheck');
  menu.addItem('📈 Dashboard', 'openDashboard');  // ← KHÁC: 📈 thay vì 📊
  
  menu.addSeparator();
  
  // Talent Pool
  menu.addItem('🔄 Sync Talent Pool', 'syncTalentPool');  // ← KHÁC: 🔄 thay vì 💾
  
  menu.addSeparator();
  
  // License management
  if (isLicenseEnabled()) {
    menu.addItem('🔒 Thông tin License', 'viewLicenseInfo');
    menu.addItem('✨ Kích hoạt License', 'showLicenseActivation');  // ← KHÁC: ✨ thay vì 🔑
  }
  
  // Settings
  menu.addItem('⚙️ Cài đặt', 'openSettings');
  
  // Debug (chỉ hiện khi development)
  if (isDevelopmentMode()) {
    menu.addSeparator();
    var debugMenu = SpreadsheetApp.getUi().createMenu('🔧 Debug');
    debugMenu.addItem('Queue Status', 'debugQueueStatus');
    debugMenu.addItem('License Test', 'testLicenseValidation');
    debugMenu.addItem('Clear Queue', 'clearQueueManual');
    menu.addSubMenu(debugMenu);
  }
  
  menu.addToUi();
}

/**
 * Kiểm tra xem có phải development mode không
 */
function isDevelopmentMode() {
  // Có thể check bằng email hoặc property
  try {
    var devMode = PropertiesService.getScriptProperties().getProperty('DEV_MODE');
    return devMode === 'true';
  } catch (e) {
    return false;
  }
}

// ========================================
// UI FUNCTIONS - SVG ICONS SUPPORT
// ========================================

/**
 * Hiển thị trạng thái hàng đợi với SVG icons (chuyên nghiệp)
 */
function showQueueStatus() {
  try {
    var report = QueueService.getReport();
    var queue = QueueService.getQueue();
    
    // Tạo HTML với SVG icons
    var html = HtmlService.createHtmlOutput(`
      <!DOCTYPE html>
      <html>
      <head>
        <base target="_top">
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 0;
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          
          .container {
            background: white;
            border-radius: 16px;
            padding: 32px;
            max-width: 650px;
            width: 100%;
            margin: 20px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          }
          
          .header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 24px;
          }
          
          .header-icon {
            width: 48px;
            height: 48px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          
          h2 {
            color: #1a202c;
            font-size: 24px;
            font-weight: 700;
            margin: 0;
          }
          
          .stats {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 16px;
            margin: 24px 0;
          }
          
          .stat-box {
            background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%);
            padding: 20px;
            border-radius: 12px;
            text-align: center;
            border: 2px solid #e2e8f0;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
          }
          
          .stat-box:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          }
          
          .stat-box::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 4px;
            background: var(--accent-color);
          }
          
          .stat-box.pending::before { background: #3b82f6; }
          .stat-box.completed::before { background: #10b981; }
          .stat-box.processing::before { background: #f59e0b; }
          .stat-box.failed::before { background: #ef4444; }
          
          .stat-icon {
            margin: 0 auto 12px;
            width: 48px;
            height: 48px;
          }
          
          .stat-number {
            font-size: 36px;
            font-weight: 800;
            color: #1a202c;
            line-height: 1;
            margin-bottom: 8px;
          }
          
          .stat-label {
            font-size: 14px;
            color: #64748b;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          .report-section {
            margin-top: 24px;
          }
          
          .report-title {
            font-size: 16px;
            font-weight: 700;
            color: #1a202c;
            margin-bottom: 12px;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          
          .report {
            background: #1e293b;
            padding: 20px;
            border-radius: 12px;
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            font-size: 13px;
            color: #e2e8f0;
            white-space: pre-wrap;
            max-height: 300px;
            overflow-y: auto;
            border: 2px solid #334155;
            line-height: 1.6;
          }
          
          .report::-webkit-scrollbar {
            width: 8px;
          }
          
          .report::-webkit-scrollbar-track {
            background: #0f172a;
            border-radius: 4px;
          }
          
          .report::-webkit-scrollbar-thumb {
            background: #475569;
            border-radius: 4px;
          }
          
          button {
            width: 100%;
            padding: 14px 24px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 10px;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
            margin-top: 24px;
            transition: all 0.3s ease;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          button:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
          }
          
          button:active {
            transform: translateY(0);
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="header-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M9 12h6M9 16h6" stroke="white" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <h2>Trạng thái Hàng Đợi</h2>
          </div>
          
          <div class="stats">
            <div class="stat-box pending">
              <svg class="stat-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <div class="stat-number">` + queue.pending.length + `</div>
              <div class="stat-label">Chờ xử lý</div>
            </div>
            
            <div class="stat-box completed">
              <svg class="stat-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <div class="stat-number">` + queue.completed.length + `</div>
              <div class="stat-label">Hoàn thành</div>
            </div>
            
            <div class="stat-box processing">
              <svg class="stat-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <div class="stat-number">` + queue.processing.length + `</div>
              <div class="stat-label">Đang xử lý</div>
            </div>
            
            <div class="stat-box failed">
              <svg class="stat-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <div class="stat-number">` + queue.failed.length + `</div>
              <div class="stat-label">Lỗi</div>
            </div>
          </div>
          
          <div class="report-section">
            <div class="report-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              Chi tiết hệ thống
            </div>
            <div class="report">` + report + `</div>
          </div>
          
          <button onclick="google.script.host.close()">Đóng</button>
        </div>
      </body>
      </html>
    `)
    .setWidth(700)
    .setHeight(600);
    
    SpreadsheetApp.getUi().showModalDialog(html, 'Queue Manager');
    
  } catch (error) {
    Logger.log("❌ Error showing queue status: " + error);
    SpreadsheetApp.getUi().alert("Lỗi: " + error);
  }
}

/**
 * Hiển thị thông tin License với SVG icons
 */
function viewLicenseInfo() {
  try {
    var licenseInfo = LicenseService.getInfo();
    
    var statusColor = licenseInfo.isValid ? '#10b981' : '#ef4444';
    var statusIcon = licenseInfo.isValid ? 
      '<path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2"/>' :
      '<path d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2"/>';
    
    var html = HtmlService.createHtmlOutput(`
      <!DOCTYPE html>
      <html>
      <head>
        <base target="_top">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            padding: 24px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
          }
          .container {
            background: white;
            border-radius: 16px;
            padding: 32px;
            max-width: 500px;
            margin: 0 auto;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          }
          .header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 24px;
          }
          .icon-badge {
            width: 56px;
            height: 56px;
            background: ` + statusColor + `;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          h2 {
            color: #1a202c;
            font-size: 24px;
            margin: 0;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            padding: 16px;
            border-bottom: 1px solid #e2e8f0;
          }
          .info-label {
            color: #64748b;
            font-weight: 600;
            font-size: 14px;
          }
          .info-value {
            color: #1a202c;
            font-weight: 500;
          }
          .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 20px;
            background: ` + statusColor + `15;
            color: ` + statusColor + `;
            font-weight: 700;
            font-size: 13px;
          }
          button {
            width: 100%;
            padding: 14px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 10px;
            font-weight: 700;
            cursor: pointer;
            margin-top: 24px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="icon-badge">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style="color: white;">
                ` + statusIcon + `
              </svg>
            </div>
            <h2>License Info</h2>
          </div>
          
          <div class="info-row">
            <div class="info-label">License Key</div>
            <div class="info-value">` + licenseInfo.maskedKey + `</div>
          </div>
          
          <div class="info-row">
            <div class="info-label">Trạng thái</div>
            <div class="info-value">
              <span class="status-badge">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  ` + statusIcon + `
                </svg>
                ` + (licenseInfo.isValid ? 'Đã kích hoạt' : 'Chưa kích hoạt') + `
              </span>
            </div>
          </div>
          
          <div class="info-row">
            <div class="info-label">Sheet ID</div>
            <div class="info-value" style="font-size: 12px;">` + licenseInfo.sheetId.substring(0, 20) + `...</div>
          </div>
          
          <button onclick="google.script.host.close()">Đóng</button>
        </div>
      </body>
      </html>
    `)
    .setWidth(550)
    .setHeight(400);
    
    SpreadsheetApp.getUi().showModalDialog(html, 'Thông tin License');
    
  } catch (error) {
    Logger.log("❌ Error: " + error);
    SpreadsheetApp.getUi().alert("Lỗi: " + error);
  }
}

// ========================================
// AUTO-RUN ON OPEN
// ========================================

/**
 * Function tự động chạy khi mở spreadsheet
 * Kiểm tra license và tạo menu
 */
function onOpen() {
  // Tạo menu
  createMenuWithQueueAndLicense();
  
  // Kiểm tra license khi mở (nếu enabled)
  if (isLicenseEnabled() && LICENSE_CONFIG.CHECK_ON_STARTUP) {
    // Check silent (không hiện dialog)
    LicenseService.validate(true);
  }
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

function enableDevMode() {
  PropertiesService.getScriptProperties().setProperty('DEV_MODE', 'true');
  Logger.log("✅ Dev mode enabled");
}

function disableDevMode() {
  PropertiesService.getScriptProperties().setProperty('DEV_MODE', 'false');
  Logger.log("✅ Dev mode disabled");
}