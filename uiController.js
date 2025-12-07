var UIController = (function() {
  
  return {
    
    openSidebar: function() {
      try {
        var html = HtmlService.createHtmlOutputFromFile('ui-sidebar')
          .setTitle('CV Scanner Pro')
          .setWidth(350);
        
        SpreadsheetApp.getUi().showSidebar(html);
        
      } catch (error) {
        ErrorHandler.handle(error, "openSidebar", true);
      }
    },
    
    openDashboard: function() {
      try {
        var html = HtmlService.createHtmlOutputFromFile('dashboard-popup')
          .setWidth(1400)
          .setHeight(900);
        
        SpreadsheetApp.getUi().showModalDialog(html, 'Bảng Điều Khiển Tuyển Dụng');
        
      } catch (error) {
        Logger.log("Lỗi openDashboard: " + error);
        SpreadsheetApp.getUi().alert('Lỗi: ' + error);
      }
    },
    getQuickStats: function() {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        // âœ… FIX: Kiá»ƒm tra sheet tá»“n táº¡i
        if (!cvSheet) {
          Logger.log("âš ï¸ CV Database sheet not found");
          return {
            totalCV: 0,
            newCV: 0,
            interviewed: 0,
            offered: 0,
            hired: 0
          };
        }
        
        var lastRow = cvSheet.getLastRow();
        
        // âœ… FIX: Kiá»ƒm tra cÃ³ data khÃ´ng
        if (lastRow <= 1) {
          return {
            totalCV: 0,
            newCV: 0,
            interviewed: 0,
            offered: 0,
            hired: 0
          };
        }
        
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        
        var stats = {
          totalCV: data.length,
          newCV: 0,
          interviewed: 0,
          offered: 0,
          hired: 0
        };
        
        for (var i = 0; i < data.length; i++) {
          var status = data[i][CV_COL.TINH_TRANG];
          
          // âœ… FIX: Kiá»ƒm tra status null/undefined
          if (!status) continue;
          
          if (status === "Má»›i nháº­n") {
            stats.newCV++;
          }
          
          if (status.indexOf("phá»ng váº¥n") > -1 || status.indexOf("PV") > -1) {
            stats.interviewed++;
          }
          
          if (status.indexOf("Offer") > -1 || status.indexOf("offer") > -1) {
            stats.offered++;
          }
          
          if (status.indexOf("tuyá»ƒn") > -1 || status.indexOf("Onboard") > -1) {
            stats.hired++;
          }
        }
        
        return stats;
        
      } catch (error) {
        Logger.log("âŒ Error in getQuickStats: " + error);
        // âœ… FIX: Tráº£ vá» empty stats thay vÃ¬ throw
        return {
          totalCV: 0,
          newCV: 0,
          interviewed: 0,
          offered: 0,
          hired: 0
        };
      }
    },
    
    getPendingEmailsSummary: function() {
      try {
        var pendingGroups = EmailService.getPendingEmails();
        
        var summary = [];
        var total = 0;
        
        for (var status in pendingGroups) {
          var count = pendingGroups[status].length;
          total += count;
          
          summary.push({
            status: status,
            count: count,
            color: Helpers.getStatusColor(status)
          });
        }
        
        summary.sort(function(a, b) {
          return b.count - a.count;
        });
        
        return {
          total: total,
          groups: summary
        };
        
      } catch (error) {
        Logger.log("âŒ Error getting pending emails summary: " + error);
        return {
          total: 0,
          groups: []
        };
      }
    },
    
    getPriorityCallsList: function(limit) {
      limit = limit || 10;
      
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet || cvSheet.getLastRow() <= 1) {
          return [];
        }
        
        var lastRow = cvSheet.getLastRow();
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        
        var candidates = [];
        
        for (var i = 0; i < data.length; i++) {
          var mustCall = data[i][CV_COL.NEN_GOI];
          var priority = data[i][CV_COL.UU_TIEN_GOI] || 5;
          var status = data[i][CV_COL.TINH_TRANG];
          var phone = data[i][CV_COL.DIEN_THOAI];
          
          // âœ… FIX: Chá»‰ show candidates cÃ³ phone vÃ  chÆ°a reject
          if ((mustCall === "CÃ³" || priority <= 2) && phone && status !== "Tá»« chá»‘i") {
            candidates.push({
              rowIndex: i + 2,
              name: data[i][CV_COL.HO_TEN],
              position: data[i][CV_COL.VI_TRI],
              phone: phone,
              email: data[i][CV_COL.EMAIL],
              aiScore: data[i][CV_COL.AI_SCORE] || 0,
              priority: priority,
              mustCall: mustCall === "CÃ³",
              status: status,
              summary: data[i][CV_COL.AI_TOM_TAT] || "",
              strengths: data[i][CV_COL.AI_DIEM_MANH] || ""
            });
          }
        }
        
        candidates.sort(function(a, b) {
          if (a.mustCall !== b.mustCall) {
            return a.mustCall ? -1 : 1;
          }
          if (a.priority !== b.priority) {
            return a.priority - b.priority;
          }
          return b.aiScore - a.aiScore;
        });
        
        return candidates.slice(0, limit);
        
      } catch (error) {
        Logger.log("âŒ Error getting priority calls list: " + error);
        return [];
      }
    },
    
    searchTalentPool: function(filters) {
      try {
        return TalentPoolService.searchTalentPool(filters);
      } catch (error) {
        Logger.log("âŒ Error searching talent pool: " + error);
        return [];
      }
    },
    
    saveSettings: function(settings) {
      try {
        var userProps = PropertiesService.getUserProperties();
        
        if (settings.geminiApiKey) {
          userProps.setProperty("GEMINI_API_KEY", settings.geminiApiKey);
        }
        
        if (settings.emailFromName) {
          EMAIL_CONFIG.FROM_NAME = settings.emailFromName;
          userProps.setProperty("EMAIL_FROM_NAME", settings.emailFromName);
        }
        
        if (settings.emailReplyTo) {
          EMAIL_CONFIG.REPLY_TO = settings.emailReplyTo;
          userProps.setProperty("EMAIL_REPLY_TO", settings.emailReplyTo);
        }
        
        if (settings.dashboardAutoRefresh !== undefined) {
          userProps.setProperty("DASHBOARD_AUTO_REFRESH", settings.dashboardAutoRefresh.toString());
        }
        
        if (settings.autoTagEnabled !== undefined) {
          TALENT_POOL_CONFIG.AUTO_TAG_ENABLED = settings.autoTagEnabled;
          userProps.setProperty("AUTO_TAG_ENABLED", settings.autoTagEnabled.toString());
        }
        
        Logger.log("âœ… Settings saved successfully");
        return true;
        
      } catch (error) {
        Logger.log("âŒ Error saving settings: " + error);
        return false;
      }
    },
    
    getSettings: function() {
      try {
        var userProps = PropertiesService.getUserProperties();
        
        return {
          geminiApiKey: userProps.getProperty("GEMINI_API_KEY") || "",
          emailFromName: userProps.getProperty("EMAIL_FROM_NAME") || EMAIL_CONFIG.FROM_NAME,
          emailReplyTo: userProps.getProperty("EMAIL_REPLY_TO") || EMAIL_CONFIG.REPLY_TO,
          dashboardAutoRefresh: userProps.getProperty("DASHBOARD_AUTO_REFRESH") === "true",
          autoTagEnabled: userProps.getProperty("AUTO_TAG_ENABLED") !== "false"
        };
        
      } catch (error) {
        Logger.log("âŒ Error getting settings: " + error);
        return {};
      }
    },
    
    getCVDetails: function(rowIndex) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet) {
          return null;
        }
        
        var data = cvSheet.getRange(rowIndex, 1, 1, CV_TOTAL_COLUMNS).getValues()[0];
        
        return {
          link: data[CV_COL.LINK_CV],
          processedTime: data[CV_COL.THOI_GIAN],
          position: data[CV_COL.VI_TRI],
          department: data[CV_COL.PHONG_BAN],
          name: data[CV_COL.HO_TEN],
          email: data[CV_COL.EMAIL],
          phone: data[CV_COL.DIEN_THOAI],
          gender: data[CV_COL.GIOI_TINH],
          dob: data[CV_COL.NGAY_SINH],
          address: data[CV_COL.DIA_CHI],
          city: data[CV_COL.TINH_TP],
          education: data[CV_COL.HOC_VAN],
          expectedSalary: data[CV_COL.LUONG_MONG_MUON],
          source: data[CV_COL.NGUON_CV],
          receivedDate: data[CV_COL.NGAY_NHAN],
          status: data[CV_COL.TINH_TRANG],
          aiScore: data[CV_COL.AI_SCORE],
          strengths: data[CV_COL.AI_DIEM_MANH],
          weaknesses: data[CV_COL.AI_DIEM_YEU],
          redFlags: data[CV_COL.AI_RED_FLAGS],
          summary: data[CV_COL.AI_TOM_TAT],
          mustCall: data[CV_COL.NEN_GOI],
          priority: data[CV_COL.UU_TIEN_GOI],
          tags: data[CV_COL.TAGS]
        };
        
      } catch (error) {
        Logger.log("âŒ Error getting CV details: " + error);
        return null;
      }
    },
    
    updateCVStatus: function(rowIndex, newStatus) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet) {
          return false;
        }
        
        cvSheet.getRange(rowIndex, CV_COL.TINH_TRANG + 1).setValue(newStatus);
        
        var statusColor = Helpers.getStatusColor(newStatus);
        cvSheet.getRange(rowIndex, CV_COL.TINH_TRANG + 1).setBackground(statusColor);
        
        Logger.log("âœ… Updated CV status to: " + newStatus);
        return true;
        
      } catch (error) {
        Logger.log("âŒ Error updating CV status: " + error);
        return false;
      }
    },
    
    markForEmail: function(rowIndices) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet) {
          return false;
        }
        
        for (var i = 0; i < rowIndices.length; i++) {
          cvSheet.getRange(rowIndices[i], CV_COL.CHECKBOX + 1).setValue(true);
        }
        
        Logger.log("âœ… Marked " + rowIndices.length + " CVs for email");
        return true;
        
      } catch (error) {
        Logger.log("âŒ Error marking for email: " + error);
        return false;
      }
    },
    
    getRecentActivity: function(days) {
      days = days || 7;
      
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet || cvSheet.getLastRow() <= 1) {
          return [];
        }
        
        var lastRow = cvSheet.getLastRow();
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        
        var cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        
        var activities = [];
        
        for (var i = 0; i < data.length; i++) {
          var receivedDate = data[i][CV_COL.NGAY_NHAN];
          
          if (receivedDate && new Date(receivedDate) >= cutoffDate) {
            activities.push({
              date: receivedDate,
              type: "CV Received",
              name: data[i][CV_COL.HO_TEN],
              position: data[i][CV_COL.VI_TRI],
              status: data[i][CV_COL.TINH_TRANG]
            });
          }
          
          var interviewDate = data[i][CV_COL.NGAY_PV];
          if (interviewDate && new Date(interviewDate) >= cutoffDate) {
            activities.push({
              date: interviewDate,
              type: "Interview",
              name: data[i][CV_COL.HO_TEN],
              position: data[i][CV_COL.VI_TRI],
              status: data[i][CV_COL.KET_QUA_PV]
            });
          }
          
          var offerDate = data[i][CV_COL.NGAY_GUI_OFFER];
          if (offerDate && new Date(offerDate) >= cutoffDate) {
            activities.push({
              date: offerDate,
              type: "Offer Sent",
              name: data[i][CV_COL.HO_TEN],
              position: data[i][CV_COL.VI_TRI],
              status: data[i][CV_COL.NHAN_OFFER]
            });
          }
        }
        
        activities.sort(function(a, b) {
          return new Date(b.date) - new Date(a.date);
        });
        
        return activities.slice(0, 20);
        
      } catch (error) {
        Logger.log("âŒ Error getting recent activity: " + error);
        return [];
      }
    },
    
    exportToCSV: function(sheetName) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var sheet = ss.getSheetByName(sheetName);
        
        if (!sheet) {
          throw new Error("Sheet not found: " + sheetName);
        }
        
        var data = sheet.getDataRange().getValues();
        var csv = "";
        
        for (var i = 0; i < data.length; i++) {
          var row = data[i];
          var csvRow = [];
          
          for (var j = 0; j < row.length; j++) {
            var cell = row[j].toString().replace(/"/g, '""');
            csvRow.push('"' + cell + '"');
          }
          
          csv += csvRow.join(",") + "\n";
        }
        
        var blob = Utilities.newBlob(csv, "text/csv", sheetName + "_" + getCurrentDate() + ".csv");
        var file = DriveApp.createFile(blob);
        
        Logger.log("âœ… Exported to CSV: " + file.getUrl());
        return file.getUrl();
        
      } catch (error) {
        Logger.log("âŒ Error exporting to CSV: " + error);
        return null;
      }
    }
    
  };
  
})();

