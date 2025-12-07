var TalentPoolService = (function() {
  
  return {
    
    deduplicateCV: function(email, cvData) {
      try {
        if (!email || !cvData) {
          return null;
        }
        
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var poolSheet = this._ensureTalentPoolSheet(ss);
        
        var existingRow = this._findCVByEmail(poolSheet, email);
        
        if (existingRow > 0) {
          this._updateExistingCV(poolSheet, existingRow, cvData);
          Logger.log("✅ Updated existing CV in Talent Pool: " + email);
          return existingRow;
        } else {
          var newRow = this._addNewCV(poolSheet, cvData);
          Logger.log("✅ Added new CV to Talent Pool: " + email);
          return newRow;
        }
        
      } catch (error) {
        Logger.log("❌ Error deduplicating CV: " + error);
        return null;
      }
    },
    
    addApplicationHistory: function(cvId, jobData) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var historySheet = this._ensureApplicationHistorySheet(ss);
        
        var appId = "APP_" + Utilities.getUuid().substring(0, 8);
        
        var row = [
          appId,
          cvId,
          jobData.position || "",
          jobData.department || "",
          jobData.appliedDate || getCurrentDate(),
          jobData.status || "Mới nhận",
          jobData.score || 0,
          jobData.hired ? "Có" : "Không",
          jobData.reason || "",
          getCurrentDateTime()
        ];
        
        historySheet.appendRow(row);
        Logger.log("✅ Added application history: " + appId);
        return appId;
        
      } catch (error) {
        Logger.log("❌ Error adding application history: " + error);
        return null;
      }
    },
    
    searchTalentPool: function(filters) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var poolSheet = ss.getSheetByName(SHEET_NAMES.TALENT_POOL);
        
        if (!poolSheet || poolSheet.getLastRow() <= 1) {
          return [];
        }
        
        var lastRow = poolSheet.getLastRow();
        var data = poolSheet.getRange(2, 1, lastRow - 1, 10).getValues();
        
        var results = [];
        
        for (var i = 0; i < data.length; i++) {
          var row = data[i];
          var match = true;
          
          if (filters.keyword) {
            var keyword = filters.keyword.toLowerCase();
            var searchText = (row[1] + " " + row[5] + " " + row[8]).toLowerCase();
            if (searchText.indexOf(keyword) === -1) {
              match = false;
            }
          }
          
          if (filters.minScore && row[4] < filters.minScore) {
            match = false;
          }
          
          if (filters.maxScore && row[4] > filters.maxScore) {
            match = false;
          }
          
          if (filters.tags && filters.tags.length > 0) {
            var cvTags = (row[8] || "").toLowerCase();
            var hasTag = false;
            for (var j = 0; j < filters.tags.length; j++) {
              if (cvTags.indexOf(filters.tags[j].toLowerCase()) > -1) {
                hasTag = true;
                break;
              }
            }
            if (!hasTag) {
              match = false;
            }
          }
          
          if (filters.status && row[9] !== filters.status) {
            match = false;
          }
          
          if (match) {
            results.push({
              cvId: row[0],
              name: row[1],
              email: row[2],
              phone: row[3],
              avgScore: row[4],
              skills: row[5],
              experience: row[6],
              education: row[7],
              tags: row[8],
              status: row[9],
              rowIndex: i + 2
            });
          }
        }
        
        results.sort(function(a, b) {
          return b.avgScore - a.avgScore;
        });
        
        var maxResults = TALENT_POOL_CONFIG.MAX_SEARCH_RESULTS;
        return results.slice(0, maxResults);
        
      } catch (error) {
        Logger.log("❌ Error searching talent pool: " + error);
        return [];
      }
    },
    
    autoTag: function(cvData) {
      var tags = [];
      
      if (cvData.experience) {
        var exp = cvData.experience.toLowerCase();
        if (exp.indexOf("junior") > -1 || exp.indexOf("fresher") > -1) {
          tags.push("junior");
        } else if (exp.indexOf("senior") > -1) {
          tags.push("senior");
        } else if (exp.indexOf("mid") > -1 || exp.indexOf("middle") > -1) {
          tags.push("mid-level");
        }
      }
      
      if (cvData.skills) {
        var skills = cvData.skills.toLowerCase();
        
        if (skills.indexOf("b2b") > -1) tags.push("B2B");
        if (skills.indexOf("b2c") > -1) tags.push("B2C");
        if (skills.indexOf("remote") > -1) tags.push("remote");
        if (skills.indexOf("leader") > -1 || skills.indexOf("manager") > -1) tags.push("leadership");
        
        if (skills.indexOf("javascript") > -1 || skills.indexOf("react") > -1 || skills.indexOf("node") > -1) {
          tags.push("tech");
        }
        
        if (skills.indexOf("sales") > -1 || skills.indexOf("business") > -1) {
          tags.push("sales");
        }
      }
      
      if (cvData.aiScore >= 80) {
        tags.push("potential");
      } else if (cvData.aiScore >= 60) {
        tags.push("qualified");
      }
      
      if (cvData.mustCall) {
        tags.push("hot-candidate");
      }
      
      return tags;
    },
    
    getApplicationHistory: function(cvId) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var historySheet = ss.getSheetByName(SHEET_NAMES.APPLICATION_HISTORY);
        
        if (!historySheet || historySheet.getLastRow() <= 1) {
          return [];
        }
        
        var lastRow = historySheet.getLastRow();
        var data = historySheet.getRange(2, 1, lastRow - 1, 10).getValues();
        
        var history = [];
        
        for (var i = 0; i < data.length; i++) {
          if (data[i][1] === cvId) {
            history.push({
              appId: data[i][0],
              position: data[i][2],
              department: data[i][3],
              appliedDate: data[i][4],
              status: data[i][5],
              score: data[i][6],
              hired: data[i][7],
              reason: data[i][8],
              lastUpdate: data[i][9]
            });
          }
        }
        
        history.sort(function(a, b) {
          return new Date(b.appliedDate) - new Date(a.appliedDate);
        });
        
        return history;
        
      } catch (error) {
        Logger.log("❌ Error getting application history: " + error);
        return [];
      }
    },
    
    updateTags: function(cvId, newTags) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var poolSheet = ss.getSheetByName(SHEET_NAMES.TALENT_POOL);
        
        if (!poolSheet) return false;
        
        var lastRow = poolSheet.getLastRow();
        var data = poolSheet.getRange(2, 1, lastRow - 1, 1).getValues();
        
        for (var i = 0; i < data.length; i++) {
          if (data[i][0] === cvId) {
            var rowIndex = i + 2;
            poolSheet.getRange(rowIndex, 9).setValue(newTags.join(", "));
            Logger.log("✅ Updated tags for CV: " + cvId);
            return true;
          }
        }
        
        return false;
        
      } catch (error) {
        Logger.log("❌ Error updating tags: " + error);
        return false;
      }
    },
    
    _ensureTalentPoolSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.TALENT_POOL);
      
      if (!sheet) {
        sheet = ss.insertSheet(SHEET_NAMES.TALENT_POOL);
        
        var headers = [
          "CV ID", "Họ tên", "Email", "Điện thoại", "Điểm TB",
          "Kỹ năng", "Kinh nghiệm", "Học vấn", "Tags", "Trạng thái"
        ];
        
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length)
          .setFontWeight("bold")
          .setBackground("#1a73e8")
          .setFontColor("white");
        
        sheet.setFrozenRows(1);
        sheet.setColumnWidths(1, headers.length, 120);
        
        Logger.log("✅ Created Talent Pool sheet");
      }
      
      return sheet;
    },
    
    _ensureApplicationHistorySheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.APPLICATION_HISTORY);
      
      if (!sheet) {
        sheet = ss.insertSheet(SHEET_NAMES.APPLICATION_HISTORY);
        
        var headers = [
          "Application ID", "CV ID", "Vị trí", "Phòng ban", "Ngày ứng tuyển",
          "Trạng thái", "Điểm", "Đã tuyển?", "Lý do", "Cập nhật"
        ];
        
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length)
          .setFontWeight("bold")
          .setBackground("#34a853")
          .setFontColor("white");
        
        sheet.setFrozenRows(1);
        sheet.setColumnWidths(1, headers.length, 120);
        
        Logger.log("✅ Created Application History sheet");
      }
      
      return sheet;
    },
    
    _findCVByEmail: function(sheet, email) {
      try {
        var lastRow = sheet.getLastRow();
        if (lastRow <= 1) return -1;
        
        var emails = sheet.getRange(2, 3, lastRow - 1, 1).getValues();
        
        for (var i = 0; i < emails.length; i++) {
          if (emails[i][0] && emails[i][0].toString().toLowerCase() === email.toLowerCase()) {
            return i + 2;
          }
        }
        
        return -1;
        
      } catch (error) {
        Logger.log("❌ Error finding CV by email: " + error);
        return -1;
      }
    },
    
    _updateExistingCV: function(sheet, rowIndex, cvData) {
      try {
        var existingData = sheet.getRange(rowIndex, 1, 1, 10).getValues()[0];
        
        var currentAvgScore = existingData[4] || 0;
        var newAvgScore = cvData.aiScore || 0;
        var updatedAvgScore = Math.round((currentAvgScore + newAvgScore) / 2);
        
        var currentSkills = existingData[5] || "";
        var newSkills = cvData.skills || "";
        var mergedSkills = this._mergeSkills(currentSkills, newSkills);
        
        var currentTags = existingData[8] || "";
        var autoTags = this.autoTag(cvData);
        var mergedTags = this._mergeTags(currentTags, autoTags);
        
        sheet.getRange(rowIndex, 2).setValue(cvData.name || existingData[1]);
        sheet.getRange(rowIndex, 4).setValue(cvData.phone || existingData[3]);
        sheet.getRange(rowIndex, 5).setValue(updatedAvgScore);
        sheet.getRange(rowIndex, 6).setValue(mergedSkills);
        sheet.getRange(rowIndex, 7).setValue(cvData.experience || existingData[6]);
        sheet.getRange(rowIndex, 8).setValue(cvData.education || existingData[7]);
        sheet.getRange(rowIndex, 9).setValue(mergedTags);
        sheet.getRange(rowIndex, 10).setValue("Active");
        
      } catch (error) {
        Logger.log("❌ Error updating existing CV: " + error);
      }
    },
    
    _addNewCV: function(sheet, cvData) {
      try {
        var cvId = "CV_" + Utilities.getUuid().substring(0, 8);
        
        var autoTags = this.autoTag(cvData);
        
        var row = [
          cvId,
          cvData.name || "",
          cvData.email || "",
          cvData.phone || "",
          cvData.aiScore || 0,
          cvData.skills || "",
          cvData.experience || "",
          cvData.education || "",
          autoTags.join(", "),
          "Active"
        ];
        
        sheet.appendRow(row);
        return cvId;
        
      } catch (error) {
        Logger.log("❌ Error adding new CV: " + error);
        return null;
      }
    },
    
    _mergeSkills: function(current, newSkills) {
      if (!current) return newSkills;
      if (!newSkills) return current;
      
      var currentArray = current.split(",").map(function(s) { return s.trim(); });
      var newArray = newSkills.split(",").map(function(s) { return s.trim(); });
      
      for (var i = 0; i < newArray.length; i++) {
        if (currentArray.indexOf(newArray[i]) === -1) {
          currentArray.push(newArray[i]);
        }
      }
      
      return currentArray.join(", ");
    },
    
    _mergeTags: function(current, newTags) {
      if (!current) return newTags.join(", ");
      if (!newTags || newTags.length === 0) return current;
      
      var currentArray = current.split(",").map(function(s) { return s.trim(); });
      
      for (var i = 0; i < newTags.length; i++) {
        if (currentArray.indexOf(newTags[i]) === -1) {
          currentArray.push(newTags[i]);
        }
      }
      
      return currentArray.join(", ");
    },
    
    syncFromCVDatabase: function() {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet || cvSheet.getLastRow() <= 1) {
          Logger.log("⚠️ No CV data to sync");
          return 0;
        }
        
        var lastRow = cvSheet.getLastRow();
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        
        var synced = 0;
        
        for (var i = 0; i < data.length; i++) {
          var email = data[i][CV_COL.EMAIL];
          
          if (!email) continue;
          
          var cvData = {
            name: data[i][CV_COL.HO_TEN],
            email: email,
            phone: data[i][CV_COL.DIEN_THOAI],
            aiScore: data[i][CV_COL.AI_SCORE] || 0,
            skills: "",
            experience: "",
            education: data[i][CV_COL.HOC_VAN],
            mustCall: data[i][CV_COL.NEN_GOI] === "Có"
          };
          
          var cvId = this.deduplicateCV(email, cvData);
          
          if (cvId) {
            var jobData = {
              position: data[i][CV_COL.VI_TRI],
              department: data[i][CV_COL.PHONG_BAN],
              appliedDate: data[i][CV_COL.NGAY_NHAN],
              status: data[i][CV_COL.TINH_TRANG],
              score: data[i][CV_COL.AI_SCORE] || 0,
              hired: data[i][CV_COL.TINH_TRANG] === "Đã tuyển"
            };
            
            this.addApplicationHistory(cvId, jobData);
            synced++;
          }
        }
        
        Logger.log("✅ Synced " + synced + " CVs to Talent Pool");
        return synced;
        
      } catch (error) {
        Logger.log("❌ Error syncing to Talent Pool: " + error);
        return 0;
      }
    }
    
  };
  
})();

