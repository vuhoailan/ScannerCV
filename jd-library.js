var JDLibraryService = (function() {
  
  var jdCache = {};
  
  return {
    
    loadAll: function() {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var jdSheet = ss.getSheetByName(SHEET_NAMES.JD_LIBRARY);
        
        if (!jdSheet || jdSheet.getLastRow() <= 1) {
          Logger.log("⚠️ JD Library is empty");
          return;
        }
        
        var lastRow = jdSheet.getLastRow();
        var data = jdSheet.getRange(2, 1, lastRow - 1, 4).getValues();
        
        jdCache = {};
        
        for (var i = 0; i < data.length; i++) {
          var code = data[i][0];  // Mã vị trí
          var position = data[i][1];  // Tên vị trí
          var department = data[i][2];  // Phòng ban
          var jd = data[i][3];  // JD content
          
          if (code && jd) {
            jdCache[code] = {
              code: code,
              position: position,
              department: department,
              jd: jd
            };
          }
        }
        
        Logger.log("✅ Loaded " + Object.keys(jdCache).length + " JDs");
        
      } catch (error) {
        Logger.log("❌ Error loading JD Library: " + error);
      }
    },
    
    getByCode: function(code) {
      if (!code) return null;
      return jdCache[code] || null;
    },
    
    getAll: function() {
      return jdCache;
    },
    
    addJD: function(code, position, department, jd) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var jdSheet = ss.getSheetByName(SHEET_NAMES.JD_LIBRARY);
        
        if (!jdSheet) {
          jdSheet = this._createJDSheet(ss);
        }
        
        jdSheet.appendRow([code, position, department, jd]);
        
        jdCache[code] = {
          code: code,
          position: position,
          department: department,
          jd: jd
        };
        
        Logger.log("✅ Added JD: " + code);
        return true;
        
      } catch (error) {
        Logger.log("❌ Error adding JD: " + error);
        return false;
      }
    },
    
    _createJDSheet: function(ss) {
      var sheet = ss.insertSheet(SHEET_NAMES.JD_LIBRARY);
      
      var headers = ["Mã vị trí", "Tên vị trí", "Phòng ban", "JD Content"];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground("#fbbc04")
        .setFontColor("white");
      
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 120);
      sheet.setColumnWidth(2, 150);
      sheet.setColumnWidth(3, 120);
      sheet.setColumnWidth(4, 400);
      
      Logger.log("✅ Created JD Library sheet");
      return sheet;
    }
    
  };
  
})();

function testJDLibrary() {
  Logger.log("🧪 Testing JD Library Service...\n");
  
  // Test 1: Create sheet nếu chưa có
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var jdSheet = ss.getSheetByName(SHEET_NAMES.JD_LIBRARY);
  
  if (!jdSheet) {
    Logger.log("Creating JD Library sheet...");
    jdSheet = JDLibraryService._createJDSheet(ss);
  }
  
  // Test 2: Add sample JD
  var sampleJD = `
VỊ TRÍ: Sales Executive

YÊU CẦU:
- 1-3 năm kinh nghiệm sales B2B
- Tiếng Anh giao tiếp tốt
- Kỹ năng đàm phán, thuyết trình
- Sử dụng thành thạo Excel, CRM
- Có kinh nghiệm quản lý team là lợi thế

TRÁCH NHIỆM:
- Tìm kiếm và phát triển khách hàng mới
- Chăm sóc và duy trì mối quan hệ với khách hàng hiện tại
- Đạt target doanh số hàng tháng/quý
- Lập báo cáo và phân tích dữ liệu sales
- Phối hợp với các phòng ban khác

QUYỀN LỢI:
- Lương cơ bản + thưởng doanh số hấp dẫn
- Bảo hiểm xã hội đầy đủ
- Môi trường làm việc chuyên nghiệp
- Cơ hội thăng tiến rõ ràng
`;
  
  JDLibraryService.addJD("SALES_001", "Sales Executive", "Kinh doanh", sampleJD);
  
  // Test 3: Load all JDs
  JDLibraryService.loadAll();
  
  // Test 4: Get JD by code
  var jd = JDLibraryService.getByCode("SALES_001");
  Logger.log("\nRetrieved JD:");
  Logger.log(JSON.stringify(jd, null, 2));
  
  Logger.log("\n✅ JD Library test completed!");
}