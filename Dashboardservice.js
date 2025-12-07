var DashboardService = (function() {
  
  return {
    
    getDashboardData: function(filters) {
      try {
        Logger.log("📊 getDashboardData called with filters: " + JSON.stringify(filters));
        
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet) {
          Logger.log("❌ CV sheet not found");
          return this._getEmptyData();
        }
        
        var lastRow = cvSheet.getLastRow();
        if (lastRow <= 1) {
          Logger.log("❌ No data in sheet");
          return this._getEmptyData();
        }
        
        Logger.log("✅ Found " + (lastRow - 1) + " rows");
        
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        
        var seenEmails = {};
        var uniqueCVs = [];
        
        for (var i = 0; i < data.length; i++) {
          var email = data[i][CV_COL.EMAIL];
          if (!email || email.toString().trim() === "") continue;
          
          if (!seenEmails[email]) {
            seenEmails[email] = true;
            uniqueCVs.push(data[i]);
          }
        }
        
        Logger.log("✅ Unique CVs: " + uniqueCVs.length);
        
        var filteredCVs = this._applyFilters(uniqueCVs, filters);
        
        Logger.log("✅ After filters: " + filteredCVs.length);
        
        var counts = {
          totalCV: filteredCVs.length,
          newCV: 0,
          screening: 0,
          interviewed: 0,
          passedInterview: 0,
          offered: 0,
          hired: 0,
          interviewShow: 0,
          interviewTotal: 0
        };
        
        var timeToHire = [];
        var aiScores = [];
        var sources = {};
        var dailyData = {};
        var topCandidates = [];
        
        var now = new Date();
        var thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        
        for (var i = 0; i < filteredCVs.length; i++) {
          var cv = filteredCVs[i];
          var status = cv[CV_COL.TINH_TRANG] || "";
          var statusLower = status.toLowerCase();
          var source = cv[CV_COL.NGUON_CV] || "Không rõ";
          var receivedDate = cv[CV_COL.NGAY_NHAN];
          var aiScore = parseFloat(cv[CV_COL.AI_SCORE]) || 0;
          
          if (!sources[source]) {
            sources[source] = 0;
          }
          sources[source]++;
          
          if (receivedDate) {
            try {
              var date = new Date(receivedDate);
              if (date >= thirtyDaysAgo) {
                var dateKey = Utilities.formatDate(date, Session.getScriptTimeZone(), "dd/MM");
                dailyData[dateKey] = (dailyData[dateKey] || 0) + 1;
              }
            } catch (e) {}
          }
          
          if (aiScore > 0) {
            aiScores.push(aiScore);
            topCandidates.push({
              name: cv[CV_COL.HO_TEN] || "N/A",
              position: cv[CV_COL.VI_TRI] || "N/A",
              score: aiScore.toFixed(1),
              status: status
            });
          }
          
          if (statusLower === "mới nhận" || statusLower.indexOf("mới") > -1) {
            counts.newCV++;
          }
          
          if (statusLower.indexOf("đạt") > -1 || statusLower.indexOf("sàng lọc") > -1 ||
              statusLower.indexOf("phỏng vấn") > -1 || statusLower.indexOf("pv") > -1 ||
              statusLower.indexOf("pass") > -1 || statusLower.indexOf("offer") > -1 ||
              statusLower.indexOf("tuyển") > -1) {
            counts.screening++;
          }
          
          if (statusLower.indexOf("phỏng vấn") > -1 || statusLower.indexOf("pv") > -1 ||
              statusLower.indexOf("pass") > -1 || statusLower.indexOf("fail") > -1 ||
              statusLower.indexOf("offer") > -1 || statusLower.indexOf("tuyển") > -1) {
            counts.interviewed++;
            
            var attendance = cv[CV_COL.CO_DEN_PV];
            if (attendance) {
              counts.interviewTotal++;
              if (attendance === "Có" || attendance === "có") {
                counts.interviewShow++;
              }
            }
          }
          
          if (statusLower.indexOf("pass") > -1 || statusLower.indexOf("đạt") > -1 ||
              statusLower.indexOf("offer") > -1 || statusLower.indexOf("tuyển") > -1) {
            counts.passedInterview++;
          }
          
          if (statusLower.indexOf("offer") > -1 || statusLower.indexOf("tuyển") > -1) {
            counts.offered++;
          }
          
          if (statusLower.indexOf("tuyển") > -1 || statusLower.indexOf("onboard") > -1) {
            counts.hired++;
            
            var startDate = cv[CV_COL.NGAY_OB_THUC_TE] || cv[CV_COL.NGAY_OB_DU_KIEN];
            if (receivedDate && startDate) {
              try {
                var days = Math.floor((new Date(startDate) - new Date(receivedDate)) / (1000 * 60 * 60 * 24));
                if (days >= 0 && days <= 180) {
                  timeToHire.push(days);
                }
              } catch (e) {}
            }
          }
        }
        
        var screeningRate = counts.totalCV > 0 ? 
          ((counts.screening / counts.totalCV) * 100).toFixed(1) : "0.0";
        var interviewRate = counts.totalCV > 0 ? 
          ((counts.interviewed / counts.totalCV) * 100).toFixed(1) : "0.0";
        var passRate = counts.interviewed > 0 ? 
          ((counts.passedInterview / counts.interviewed) * 100).toFixed(1) : "0.0";
        var offerRate = counts.totalCV > 0 ? 
          ((counts.offered / counts.totalCV) * 100).toFixed(1) : "0.0";
        var hireRate = counts.totalCV > 0 ? 
          ((counts.hired / counts.totalCV) * 100).toFixed(1) : "0.0";
        var offerAcceptance = counts.offered > 0 ? 
          ((counts.hired / counts.offered) * 100).toFixed(1) : "0.0";
        var showRate = counts.interviewTotal > 0 ? 
          ((counts.interviewShow / counts.interviewTotal) * 100).toFixed(1) : "0.0";
        
        var avgTimeToHire = 0;
        if (timeToHire.length > 0) {
          var sum = timeToHire.reduce(function(a, b) { return a + b; }, 0);
          avgTimeToHire = Math.round(sum / timeToHire.length);
        }
        
        var avgAIScore = "0.0";
        if (aiScores.length > 0) {
          var sum = aiScores.reduce(function(a, b) { return a + b; }, 0);
          avgAIScore = (sum / aiScores.length).toFixed(1);
        }
        
        var costPerHire = counts.hired > 0 ? 
          Math.round(counts.totalCV * 50 / counts.hired) : 0;
        
        var sourceArray = [];
        for (var src in sources) {
          sourceArray.push({
            name: src,
            count: sources[src]
          });
        }
        sourceArray.sort(function(a, b) { return b.count - a.count; });
        
        topCandidates.sort(function(a, b) { 
          return parseFloat(b.score) - parseFloat(a.score); 
        });
        topCandidates = topCandidates.slice(0, 10);
        
        var trendArray = [];
        for (var key in dailyData) {
          trendArray.push({
            date: key,
            count: dailyData[key]
          });
        }
        
        // ✅ NEW: Time Comparison (MoM, QoQ)
        var timeComparison = this._calculateTimeComparison(uniqueCVs);
        
        // ✅ NEW: Source ROI Analysis
        var sourceROI = this._calculateSourceROI(filteredCVs, sourceArray);
        
        // ✅ NEW: Recruiter Performance
        var recruiterPerformance = this._calculateRecruiterPerformance(filteredCVs);
        
        // ✅ NEW: Position Analysis
        var positionAnalysis = this._calculatePositionAnalysis(filteredCVs);
        
        // ✅ NEW: Drop-off Analysis
        var dropoffAnalysis = this._calculateDropoffAnalysis(counts);
        
        var result = {
          kpis: {
            totalCV: counts.totalCV,
            newCV: counts.newCV,
            screening: counts.screening,
            interviewed: counts.interviewed,
            passedInterview: counts.passedInterview,
            offered: counts.offered,
            hired: counts.hired,
            screeningRate: screeningRate,
            interviewRate: interviewRate,
            passRate: passRate,
            offerRate: offerRate,
            hireRate: hireRate,
            avgTimeToHire: avgTimeToHire,
            offerAcceptance: offerAcceptance,
            showRate: showRate,
            avgAIScore: avgAIScore,
            costPerHire: costPerHire
          },
          sources: sourceArray,
          topCandidates: topCandidates,
          trend: trendArray,
          timeComparison: timeComparison,
          sourceROI: sourceROI,
          recruiterPerformance: recruiterPerformance,
          positionAnalysis: positionAnalysis,
          dropoffAnalysis: dropoffAnalysis
        };
        
        Logger.log("✅ Result: " + JSON.stringify(result.kpis));
        
        return result;
        
      } catch (error) {
        Logger.log("❌ Error: " + error);
        Logger.log(error.stack);
        throw error;
      }
    },
    
    _applyFilters: function(data, filters) {
      if (!filters || Object.keys(filters).length === 0) {
        return data;
      }
      
      var filtered = data;
      
      if (filters.startDate && filters.endDate) {
        filtered = filtered.filter(function(cv) {
          var cvDate = cv[CV_COL.NGAY_NHAN];
          if (!cvDate) return false;
          try {
            var date = new Date(cvDate);
            var start = new Date(filters.startDate);
            var end = new Date(filters.endDate);
            return date >= start && date <= end;
          } catch (e) {
            return false;
          }
        });
      }
      
      if (filters.positions && filters.positions.length > 0) {
        filtered = filtered.filter(function(cv) {
          return filters.positions.indexOf(cv[CV_COL.VI_TRI]) > -1;
        });
      }
      
      if (filters.sources && filters.sources.length > 0) {
        filtered = filtered.filter(function(cv) {
          return filters.sources.indexOf(cv[CV_COL.NGUON_CV]) > -1;
        });
      }
      
      if (filters.departments && filters.departments.length > 0) {
        filtered = filtered.filter(function(cv) {
          return filters.departments.indexOf(cv[CV_COL.PHONG_BAN]) > -1;
        });
      }
      
      if (filters.recruiters && filters.recruiters.length > 0) {
        filtered = filtered.filter(function(cv) {
          return filters.recruiters.indexOf(cv[CV_COL.NGUOI_PV]) > -1;
        });
      }
      
      return filtered;
    },
    
    getFilterOptions: function() {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet || cvSheet.getLastRow() <= 1) {
          return {
            positions: [],
            sources: [],
            departments: [],
            recruiters: []
          };
        }
        
        var lastRow = cvSheet.getLastRow();
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        
        var positions = {};
        var sources = {};
        var departments = {};
        var recruiters = {};
        
        for (var i = 0; i < data.length; i++) {
          var position = data[i][CV_COL.VI_TRI];
          var source = data[i][CV_COL.NGUON_CV];
          var department = data[i][CV_COL.PHONG_BAN];
          var recruiter = data[i][CV_COL.NGUOI_PV];
          
          if (position) positions[position] = true;
          if (source) sources[source] = true;
          if (department) departments[department] = true;
          if (recruiter && recruiter !== "N/A" && recruiter !== "") {
            recruiters[recruiter] = true;
          }
        }
        
        return {
          positions: Object.keys(positions).sort(),
          sources: Object.keys(sources).sort(),
          departments: Object.keys(departments).sort(),
          recruiters: Object.keys(recruiters).sort()
        };
        
      } catch (error) {
        Logger.log("❌ Error getFilterOptions: " + error);
        return {
          positions: [],
          sources: [],
          departments: [],
          recruiters: []
        };
      }
    },
    
    _getEmptyData: function() {
      return {
        kpis: {
          totalCV: 0,
          newCV: 0,
          screening: 0,
          interviewed: 0,
          passedInterview: 0,
          offered: 0,
          hired: 0,
          screeningRate: "0.0",
          interviewRate: "0.0",
          passRate: "0.0",
          offerRate: "0.0",
          hireRate: "0.0",
          avgTimeToHire: 0,
          offerAcceptance: "0.0",
          showRate: "0.0",
          avgAIScore: "0.0",
          costPerHire: 0
        },
        sources: [],
        topCandidates: [],
        trend: [],
        timeComparison: { mom: {}, qoq: {} },
        sourceROI: [],
        recruiterPerformance: [],
        positionAnalysis: [],
        dropoffAnalysis: []
      };
    },
    
    // ✅ NEW: Calculate Time Comparison (MoM, QoQ)
    _calculateTimeComparison: function(cvs) {
      var now = new Date();
      var currentMonth = now.getMonth();
      var currentYear = now.getFullYear();
      
      // Current period
      var currentMonthStart = new Date(currentYear, currentMonth, 1);
      var currentMonthEnd = new Date(currentYear, currentMonth + 1, 0);
      
      // Last month
      var lastMonthStart = new Date(currentYear, currentMonth - 1, 1);
      var lastMonthEnd = new Date(currentYear, currentMonth, 0);
      
      // Current quarter
      var currentQuarter = Math.floor(currentMonth / 3);
      var currentQuarterStart = new Date(currentYear, currentQuarter * 3, 1);
      var currentQuarterEnd = new Date(currentYear, (currentQuarter + 1) * 3, 0);
      
      // Last quarter
      var lastQuarterStart = new Date(currentYear, (currentQuarter - 1) * 3, 1);
      var lastQuarterEnd = new Date(currentYear, currentQuarter * 3, 0);
      
      var currentMonthData = this._countByPeriod(cvs, currentMonthStart, currentMonthEnd);
      var lastMonthData = this._countByPeriod(cvs, lastMonthStart, lastMonthEnd);
      var currentQuarterData = this._countByPeriod(cvs, currentQuarterStart, currentQuarterEnd);
      var lastQuarterData = this._countByPeriod(cvs, lastQuarterStart, lastQuarterEnd);
      
      return {
        mom: {
          current: currentMonthData,
          previous: lastMonthData,
          growth: this._calculateGrowth(lastMonthData.totalCV, currentMonthData.totalCV)
        },
        qoq: {
          current: currentQuarterData,
          previous: lastQuarterData,
          growth: this._calculateGrowth(lastQuarterData.totalCV, currentQuarterData.totalCV)
        }
      };
    },
    
    _countByPeriod: function(cvs, startDate, endDate) {
      var counts = {
        totalCV: 0,
        screening: 0,
        interviewed: 0,
        offered: 0,
        hired: 0
      };
      
      for (var i = 0; i < cvs.length; i++) {
        var receivedDate = cvs[i][CV_COL.NGAY_NHAN];
        if (!receivedDate) continue;
        
        try {
          var date = new Date(receivedDate);
          if (date >= startDate && date <= endDate) {
            counts.totalCV++;
            
            var status = (cvs[i][CV_COL.TINH_TRANG] || "").toLowerCase();
            
            if (status.indexOf("đạt") > -1 || status.indexOf("sàng lọc") > -1 ||
                status.indexOf("phỏng vấn") > -1 || status.indexOf("pass") > -1 ||
                status.indexOf("offer") > -1 || status.indexOf("tuyển") > -1) {
              counts.screening++;
            }
            
            if (status.indexOf("phỏng vấn") > -1 || status.indexOf("pass") > -1 ||
                status.indexOf("fail") > -1 || status.indexOf("offer") > -1 ||
                status.indexOf("tuyển") > -1) {
              counts.interviewed++;
            }
            
            if (status.indexOf("offer") > -1 || status.indexOf("tuyển") > -1) {
              counts.offered++;
            }
            
            if (status.indexOf("tuyển") > -1 || status.indexOf("onboard") > -1) {
              counts.hired++;
            }
          }
        } catch (e) {}
      }
      
      return counts;
    },
    
    _calculateGrowth: function(previous, current) {
      if (previous === 0) return current > 0 ? 100 : 0;
      return (((current - previous) / previous) * 100).toFixed(1);
    },
    
    // ✅ NEW: Calculate Source ROI
    _calculateSourceROI: function(cvs, sourceArray) {
      var roi = [];
      
      for (var i = 0; i < sourceArray.length; i++) {
        var sourceName = sourceArray[i].name;
        var sourceCVs = cvs.filter(function(cv) {
          return cv[CV_COL.NGUON_CV] === sourceName;
        });
        
        var hired = 0;
        var avgScore = 0;
        var scores = [];
        
        for (var j = 0; j < sourceCVs.length; j++) {
          var status = (sourceCVs[j][CV_COL.TINH_TRANG] || "").toLowerCase();
          if (status.indexOf("tuyển") > -1 || status.indexOf("onboard") > -1) {
            hired++;
          }
          
          var score = parseFloat(sourceCVs[j][CV_COL.AI_SCORE]) || 0;
          if (score > 0) {
            scores.push(score);
          }
        }
        
        if (scores.length > 0) {
          var sum = scores.reduce(function(a, b) { return a + b; }, 0);
          avgScore = (sum / scores.length).toFixed(1);
        }
        
        var costPerCV = 50; // Giả định chi phí mỗi CV
        var totalCost = sourceArray[i].count * costPerCV;
        var costPerHire = hired > 0 ? Math.round(totalCost / hired) : 0;
        var hireRate = sourceArray[i].count > 0 ? 
          ((hired / sourceArray[i].count) * 100).toFixed(1) : "0.0";
        
        roi.push({
          source: sourceName,
          totalCV: sourceArray[i].count,
          hired: hired,
          hireRate: hireRate,
          avgScore: avgScore,
          costPerHire: costPerHire,
          quality: avgScore >= 70 ? "Cao" : avgScore >= 50 ? "Trung bình" : "Thấp"
        });
      }
      
      roi.sort(function(a, b) { return b.hired - a.hired; });
      
      return roi;
    },
    
    // ✅ NEW: Calculate Recruiter Performance
    _calculateRecruiterPerformance: function(cvs) {
      var recruiters = {};
      
      for (var i = 0; i < cvs.length; i++) {
        var recruiter = cvs[i][CV_COL.NGUOI_PV];
        if (!recruiter || recruiter === "N/A" || recruiter === "") continue;
        
        if (!recruiters[recruiter]) {
          recruiters[recruiter] = {
            totalCV: 0,
            screening: 0,
            interviewed: 0,
            offered: 0,
            hired: 0
          };
        }
        
        recruiters[recruiter].totalCV++;
        
        var status = (cvs[i][CV_COL.TINH_TRANG] || "").toLowerCase();
        
        if (status.indexOf("đạt") > -1 || status.indexOf("sàng lọc") > -1 ||
            status.indexOf("phỏng vấn") > -1 || status.indexOf("pass") > -1 ||
            status.indexOf("offer") > -1 || status.indexOf("tuyển") > -1) {
          recruiters[recruiter].screening++;
        }
        
        if (status.indexOf("phỏng vấn") > -1 || status.indexOf("pass") > -1 ||
            status.indexOf("fail") > -1 || status.indexOf("offer") > -1 ||
            status.indexOf("tuyển") > -1) {
          recruiters[recruiter].interviewed++;
        }
        
        if (status.indexOf("offer") > -1 || status.indexOf("tuyển") > -1) {
          recruiters[recruiter].offered++;
        }
        
        if (status.indexOf("tuyển") > -1 || status.indexOf("onboard") > -1) {
          recruiters[recruiter].hired++;
        }
      }
      
      var performance = [];
      for (var name in recruiters) {
        var data = recruiters[name];
        var hireRate = data.totalCV > 0 ? 
          ((data.hired / data.totalCV) * 100).toFixed(1) : "0.0";
        var screeningRate = data.totalCV > 0 ? 
          ((data.screening / data.totalCV) * 100).toFixed(1) : "0.0";
        
        performance.push({
          recruiter: name,
          totalCV: data.totalCV,
          screening: data.screening,
          interviewed: data.interviewed,
          offered: data.offered,
          hired: data.hired,
          hireRate: hireRate,
          screeningRate: screeningRate
        });
      }
      
      performance.sort(function(a, b) { return b.hired - a.hired; });
      
      return performance.slice(0, 10);
    },
    
    // ✅ NEW: Calculate Position Analysis
    _calculatePositionAnalysis: function(cvs) {
      var positions = {};
      
      for (var i = 0; i < cvs.length; i++) {
        var position = cvs[i][CV_COL.VI_TRI];
        if (!position) continue;
        
        if (!positions[position]) {
          positions[position] = {
            totalCV: 0,
            screening: 0,
            interviewed: 0,
            offered: 0,
            hired: 0
          };
        }
        
        positions[position].totalCV++;
        
        var status = (cvs[i][CV_COL.TINH_TRANG] || "").toLowerCase();
        
        if (status.indexOf("đạt") > -1 || status.indexOf("sàng lọc") > -1 ||
            status.indexOf("phỏng vấn") > -1 || status.indexOf("pass") > -1 ||
            status.indexOf("offer") > -1 || status.indexOf("tuyển") > -1) {
          positions[position].screening++;
        }
        
        if (status.indexOf("phỏng vấn") > -1 || status.indexOf("pass") > -1 ||
            status.indexOf("fail") > -1 || status.indexOf("offer") > -1 ||
            status.indexOf("tuyển") > -1) {
          positions[position].interviewed++;
        }
        
        if (status.indexOf("offer") > -1 || status.indexOf("tuyển") > -1) {
          positions[position].offered++;
        }
        
        if (status.indexOf("tuyển") > -1 || status.indexOf("onboard") > -1) {
          positions[position].hired++;
        }
      }
      
      var analysis = [];
      for (var name in positions) {
        var data = positions[name];
        var hireRate = data.totalCV > 0 ? 
          ((data.hired / data.totalCV) * 100).toFixed(1) : "0.0";
        var conversionRate = data.interviewed > 0 ? 
          ((data.hired / data.interviewed) * 100).toFixed(1) : "0.0";
        
        analysis.push({
          position: name,
          totalCV: data.totalCV,
          screening: data.screening,
          interviewed: data.interviewed,
          offered: data.offered,
          hired: data.hired,
          hireRate: hireRate,
          conversionRate: conversionRate
        });
      }
      
      analysis.sort(function(a, b) { return b.totalCV - a.totalCV; });
      
      return analysis;
    },
    
    // ✅ NEW: Calculate Drop-off Analysis
    _calculateDropoffAnalysis: function(counts) {
      var stages = [
        { name: "Tổng CV", count: counts.totalCV },
        { name: "Sàng lọc", count: counts.screening },
        { name: "Phỏng vấn", count: counts.interviewed },
        { name: "Pass PV", count: counts.passedInterview },
        { name: "Offer", count: counts.offered },
        { name: "Tuyển", count: counts.hired }
      ];
      
      var dropoff = [];
      
      for (var i = 0; i < stages.length - 1; i++) {
        var current = stages[i];
        var next = stages[i + 1];
        
        var dropCount = current.count - next.count;
        var dropRate = current.count > 0 ? 
          ((dropCount / current.count) * 100).toFixed(1) : "0.0";
        
        dropoff.push({
          stage: current.name + " → " + next.name,
          dropped: dropCount,
          dropRate: dropRate,
          remaining: next.count
        });
      }
      
      return dropoff;
    },
    
    clearCache: function() {
      SpreadsheetApp.getActiveSpreadsheet().toast("Dashboard không sử dụng cache", "ℹ️ Thông báo", 2);
    }
    
  };
  
})();

// Global wrapper functions
function getDashboardData(filters) {
  return DashboardService.getDashboardData(filters);
}

function getFilterOptions() {
  return DashboardService.getFilterOptions();
}

function clearDashboardCache() {
  DashboardService.clearCache();
}