// âœ… THÃŠM CÃC GLOBAL FUNCTIONS (Ä‘ang thiáº¿u)
function openSidebar() {
  UIController.openSidebar();
}

function openEmailSidebar() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    
    if (!sheet) {
      SpreadsheetApp.getUi().alert('âŒ Lá»—i', 'KhÃ´ng tÃ¬m tháº¥y sheet "Tá»•ng há»£p CV"', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }
    
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      SpreadsheetApp.getUi().alert('â„¹ï¸ ThÃ´ng bÃ¡o', 'ChÆ°a cÃ³ CV nÃ o trong há»‡ thá»‘ng', SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }
    
    var checkboxes = sheet.getRange(2, CV_COL.CHECKBOX + 1, lastRow - 1, 1).getValues();
    var selectedCount = 0;
    for (var i = 0; i < checkboxes.length; i++) {
      if (checkboxes[i][0] === true) selectedCount++;
    }
    
    if (selectedCount === 0) {
      SpreadsheetApp.getUi().alert(
        'â„¹ï¸ ChÆ°a chá»n CV',
        'Vui lÃ²ng tick â˜‘ï¸ cá»™t "Gá»­i email" trong sheet Ä‘á»ƒ chá»n CV.\n\nSau Ä‘Ã³ cháº¡y láº¡i.',
        SpreadsheetApp.getUi().ButtonSet.OK
      );
      return;
    }
    
    var html = HtmlService.createHtmlOutputFromFile('email-detail-popup')
      .setWidth(700)
      .setHeight(600);
    
    SpreadsheetApp.getUi().showModalDialog(html, 'ðŸ“§ Gá»­i Email (' + selectedCount + ' CVs)');
    
  } catch (error) {
    SpreadsheetApp.getUi().alert('âŒ Lá»—i: ' + error, '', SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

function openSettings() {
  var html = HtmlService.createHtmlOutputFromFile('settings-dialog')
    .setWidth(500)
    .setHeight(400);
  
  SpreadsheetApp.getUi().showModalDialog(html, 'âš™ï¸ CÃ i Ä‘áº·t CV Scanner Pro');
}

// âœ… THÃŠM FUNCTION THIáº¾U cho email-detail-popup.html
function getPendingEmails() {
  try {
    return EmailService.getPendingEmails();
  } catch (error) {
    Logger.log("âŒ Error in getPendingEmails: " + error);
    return {};
  }
}

function getEmailConfirmData(selectedRows) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    
    var data = [];
    
    for (var i = 0; i < selectedRows.length; i++) {
      var rowIndex = selectedRows[i];
      var rowData = sheet.getRange(rowIndex, 1, 1, CV_TOTAL_COLUMNS).getValues()[0];
      
      data.push({
        rowIndex: rowIndex,
        name: rowData[CV_COL.HO_TEN],
        email: rowData[CV_COL.EMAIL],
        status: rowData[CV_COL.TINH_TRANG],
        preview: "Email " + rowData[CV_COL.TINH_TRANG] + " cho " + rowData[CV_COL.HO_TEN]
      });
    }
    
    return data;
    
  } catch (error) {
    Logger.log("âŒ Error getting email confirm data: " + error);
    return [];
  }
}

