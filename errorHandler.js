var ErrorHandler = (function() {
  
  var errorStats = {
    total: 0,
    byType: {},
    recent: []
  };
  
  return {
    
    handle: function(error, context, showToUser) {
      showToUser = showToUser !== false;
      
      try {
        errorStats.total++;
        
        var errorInfo = this._parseError(error, context);
        
        this._logError(errorInfo);
        
        this._trackError(errorInfo);
        
        if (showToUser) {
          this.showUserFriendlyError(errorInfo.userMessage);
        }
        
        return errorInfo;
        
      } catch (e) {
        Logger.log("❌ CRITICAL: Error in error handler: " + e);
      }
    },
    
    showUserFriendlyError: function(message) {
      try {
        var ui = SpreadsheetApp.getUi();
        
        ui.alert(
          '⚠️ Đã có lỗi xảy ra',
          message + '\n\nVui lòng thử lại hoặc liên hệ support nếu lỗi vẫn tiếp diễn.',
          ui.ButtonSet.OK
        );
        
      } catch (e) {
        Logger.log("❌ Cannot show error dialog: " + e);
        Logger.log("Original message: " + message);
      }
    },
    
    showSuccess: function(message) {
      try {
        var ui = SpreadsheetApp.getUi();
        
        ui.alert(
          '✅ Thành công',
          message,
          ui.ButtonSet.OK
        );
        
      } catch (e) {
        Logger.log("✅ " + message);
      }
    },
    
    showWarning: function(message) {
      try {
        var ui = SpreadsheetApp.getUi();
        
        ui.alert(
          '⚠️ Cảnh báo',
          message,
          ui.ButtonSet.OK
        );
        
      } catch (e) {
        Logger.log("⚠️ " + message);
      }
    },
    
    showConfirm: function(title, message) {
      try {
        var ui = SpreadsheetApp.getUi();
        
        var response = ui.alert(
          title,
          message,
          ui.ButtonSet.YES_NO
        );
        
        return response === ui.Button.YES;
        
      } catch (e) {
        Logger.log("❌ Cannot show confirm dialog: " + e);
        return false;
      }
    },
    
    wrapFunction: function(fn, context) {
      var self = this;
      
      return function() {
        try {
          return fn.apply(this, arguments);
        } catch (error) {
          self.handle(error, context || fn.name, true);
          return null;
        }
      };
    },
    
    wrapAsync: function(fn, context) {
      var self = this;
      
      return function() {
        try {
          var result = fn.apply(this, arguments);
          return { success: true, data: result };
        } catch (error) {
          var errorInfo = self.handle(error, context || fn.name, false);
          return { 
            success: false, 
            error: errorInfo.userMessage,
            technical: errorInfo.technicalMessage 
          };
        }
      };
    },
    
    _parseError: function(error, context) {
      var errorType = this._getErrorType(error);
      var technicalMessage = error.toString();
      var userMessage = this._getUserFriendlyMessage(error, errorType);
      var stack = error.stack || "No stack trace available";
      
      return {
        type: errorType,
        context: context || "Unknown",
        technicalMessage: technicalMessage,
        userMessage: userMessage,
        stack: stack,
        timestamp: new Date()
      };
    },
    
    _getErrorType: function(error) {
      var message = error.toString().toLowerCase();
      
      if (message.indexOf("permission") > -1 || message.indexOf("access") > -1) {
        return "PERMISSION_ERROR";
      }
      
      if (message.indexOf("quota") > -1 || message.indexOf("limit") > -1) {
        return "QUOTA_ERROR";
      }
      
      if (message.indexOf("network") > -1 || message.indexOf("timeout") > -1) {
        return "NETWORK_ERROR";
      }
      
      if (message.indexOf("api") > -1 || message.indexOf("key") > -1) {
        return "API_ERROR";
      }
      
      if (message.indexOf("parse") > -1 || message.indexOf("json") > -1) {
        return "PARSE_ERROR";
      }
      
      if (message.indexOf("not found") > -1 || message.indexOf("does not exist") > -1) {
        return "NOT_FOUND_ERROR";
      }
      
      if (message.indexOf("validation") > -1 || message.indexOf("invalid") > -1) {
        return "VALIDATION_ERROR";
      }
      
      return "GENERAL_ERROR";
    },
    
    _getUserFriendlyMessage: function(error, errorType) {
      var messages = {
        "PERMISSION_ERROR": "Bạn không có quyền truy cập tài nguyên này. Vui lòng kiểm tra quyền truy cập hoặc liên hệ quản trị viên.",
        "QUOTA_ERROR": "Đã vượt quá giới hạn sử dụng. Vui lòng thử lại sau ít phút.",
        "NETWORK_ERROR": "Lỗi kết nối mạng. Vui lòng kiểm tra kết nối internet và thử lại.",
        "API_ERROR": "Lỗi kết nối với dịch vụ. Vui lòng kiểm tra cấu hình API key hoặc thử lại sau.",
        "PARSE_ERROR": "Lỗi xử lý dữ liệu. Dữ liệu có thể bị lỗi hoặc không đúng định dạng.",
        "NOT_FOUND_ERROR": "Không tìm thấy dữ liệu hoặc tài nguyên yêu cầu.",
        "VALIDATION_ERROR": "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại thông tin nhập vào.",
        "GENERAL_ERROR": "Đã có lỗi xảy ra. Vui lòng thử lại."
      };
      
      var baseMessage = messages[errorType] || messages["GENERAL_ERROR"];
      
      var errorMessage = error.toString();
      if (errorMessage.indexOf("API key") > -1) {
        return "Lỗi API Key. Vui lòng kiểm tra và cấu hình lại Gemini API Key trong phần Cài đặt.";
      }
      
      if (errorMessage.indexOf("Folder") > -1 && errorMessage.indexOf("not found") > -1) {
        return "Không tìm thấy folder. Vui lòng kiểm tra lại Folder ID trong sheet 'Cấu hình folder'.";
      }
      
      if (errorMessage.indexOf("Sheet") > -1 && errorMessage.indexOf("not found") > -1) {
        return "Không tìm thấy sheet. Vui lòng chạy lại chức năng Setup để tạo các sheet cần thiết.";
      }
      
      if (errorMessage.indexOf("OCR") > -1) {
        return "Lỗi khi đọc file PDF. File có thể bị lỗi hoặc không thể đọc được.";
      }
      
      if (errorMessage.indexOf("Gemini") > -1) {
        return "Lỗi khi phân tích CV với AI. Vui lòng kiểm tra API key và quota.";
      }
      
      return baseMessage;
    },
    
    _logError: function(errorInfo) {
      Logger.log("═══════════════════════════════════════");
      Logger.log("❌ ERROR REPORT");
      Logger.log("═══════════════════════════════════════");
      Logger.log("Type: " + errorInfo.type);
      Logger.log("Context: " + errorInfo.context);
      Logger.log("Time: " + errorInfo.timestamp);
      Logger.log("Technical: " + errorInfo.technicalMessage);
      Logger.log("User Message: " + errorInfo.userMessage);
      Logger.log("Stack Trace:");
      Logger.log(errorInfo.stack);
      Logger.log("═══════════════════════════════════════");
    },
    
    _trackError: function(errorInfo) {
      if (!errorStats.byType[errorInfo.type]) {
        errorStats.byType[errorInfo.type] = 0;
      }
      errorStats.byType[errorInfo.type]++;
      
      errorStats.recent.push({
        type: errorInfo.type,
        context: errorInfo.context,
        message: errorInfo.technicalMessage,
        timestamp: errorInfo.timestamp
      });
      
      if (errorStats.recent.length > 50) {
        errorStats.recent.shift();
      }
    },
    
    logToSheet: function(errorInfo) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var logSheet = ss.getSheetByName(SHEET_NAMES.SYSTEM_LOGS);
        
        if (!logSheet) {
          logSheet = ss.insertSheet(SHEET_NAMES.SYSTEM_LOGS);
          
          var headers = [
            "Timestamp", "Type", "Context", "User Message", 
            "Technical Message", "Stack Trace"
          ];
          
          logSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
          logSheet.getRange(1, 1, 1, headers.length)
            .setFontWeight("bold")
            .setBackground("#ea4335")
            .setFontColor("white");
        }
        
        var row = [
          errorInfo.timestamp,
          errorInfo.type,
          errorInfo.context,
          errorInfo.userMessage,
          errorInfo.technicalMessage,
          errorInfo.stack
        ];
        
        logSheet.appendRow(row);
        
        var lastRow = logSheet.getLastRow();
        var typeCell = logSheet.getRange(lastRow, 2);
        typeCell.setBackground(this._getErrorColor(errorInfo.type));
        
      } catch (e) {
        Logger.log("❌ Cannot log error to sheet: " + e);
      }
    },
    
    _getErrorColor: function(errorType) {
      var colors = {
        "PERMISSION_ERROR": "#ffcdd2",
        "QUOTA_ERROR": "#fff9c4",
        "NETWORK_ERROR": "#ffe0b2",
        "API_ERROR": "#f8bbd0",
        "PARSE_ERROR": "#e1bee7",
        "NOT_FOUND_ERROR": "#c5cae9",
        "VALIDATION_ERROR": "#ffccbc",
        "GENERAL_ERROR": "#f5f5f5"
      };
      
      return colors[errorType] || colors["GENERAL_ERROR"];
    },
    
    getStats: function() {
      return {
        total: errorStats.total,
        byType: errorStats.byType,
        recentCount: errorStats.recent.length,
        recent: errorStats.recent.slice(-10)
      };
    },
    
    getReport: function() {
      var stats = this.getStats();
      
      var report = "\n";
      report += "═══════════════════════════════════════\n";
      report += "📊 ERROR STATISTICS\n";
      report += "═══════════════════════════════════════\n";
      report += "Total Errors: " + stats.total + "\n\n";
      
      report += "By Type:\n";
      for (var type in stats.byType) {
        report += "  • " + type + ": " + stats.byType[type] + "\n";
      }
      
      report += "\nRecent Errors (last 10):\n";
      for (var i = stats.recent.length - 1; i >= Math.max(0, stats.recent.length - 10); i--) {
        var err = stats.recent[i];
        report += "  • [" + err.type + "] " + err.context + ": " + err.message + "\n";
      }
      
      report += "═══════════════════════════════════════\n";
      
      return report;
    },
    
    resetStats: function() {
      errorStats = {
        total: 0,
        byType: {},
        recent: []
      };
      Logger.log("🔄 Error stats reset");
    },
    
    validateAndReport: function(validationResult, fieldName) {
      if (!validationResult.valid) {
        this.showUserFriendlyError(
          "Lỗi dữ liệu tại '" + fieldName + "':\n" + validationResult.message
        );
        return false;
      }
      return true;
    },
    
    retryOnError: function(fn, maxRetries, context) {
      maxRetries = maxRetries || 3;
      
      for (var i = 0; i < maxRetries; i++) {
        try {
          return fn();
        } catch (error) {
          if (i === maxRetries - 1) {
            this.handle(error, context, true);
            throw error;
          }
          
          Logger.log("⚠️ Retry " + (i + 1) + "/" + maxRetries + " for " + context);
          Utilities.sleep(1000 * (i + 1));
        }
      }
    }
    
  };
  
})();

function testErrorHandler() {
  Logger.log("🧪 Testing Error Handler...\n");
  
  try {
    throw new Error("Test permission error: access denied");
  } catch (e) {
    ErrorHandler.handle(e, "testPermission", false);
  }
  
  try {
    throw new Error("Test API error: invalid API key");
  } catch (e) {
    ErrorHandler.handle(e, "testAPI", false);
  }
  
  try {
    throw new Error("Test network timeout");
  } catch (e) {
    ErrorHandler.handle(e, "testNetwork", false);
  }
  
  Logger.log(ErrorHandler.getReport());
  
  Logger.log("\n✅ Error Handler test completed!");
}

function safeExtractCVData() {
  return ErrorHandler.wrapFunction(extractCVData, "extractCVData")();
}

function safeRefreshDashboard() {
  return ErrorHandler.wrapFunction(
    function() { return DashboardService.refreshDashboard(); },
    "refreshDashboard"
  )();
}

function safeSendBatchEmails() {
  return ErrorHandler.wrapFunction(
    function() { return EmailService.sendBatchEmails(); },
    "sendBatchEmails"
  )();
}