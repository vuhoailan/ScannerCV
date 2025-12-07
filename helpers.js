var Helpers = (function() {
  
  return {
    
    formatCurrency: function(amount) {
      if (!amount || amount === 0) {
        return "0 VND";
      }
      
      var num = parseFloat(amount);
      
      if (isNaN(num)) {
        return amount.toString();
      }
      
      if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + " triệu VND";
      }
      
      return num.toLocaleString('vi-VN') + " VND";
    },
    
    formatDate: function(date, format) {
      if (!date) return "";
      
      try {
        var d = new Date(date);
        
        if (isNaN(d.getTime())) {
          return date.toString();
        }
        
        format = format || "dd/MM/yyyy";
        
        return Utilities.formatDate(d, "Asia/Ho_Chi_Minh", format);
        
      } catch (error) {
        Logger.log("❌ Error formatting date: " + error);
        return date.toString();
      }
    },
    
    calculateDays: function(startDate, endDate) {
      if (!startDate || !endDate) return 0;
      
      try {
        var start = new Date(startDate);
        var end = new Date(endDate);
        
        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
          return 0;
        }
        
        var diff = Math.abs(end - start);
        var days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        
        return days;
        
      } catch (error) {
        Logger.log("❌ Error calculating days: " + error);
        return 0;
      }
    },
    
    getStatusColor: function(status) {
      if (!status) return "#ffffff";
      
      var statusLower = status.toLowerCase();
      
      var colorMap = {
        "mới nhận": "#e3f2fd",
        "đang xem xét": "#fff3e0",
        "đạt sơ tuyển": "#e8f5e9",
        "hẹn phỏng vấn": "#e1f5fe",
        "đã phỏng vấn": "#f3e5f5",
        "pass phỏng vấn": "#c8e6c9",
        "fail phỏng vấn": "#ffcdd2",
        "gửi offer": "#c5cae9",
        "nhận offer": "#a5d6a7",
        "từ chối offer": "#ef9a9a",
        "onboarding": "#81c784",
        "đã tuyển": "#66bb6a",
        "từ chối": "#e57373",
        "lưu talent pool": "#b39ddb",
        "không phù hợp": "#ef5350"
      };
      
      for (var key in colorMap) {
        if (statusLower.indexOf(key) > -1) {
          return colorMap[key];
        }
      }
      
      return "#f5f5f5";
    },
    
    // ========================================
    // ✅ NEW: AI SCORE COLOR FUNCTIONS
    // ========================================
    
    /**
     * Get AI Score color for dashboard visualization
     * @param {number} score - AI Score (0-100)
     * @return {string} Hex color code
     */
    getAIScoreColor: function(score) {
      score = parseFloat(score) || 0;
      
      if (score >= 90) return "#f9a825"; // Very High - Gold
      if (score >= 80) return "#388e3c"; // High - Green
      if (score >= 61) return "#1976d2"; // Medium - Blue
      if (score >= 41) return "#f57c00"; // Low - Orange
      return "#d32f2f"; // Very Low - Red
    },
    
    /**
     * Get AI Score background color for dashboard cells
     * @param {number} score - AI Score (0-100)
     * @return {string} Hex color code (lighter shade)
     */
    getAIScoreBackgroundColor: function(score) {
      score = parseFloat(score) || 0;
      
      if (score >= 90) return "#fff9c4"; // Very High - Light Gold
      if (score >= 80) return "#c8e6c9"; // High - Light Green
      if (score >= 61) return "#bbdefb"; // Medium - Light Blue
      if (score >= 41) return "#ffe0b2"; // Low - Light Orange
      return "#ffcdd2"; // Very Low - Light Red
    },
    
    /**
     * Get AI Score tier label
     * @param {number} score - AI Score (0-100)
     * @return {string} Tier label (Vietnamese)
     */
    getAIScoreTier: function(score) {
      score = parseFloat(score) || 0;
      
      if (score >= 90) return "Rất cao";
      if (score >= 80) return "Cao";
      if (score >= 61) return "Trung bình";
      if (score >= 41) return "Thấp";
      return "Rất thấp";
    },
    
    /**
     * Format AI Score with color and tier
     * @param {number} score - AI Score (0-100)
     * @return {object} {score, color, bgColor, tier}
     */
    formatAIScore: function(score) {
      score = parseFloat(score) || 0;
      
      return {
        score: score,
        color: this.getAIScoreColor(score),
        bgColor: this.getAIScoreBackgroundColor(score),
        tier: this.getAIScoreTier(score)
      };
    },
    
    // ========================================
    // POWER BI STYLE GRADIENT COLORS
    // ========================================
    
    /**
     * Get Power BI style gradient colors for KPI cards
     * @param {string} type - Card type (primary, success, warning, danger, info, purple)
     * @return {string} CSS gradient string
     */
    getPowerBIGradient: function(type) {
      var gradients = {
        primary: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        success: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
        warning: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
        danger: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
        info: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
        purple: "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
        teal: "linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)",
        blue: "linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)",
        orange: "linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)",
        pink: "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)"
      };
      
      return gradients[type] || gradients.primary;
    },
    
    /**
     * Get solid color for Power BI cards (fallback)
     * @param {string} type - Card type
     * @return {string} Hex color code
     */
    getPowerBISolidColor: function(type) {
      var colors = {
        primary: "#667eea",
        success: "#11998e",
        warning: "#f093fb",
        danger: "#fa709a",
        info: "#4facfe",
        purple: "#a8edea",
        teal: "#d299c2",
        blue: "#89f7fe",
        orange: "#fddb92",
        pink: "#ffecd2"
      };
      
      return colors[type] || colors.primary;
    },
    
    // ========================================
    // EXISTING HELPER FUNCTIONS
    // ========================================
    
    generateUniqueId: function(prefix) {
      prefix = prefix || "ID";
      var uuid = Utilities.getUuid();
      var shortId = uuid.substring(0, 8).toUpperCase();
      return prefix + "_" + shortId;
    },
    
    cleanPhoneNumber: function(phone) {
      if (!phone) return "";
      
      var cleaned = phone.toString().replace(/[\s\-\(\)]/g, "");
      
      if (cleaned.startsWith("+84")) {
        cleaned = "0" + cleaned.substring(3);
      } else if (cleaned.startsWith("84")) {
        cleaned = "0" + cleaned.substring(2);
      }
      
      if (!/^0\d{9,10}$/.test(cleaned)) {
        return phone;
      }
      
      return cleaned;
    },
    
    formatPhoneNumber: function(phone) {
      var cleaned = this.cleanPhoneNumber(phone);
      
      if (cleaned.length === 10) {
        return cleaned.substring(0, 4) + " " + cleaned.substring(4, 7) + " " + cleaned.substring(7);
      } else if (cleaned.length === 11) {
        return cleaned.substring(0, 4) + " " + cleaned.substring(4, 8) + " " + cleaned.substring(8);
      }
      
      return cleaned;
    },
    
    capitalizeWords: function(text) {
      if (!text) return "";
      
      return text.split(/\s+/).map(function(word) {
        if (word.length === 0) return word;
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }).join(" ");
    },
    
    truncateText: function(text, maxLength) {
      if (!text) return "";
      
      maxLength = maxLength || 100;
      
      if (text.length <= maxLength) {
        return text;
      }
      
      return text.substring(0, maxLength - 3) + "...";
    },
    
    parseVietnameseDate: function(dateStr) {
      if (!dateStr) return null;
      
      try {
        var parts = dateStr.toString().split("/");
        
        if (parts.length === 3) {
          var day = parseInt(parts[0]);
          var month = parseInt(parts[1]) - 1;
          var year = parseInt(parts[2]);
          
          return new Date(year, month, day);
        }
        
        return new Date(dateStr);
        
      } catch (error) {
        Logger.log("❌ Error parsing date: " + error);
        return null;
      }
    },
    
    getWeekNumber: function(date) {
      var d = new Date(date);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + 4 - (d.getDay() || 7));
      var yearStart = new Date(d.getFullYear(), 0, 1);
      var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
      return weekNo;
    },
    
    getMonthName: function(month) {
      var months = [
        "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4",
        "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8",
        "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
      ];
      
      return months[month] || "";
    },
    
    isValidEmail: function(email) {
      if (!email) return false;
      
      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    },
    
    extractEmailDomain: function(email) {
      if (!this.isValidEmail(email)) return "";
      
      var parts = email.split("@");
      return parts[1] || "";
    },
    
    compareVersions: function(v1, v2) {
      var parts1 = v1.split(".").map(function(x) { return parseInt(x); });
      var parts2 = v2.split(".").map(function(x) { return parseInt(x); });
      
      for (var i = 0; i < Math.max(parts1.length, parts2.length); i++) {
        var p1 = parts1[i] || 0;
        var p2 = parts2[i] || 0;
        
        if (p1 > p2) return 1;
        if (p1 < p2) return -1;
      }
      
      return 0;
    },
    
    arrayToObject: function(array, keyField, valueField) {
      var obj = {};
      
      for (var i = 0; i < array.length; i++) {
        var key = array[i][keyField];
        var value = valueField ? array[i][valueField] : array[i];
        obj[key] = value;
      }
      
      return obj;
    },
    
    groupByField: function(array, field) {
      var groups = {};
      
      for (var i = 0; i < array.length; i++) {
        var item = array[i];
        var key = item[field];
        
        if (!groups[key]) {
          groups[key] = [];
        }
        
        groups[key].push(item);
      }
      
      return groups;
    },
    
    removeDuplicates: function(array, keyField) {
      var seen = {};
      var result = [];
      
      for (var i = 0; i < array.length; i++) {
        var item = array[i];
        var key = keyField ? item[keyField] : item;
        
        if (!seen[key]) {
          seen[key] = true;
          result.push(item);
        }
      }
      
      return result;
    },
    
    sortByField: function(array, field, ascending) {
      ascending = ascending !== false;
      
      return array.sort(function(a, b) {
        var valA = a[field];
        var valB = b[field];
        
        if (valA < valB) return ascending ? -1 : 1;
        if (valA > valB) return ascending ? 1 : -1;
        return 0;
      });
    },
    
    generateRandomColor: function() {
      var letters = '0123456789ABCDEF';
      var color = '#';
      for (var i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
      }
      return color;
    },
    
    hexToRgb: function(hex) {
      var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : null;
    },
    
    rgbToHex: function(r, g, b) {
      return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    },
    
    sleep: function(milliseconds) {
      Utilities.sleep(milliseconds);
    },
    
    retry: function(fn, maxRetries, delay) {
      maxRetries = maxRetries || 3;
      delay = delay || 1000;
      
      for (var i = 0; i < maxRetries; i++) {
        try {
          return fn();
        } catch (error) {
          if (i === maxRetries - 1) {
            throw error;
          }
          Logger.log("⚠️ Retry " + (i + 1) + "/" + maxRetries + ": " + error);
          Utilities.sleep(delay * (i + 1));
        }
      }
    },
    
    chunk: function(array, size) {
      var chunks = [];
      for (var i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
      }
      return chunks;
    },
    
    flatten: function(array) {
      var result = [];
      
      for (var i = 0; i < array.length; i++) {
        if (Array.isArray(array[i])) {
          result = result.concat(this.flatten(array[i]));
        } else {
          result.push(array[i]);
        }
      }
      
      return result;
    },
    
    objectToQueryString: function(obj) {
      var parts = [];
      
      for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
          parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(obj[key]));
        }
      }
      
      return parts.join("&");
    },
    
    deepClone: function(obj) {
      return JSON.parse(JSON.stringify(obj));
    },
    
    merge: function(obj1, obj2) {
      var result = this.deepClone(obj1);
      
      for (var key in obj2) {
        if (obj2.hasOwnProperty(key)) {
          result[key] = obj2[key];
        }
      }
      
      return result;
    }
    
  };
  
})();

