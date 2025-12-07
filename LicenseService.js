/**
 * ========================================
 * LICENSE SERVICE - QUẢN LÝ LICENSE KEY
 * ========================================
 * 
 * Bảo vệ code khỏi bị copy hoặc sử dụng trái phép
 * - Kiểm tra license key với server
 * - Bind license với Spreadsheet ID
 * - Cache kết quả để tránh gọi server liên tục
 * - Fail-safe: Cho phép offline 24h
 */

var LicenseService = (function() {
  
  // ⚠️ QUAN TRỌNG: Đổi URL này thành server của BẠN
  var LICENSE_SERVER = "https://cv-scanner-license.hoailan-l97.workers.dev/validate";
  
  var CACHE_KEY = "LICENSE_VALID";
  var CACHE_TTL = 3600; // 1 giờ
  var LAST_VALID_KEY = "LAST_VALID_CHECK";
  var LICENSE_KEY_PROP = "LICENSE_KEY";
  var CUSTOMER_INFO_KEY = "CUSTOMER_INFO";
  
  return {
    
    /**
     * Kiểm tra license có hợp lệ không
     * @param {boolean} silent - Không hiển thị dialog nếu true
     * @return {boolean} true = hợp lệ, false = không hợp lệ
     */
    validate: function(silent) {
      try {
        // Kiểm tra cache trước
        if (typeof CacheService !== 'undefined' && CacheService.get) {
          var cached = CacheService.get(CACHE_KEY, false);
          if (cached === true || cached === "true") {
            Logger.log("✅ License valid (from cache)");
            return true;
          }
        }
        
        // Lấy thông tin license
        var props = PropertiesService.getScriptProperties();
        var licenseKey = props.getProperty(LICENSE_KEY_PROP);
        
        if (!licenseKey) {
          Logger.log("⚠️ No license key found");
          if (!silent) {
            this._showActivationDialog();
          }
          return false;
        }
        
        // Lấy thông tin sheet
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var spreadsheetId = ss.getId();
        var userEmail = Session.getActiveUser().getEmail();
        
        // Gọi license server để validate
        Logger.log("🔍 Validating license with server...");
        
        var response = UrlFetchApp.fetch(LICENSE_SERVER, {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify({
            licenseKey: licenseKey,
            spreadsheetId: spreadsheetId,
            userEmail: userEmail,
            timestamp: new Date().getTime(),
            product: "CV_SCANNER_PRO",
            version: "1.0"
          }),
          muteHttpExceptions: true
        });
        
        var responseCode = response.getResponseCode();
        
        if (responseCode !== 200) {
          Logger.log("❌ License validation failed: HTTP " + responseCode);
          
          // Kiểm tra xem có được phép offline không
          if (this._checkOfflineGrace()) {
            Logger.log("⏳ Using offline grace period");
            return true;
          }
          
          if (!silent) {
            this._showExpiredDialog(responseCode);
          }
          return false;
        }
        
        // Parse response
        var result = JSON.parse(response.getContentText());
        
        if (!result.valid) {
          Logger.log("❌ License invalid: " + (result.reason || "Unknown"));
          
          if (this._checkOfflineGrace()) {
            Logger.log("⏳ Using offline grace period");
            return true;
          }
          
          if (!silent) {
            this._showExpiredDialog(null, result.reason);
          }
          return false;
        }
        
        // License hợp lệ!
        Logger.log("✅ License valid: " + licenseKey);
        
        // Lưu thông tin khách hàng (nếu có)
        if (result.customer) {
          props.setProperty(CUSTOMER_INFO_KEY, JSON.stringify(result.customer));
        }
        
        // Cache kết quả
        if (typeof CacheService !== 'undefined' && CacheService.set) {
          CacheService.set(CACHE_KEY, true, CACHE_TTL, false);
        }
        
        // Lưu timestamp để offline grace period
        props.setProperty(LAST_VALID_KEY, new Date().getTime().toString());
        
        return true;
        
      } catch (error) {
        Logger.log("⚠️ License validation error: " + error);
        
        // Network error → Cho phép offline grace period
        if (this._checkOfflineGrace()) {
          Logger.log("⏳ Network error, using offline grace period");
          return true;
        }
        
        if (!silent) {
          this._showNetworkErrorDialog();
        }
        
        return false;
      }
    },
    
    /**
     * Kích hoạt license key
     * @param {string} licenseKey - License key từ khách hàng
     * @return {Object} Kết quả kích hoạt
     */
    activate: function(licenseKey) {
      try {
        if (!licenseKey || licenseKey.trim() === "") {
          return { 
            success: false, 
            message: "Vui lòng nhập license key" 
          };
        }
        
        // Lưu license key
        var props = PropertiesService.getScriptProperties();
        props.setProperty(LICENSE_KEY_PROP, licenseKey.trim());
        
        // Clear cache
        if (typeof CacheService !== 'undefined' && CacheService.remove) {
          CacheService.remove(CACHE_KEY);
        }
        
        // Validate ngay
        var isValid = this.validate(true);
        
        if (isValid) {
          Logger.log("✅ License activated successfully");
          return {
            success: true,
            message: "Kích hoạt thành công! ✅"
          };
        } else {
          // Xóa license key không hợp lệ
          props.deleteProperty(LICENSE_KEY_PROP);
          
          return {
            success: false,
            message: "License key không hợp lệ hoặc đã hết hạn"
          };
        }
        
      } catch (error) {
        Logger.log("❌ Activation error: " + error);
        return {
          success: false,
          message: "Lỗi kích hoạt: " + error.toString()
        };
      }
    },
    
    /**
     * Xóa license (deactivate)
     */
    deactivate: function() {
      try {
        var props = PropertiesService.getScriptProperties();
        props.deleteProperty(LICENSE_KEY_PROP);
        props.deleteProperty(CUSTOMER_INFO_KEY);
        props.deleteProperty(LAST_VALID_KEY);
        
        if (typeof CacheService !== 'undefined' && CacheService.remove) {
          CacheService.remove(CACHE_KEY);
        }
        
        Logger.log("✅ License deactivated");
        return { success: true };
        
      } catch (error) {
        Logger.log("❌ Deactivation error: " + error);
        return { success: false, error: error.toString() };
      }
    },
    
    /**
     * Lấy thông tin license hiện tại
     */
    getInfo: function() {
      try {
        var props = PropertiesService.getScriptProperties();
        var licenseKey = props.getProperty(LICENSE_KEY_PROP);
        var customerInfo = props.getProperty(CUSTOMER_INFO_KEY);
        
        var info = {
          hasLicense: !!licenseKey,
          licenseKey: licenseKey ? this._maskLicenseKey(licenseKey) : null,
          customer: customerInfo ? JSON.parse(customerInfo) : null,
          spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId()
        };
        
        return info;
        
      } catch (error) {
        Logger.log("❌ Error getting license info: " + error);
        return {
          hasLicense: false,
          error: error.toString()
        };
      }
    },
    
    /**
     * Mở dialog kích hoạt license
     */
    showActivationDialog: function() {
      this._showActivationDialog();
    },
    
    // ========================================
    // PRIVATE METHODS
    // ========================================
    
    _checkOfflineGrace: function() {
      try {
        var props = PropertiesService.getScriptProperties();
        var lastValid = props.getProperty(LAST_VALID_KEY);
        
        if (!lastValid) {
          return false;
        }
        
        var hoursSinceLastValid = (new Date().getTime() - parseInt(lastValid)) / (1000 * 60 * 60);
        
        // Cho phép offline 24 giờ
        if (hoursSinceLastValid < 24) {
          Logger.log("⏳ Offline grace period: " + hoursSinceLastValid.toFixed(1) + " hours");
          return true;
        }
        
        return false;
        
      } catch (error) {
        return false;
      }
    },
    
    _maskLicenseKey: function(key) {
      if (!key || key.length < 8) return key;
      
      var visible = 4;
      var masked = key.substring(0, visible) + 
                   "*".repeat(key.length - visible * 2) + 
                   key.substring(key.length - visible);
      
      return masked;
    },
    
    _showActivationDialog: function() {
      var html = HtmlService.createHtmlOutput(`
        <!DOCTYPE html>
        <html>
        <head>
          <base target="_top">
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              margin: 0;
            }
            .container {
              background: white;
              border-radius: 12px;
              padding: 30px;
              box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            }
            h2 {
              color: #333;
              margin-top: 0;
              text-align: center;
            }
            .icon {
              font-size: 48px;
              text-align: center;
              margin-bottom: 20px;
            }
            label {
              display: block;
              margin-bottom: 8px;
              color: #555;
              font-weight: 500;
            }
            input {
              width: 100%;
              padding: 12px;
              border: 2px solid #e0e0e0;
              border-radius: 6px;
              font-size: 14px;
              box-sizing: border-box;
              margin-bottom: 20px;
              font-family: monospace;
            }
            input:focus {
              outline: none;
              border-color: #667eea;
            }
            button {
              width: 100%;
              padding: 14px;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              border: none;
              border-radius: 6px;
              font-size: 16px;
              font-weight: 600;
              cursor: pointer;
              transition: transform 0.2s;
            }
            button:hover {
              transform: translateY(-2px);
            }
            button:active {
              transform: translateY(0);
            }
            .info {
              background: #f5f5f5;
              padding: 15px;
              border-radius: 6px;
              margin-top: 20px;
              font-size: 13px;
              color: #666;
            }
            .spinner {
              display: none;
              text-align: center;
              margin-top: 20px;
            }
            .spinner.active {
              display: block;
            }
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
            .spinner::before {
              content: "⚙️";
              font-size: 32px;
              display: inline-block;
              animation: spin 1s linear infinite;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon">🔐</div>
            <h2>Kích hoạt CV Scanner Pro</h2>
            
            <label for="licenseKey">License Key:</label>
            <input 
              type="text" 
              id="licenseKey" 
              placeholder="Nhập license key của bạn..."
              autocomplete="off"
            />
            
            <button onclick="activate()">Kích hoạt</button>
            
            <div class="spinner" id="spinner"></div>
            
            <div class="info">
              ℹ️ <strong>Lưu ý:</strong>
              <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                <li>License key được cung cấp khi mua sản phẩm</li>
                <li>Mỗi license chỉ dùng cho 1 Google Sheet</li>
                <li>Liên hệ support nếu gặp vấn đề</li>
              </ul>
            </div>
          </div>
          
          <script>
            function activate() {
              var key = document.getElementById('licenseKey').value.trim();
              
              if (!key) {
                alert('⚠️ Vui lòng nhập license key');
                return;
              }
              
              document.getElementById('spinner').classList.add('active');
              
              google.script.run
                .withSuccessHandler(function(result) {
                  document.getElementById('spinner').classList.remove('active');
                  
                  if (result.success) {
                    alert('✅ ' + result.message);
                    google.script.host.close();
                  } else {
                    alert('❌ ' + result.message);
                  }
                })
                .withFailureHandler(function(error) {
                  document.getElementById('spinner').classList.remove('active');
                  alert('❌ Lỗi: ' + error);
                })
                .activateLicenseFromDialog(key);
            }
            
            // Enter để submit
            document.getElementById('licenseKey').addEventListener('keypress', function(e) {
              if (e.key === 'Enter') {
                activate();
              }
            });
            
            // Focus vào input
            document.getElementById('licenseKey').focus();
          </script>
        </body>
        </html>
      `)
      .setWidth(500)
      .setHeight(450);
      
      SpreadsheetApp.getUi().showModalDialog(html, 'Kích hoạt License');
    },
    
    _showExpiredDialog: function(httpCode, reason) {
      var message = "License key của bạn không hợp lệ hoặc đã hết hạn.\n\n";
      
      if (httpCode === 403) {
        message += "Lý do: License đã bị vô hiệu hóa\n\n";
      } else if (reason) {
        message += "Lý do: " + reason + "\n\n";
      }
      
      message += "Vui lòng liên hệ:\n";
      message += "📧 Email: support@cvscannerpro.com\n";
      message += "📱 Hotline: 0123 456 789";
      
      SpreadsheetApp.getUi().alert(
        '❌ License Không Hợp Lệ',
        message,
        SpreadsheetApp.getUi().ButtonSet.OK
      );
    },
    
    _showNetworkErrorDialog: function() {
      var message = "Không thể kết nối đến server để xác thực license.\n\n";
      message += "Vui lòng kiểm tra kết nối internet và thử lại.";
      
      SpreadsheetApp.getUi().alert(
        '⚠️ Lỗi Kết Nối',
        message,
        SpreadsheetApp.getUi().ButtonSet.OK
      );
    }
    
  };
  
})();