function sendSingleEmail(rowIndex) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    var rowData = sheet.getRange(rowIndex, 1, 1, CV_TOTAL_COLUMNS).getValues()[0];
    
    var candidate = {
      rowIndex: rowIndex,
      name: rowData[CV_COL.HO_TEN],
      email: rowData[CV_COL.EMAIL],
      status: rowData[CV_COL.TINH_TRANG],
      position: rowData[CV_COL.VI_TRI],
      interviewDate: rowData[CV_COL.NGAY_PV],
      interviewTime: rowData[CV_COL.GIO_PV],
      salary: rowData[CV_COL.LUONG_OFFER],
      company: rowData[CV_COL.TEN_CONG_TY] || "CÃ´ng ty"
    };
    
    var template = EmailService._getTemplateByStatus(candidate.status);
    return EmailService.sendEmail(candidate, template);
    
  } catch (error) {
    Logger.log("âŒ Error sending single email: " + error);
    return false;
  }
}

function getSystemInfo() {
  return {
    version: SYSTEM_INFO.VERSION,
    buildDate: SYSTEM_INFO.BUILD_DATE,
    sheetId: getSheetId()
  };
}

function getSettings() {
  return UIController.getSettings();
}

function saveSettings(settings) {
  return UIController.saveSettings(settings);
}