function syncTalentPool() {
  var ui = SpreadsheetApp.getUi();
  
  var response = ui.alert(
    'Đồng bộ Talent Pool',
    'Bạn có muốn đồng bộ tất cả CV từ "Tổng hợp CV" vào Talent Pool?',
    ui.ButtonSet.YES_NO
  );
  
  if (response == ui.Button.YES) {
    var count = TalentPoolService.syncFromCVDatabase();
    
    ui.alert(
      '✅ Hoàn tất!',
      'Đã đồng bộ ' + count + ' CVs vào Talent Pool.',
      ui.ButtonSet.OK
    );
  }
}

function testTalentPoolService() {
  Logger.log("🧪 Testing Talent Pool Service...\n");
  
  var testCV = {
    name: "Nguyễn Test A",
    email: "test@example.com",
    phone: "0912345678",
    aiScore: 85,
    skills: "JavaScript, React, Node.js",
    experience: "3 năm kinh nghiệm",
    education: "Đại học",
    mustCall: true
  };
  
  var cvId = TalentPoolService.deduplicateCV(testCV.email, testCV);
  Logger.log("CV ID: " + cvId);
  
  var tags = TalentPoolService.autoTag(testCV);
  Logger.log("Auto Tags: " + tags.join(", "));
  
  var jobData = {
    position: "Senior Developer",
    department: "Engineering",
    status: "Đã phỏng vấn",
    score: 85
  };
  
  var appId = TalentPoolService.addApplicationHistory(cvId, jobData);
  Logger.log("Application ID: " + appId);
  
  var history = TalentPoolService.getApplicationHistory(cvId);
  Logger.log("Application History:");
  Logger.log(JSON.stringify(history, null, 2));
  
  Logger.log("\n✅ Talent Pool Service test completed!");
}