// ========================================
// TEST FUNCTIONS
// ========================================

function testHelpers() {
  Logger.log("🧪 Testing Helpers...\n");
  
  Logger.log("formatCurrency(25000000): " + Helpers.formatCurrency(25000000));
  Logger.log("formatCurrency(3500000): " + Helpers.formatCurrency(3500000));
  
  Logger.log("\nformatDate(new Date()): " + Helpers.formatDate(new Date()));
  Logger.log("formatDate(new Date(), 'yyyy-MM-dd'): " + Helpers.formatDate(new Date(), 'yyyy-MM-dd'));
  
  var date1 = new Date("2025-01-01");
  var date2 = new Date("2025-01-29");
  Logger.log("\ncalculateDays(2025-01-01, 2025-01-29): " + Helpers.calculateDays(date1, date2));
  
  Logger.log("\ngetStatusColor('Đã tuyển'): " + Helpers.getStatusColor("Đã tuyển"));
  Logger.log("getStatusColor('Từ chối'): " + Helpers.getStatusColor("Từ chối"));
  
  // ✅ Test AI Score functions
  Logger.log("\n🎯 AI Score Functions:");
  var testScores = [25, 50, 70, 85, 95];
  
  for (var i = 0; i < testScores.length; i++) {
    var score = testScores[i];
    var formatted = Helpers.formatAIScore(score);
    
    Logger.log("\nScore " + score + ":");
    Logger.log("  - Tier: " + formatted.tier);
    Logger.log("  - Color: " + formatted.color);
    Logger.log("  - BG Color: " + formatted.bgColor);
  }
  
  Logger.log("\n🎨 Power BI Gradients:");
  Logger.log("Primary: " + Helpers.getPowerBIGradient("primary"));
  Logger.log("Success: " + Helpers.getPowerBIGradient("success"));
  Logger.log("Warning: " + Helpers.getPowerBIGradient("warning"));
  
  Logger.log("\ngenerateUniqueId('CV'): " + Helpers.generateUniqueId("CV"));
  Logger.log("generateUniqueId('APP'): " + Helpers.generateUniqueId("APP"));
  
  Logger.log("\ncleanPhoneNumber('+84912345678'): " + Helpers.cleanPhoneNumber("+84912345678"));
  Logger.log("formatPhoneNumber('0912345678'): " + Helpers.formatPhoneNumber("0912345678"));
  
  Logger.log("\ncapitalizeWords('nguyễn văn a'): " + Helpers.capitalizeWords("nguyễn văn a"));
  
  Logger.log("\ntruncateText('This is a very long text...', 20): " + Helpers.truncateText("This is a very long text that should be truncated", 20));
  
  Logger.log("\nisValidEmail('test@example.com'): " + Helpers.isValidEmail("test@example.com"));
  Logger.log("isValidEmail('invalid-email'): " + Helpers.isValidEmail("invalid-email"));
  
  Logger.log("\n✅ Helpers test completed!");
}