function getPendingEmailsSummary() {
  return UIController.getPendingEmailsSummary();
}

function sendBatchEmails(rowIndices) {
  return EmailService.sendBatchEmails(rowIndices);
}

function previewEmail(rowIndex) {
  return EmailService.previewEmail(rowIndex);
}

function testUIController() {
  Logger.log("ðŸ§ª Testing UI Controller...\n");
  
  var stats = UIController.getQuickStats();
  Logger.log("Quick Stats:");
  Logger.log(JSON.stringify(stats, null, 2));
  
  var emailSummary = UIController.getPendingEmailsSummary();
  Logger.log("\nPending Emails Summary:");
  Logger.log(JSON.stringify(emailSummary, null, 2));
  
  var priorityCalls = UIController.getPriorityCallsList(5);
  Logger.log("\nPriority Calls (Top 5):");
  Logger.log(JSON.stringify(priorityCalls, null, 2));
  
  var settings = UIController.getSettings();
  Logger.log("\nCurrent Settings:");
  Logger.log(JSON.stringify(settings, null, 2));
  
  var activity = UIController.getRecentActivity(7);
  Logger.log("\nRecent Activity (7 days):");
  Logger.log(JSON.stringify(activity.slice(0, 5), null, 2));
  
  Logger.log("\nâœ… UI Controller test completed!");
}
function openDashboard() {
  UIController.openDashboard();
}