// ========================================
// GLOBAL FUNCTIONS (Called from HTML)
// ========================================

/**
 * Kích hoạt license từ dialog
 * KHÔNG XÓA function này!
 */
function activateLicenseFromDialog(licenseKey) {
  return LicenseService.activate(licenseKey);
}

/**
 * Hiển thị dialog kích hoạt
 */
function showLicenseActivation() {
  LicenseService.showActivationDialog();
}

/**
 * Xem thông tin license
 */
function viewLicenseInfo() {
  var info = LicenseService.getInfo();
  
  var message = "";
  
  if (info.hasLicense) {
    message += "✅ License đã kích hoạt\n\n";
    message += "License Key: " + info.licenseKey + "\n";
    message += "Sheet ID: " + info.spreadsheetId + "\n";
    
    if (info.customer) {
      message += "\nKhách hàng:\n";
      message += "• Tên: " + (info.customer.name || "N/A") + "\n";
      message += "• Email: " + (info.customer.email || "N/A") + "\n";
      message += "• Hết hạn: " + (info.customer.expiryDate || "N/A") + "\n";
      message += "• Gói: " + (info.customer.plan || "N/A") + "\n";
    }
  } else {
    message += "❌ Chưa kích hoạt license\n\n";
    message += "Vui lòng kích hoạt để sử dụng CV Scanner Pro.";
  }
  
  SpreadsheetApp.getUi().alert(
    '🔐 Thông Tin License',
    message,
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

// ========================================
// DEBUG & TEST FUNCTIONS
// ========================================

function testLicenseValidation() {
  Logger.log("🧪 Testing License Validation...\n");
  
  Logger.log("--- Test 1: Check current license ---");
  var info = LicenseService.getInfo();
  Logger.log("Has license: " + info.hasLicense);
  if (info.hasLicense) {
    Logger.log("License key: " + info.licenseKey);
  }
  
  Logger.log("\n--- Test 2: Validate license ---");
  var isValid = LicenseService.validate(true);
  Logger.log("Is valid: " + isValid);
  
  Logger.log("\n✅ Test completed!");
}

function testLicenseActivation() {
  Logger.log("🧪 Testing License Activation...\n");
  
  var testKey = "TEST-1234-5678-ABCD";
  
  Logger.log("Activating with test key: " + testKey);
  var result = LicenseService.activate(testKey);
  
  Logger.log("Result: " + JSON.stringify(result, null, 2));
  
  Logger.log("\n✅ Test completed!");
}

function deactivateLicense() {
  var result = LicenseService.deactivate();
  Logger.log("Deactivate result: " + JSON.stringify(result));
}
// Trong Apps Script Editor, chạy function:
function testLicenseServer() {
  var testKey = "ABC123-XYZ789-TEST01"; // License key bạn tạo trong KV
  
  var result = LicenseService.activate(testKey);
  
  Logger.log(result);
  // Expect: { success: true, message: "Kích hoạt thành công! ✅" }
}
function testNow() {
  Logger.log("🧪 TEST NGAY SAU KHI FIX");
  
  LicenseService.deactivate();
  
  var result = LicenseService.activate('ABC123-XYZ789-TEST01');
  
  Logger.log("\n📊 RESULT:");
  Logger.log(JSON.stringify(result, null, 2));
  
  if (result.success) {
    Logger.log("\n🎉🎉🎉 THÀNH CÔNG RỒI!");
  } else {
    Logger.log("\n❌ Vẫn lỗi: " + result.message);
  }
}