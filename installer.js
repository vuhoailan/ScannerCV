var Installer = (function() {
  
  return {
    
    setupNewInstallation: function() {
      try {
        Logger.log("🚀 Starting CV Scanner Pro Installation...\n");
        
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var ui = SpreadsheetApp.getUi();
        
        var response = ui.alert(
          '🚀 Cài đặt CV Scanner Pro',
          'Bạn có muốn cài đặt CV Scanner Pro?\n\n' +
          'Hệ thống sẽ tạo các sheet sau:\n' +
          '• Tổng hợp CV (44 cột)\n' +
          '• Email Template\n' +
          '• Cấu hình folder\n' +
          '• JD Library\n' +
          '• CV Database (Talent Pool)\n' +
          '• Application History\n' +
          '• Dashboard\n' +
          '• System Logs\n\n' +
          'Quá trình này mất khoảng 30 giây.',
          ui.ButtonSet.YES_NO
        );
        
        if (response !== ui.Button.YES) {
          Logger.log("❌ Installation cancelled by user");
          return false;
        }
        
        Logger.log("📋 Step 1: Creating sheets...");
        this._createCVDatabaseSheet(ss);
        this._createEmailTemplatesSheet(ss);
        this._createConfigSheet(ss);
        this._createJDLibrarySheet(ss);
        this._createTalentPoolSheet(ss);
        this._createApplicationHistorySheet(ss);
        this._createDashboardSheet(ss);
        this._createSystemLogsSheet(ss);
        this._createWelcomeSheet(ss);
        
        Logger.log("📋 Step 2: Setting up formatting...");
        this._setupFormatting(ss);
        
        Logger.log("📋 Step 3: Setting up triggers...");
        this._setupTriggers();
        
        Logger.log("📋 Step 4: Initializing settings...");
        this._initializeSettings();
        
        Logger.log("✅ Installation completed successfully!\n");
        
        ui.alert(
          '✅ Cài đặt thành công!',
          'CV Scanner Pro đã được cài đặt thành công!\n\n' +
          'Tiếp theo:\n' +
          '1. Vào menu "CV Scanner Pro" > "⚙️ Cài đặt"\n' +
          '2. Nhập Gemini API Key\n' +
          '3. Vào sheet "Cấu hình folder" để thêm folder chứa CV\n' +
          '4. Chạy "⚡ Quét CV" để bắt đầu\n\n' +
          'Chúc bạn tuyển dụng hiệu quả! 🎉',
          ui.ButtonSet.OK
        );
        
        return true;
        
      } catch (error) {
        Logger.log("❌ Installation failed: " + error);
        ErrorHandler.handle(error, "setupNewInstallation", true);
        return false;
      }
    },
    
    // ========================================
    // 🎨 NEW: Email Templates Sheet
    // ========================================
    
    _createEmailTemplatesSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.EMAIL_TEMPLATE);
      
      if (sheet) {
        Logger.log("  ⚠️ Email Template sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.EMAIL_TEMPLATE);
      
      // Headers
      var headers = [
        "Template Type",
        "Subject",
        "Body Text (Plain)",
        "Custom HTML (Optional)"
      ];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.PRIMARY)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER);
      
      // Column widths
      sheet.setColumnWidth(1, 180);
      sheet.setColumnWidth(2, 300);
      sheet.setColumnWidth(3, 400);
      sheet.setColumnWidth(4, 200);
      
      sheet.setFrozenRows(1);
      
      // Sample templates
      var sampleTemplates = [
        [
          "NEW_CV",
          "Cảm ơn bạn đã ứng tuyển vị trí {{position}}",
          "Chào {{name}},\n\nCảm ơn bạn đã ứng tuyển vị trí {{position}} tại {{company}}.\n\nChúng tôi đã nhận được hồ sơ của bạn và đang trong quá trình xem xét. Chúng tôi sẽ liên hệ lại với bạn trong thời gian sớm nhất.\n\nTrân trọng,\n{{company}} - Phòng Nhân sự",
          ""
        ],
        [
          "INTERVIEW_INVITE",
          "🎯 Thư mời phỏng vấn - Vị trí {{position}}",
          "Chào {{name}},\n\nChúng tôi rất vui mừng thông báo hồ sơ của bạn đã được chọn cho vòng phỏng vấn.\n\nThông tin:\n- Ngày: {{interviewDate}}\n- Giờ: {{interviewTime}}\n- Người phỏng vấn: {{recruiterName}}\n\nVui lòng xác nhận tham dự.\n\nChúc bạn thành công!",
          ""
        ],
        [
          "OFFER_LETTER",
          "🎉 Thư chào việc - Vị trí {{position}}",
          "Chào {{name}},\n\nChúc mừng! Chúng tôi rất vui mừng gửi đến bạn lời đề nghị làm việc cho vị trí {{position}}.\n\nMức lương: {{salary}}\nNgày bắt đầu: {{startDate}}\n\nVui lòng xác nhận trước {{confirmDeadline}}.\n\nTrân trọng,\n{{company}}",
          ""
        ],
        [
          "REJECTION",
          "Kết quả tuyển dụng - Vị trí {{position}}",
          "Chào {{name}},\n\nCảm ơn bạn đã dành thời gian tham gia quy trình tuyển dụng.\n\nSau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng chúng tôi quyết định không tiếp tục với hồ sơ của bạn cho vị trí này.\n\nChúng tôi sẽ lưu hồ sơ của bạn và sẽ liên hệ khi có cơ hội phù hợp.\n\nChúc bạn thành công!",
          ""
        ]
      ];
      
      sheet.getRange(2, 1, sampleTemplates.length, 4).setValues(sampleTemplates);
      
      // Style sample rows
      for (var i = 0; i < sampleTemplates.length; i++) {
        var rowNum = i + 2;
        sheet.getRange(rowNum, 1, 1, 4)
          .setBackground(COLOR_SCHEME.GRAY_50)
          .setBorder(true, true, true, true, false, false, COLOR_SCHEME.GRAY_300, SpreadsheetApp.BorderStyle.SOLID);
        
        // Template type column - bold
        sheet.getRange(rowNum, 1)
          .setFontWeight("bold")
          .setBackground(COLOR_SCHEME.BG_BLUE);
      }
      
      // Add instructions
      sheet.getRange("A" + (sampleTemplates.length + 3)).setValue("📝 HƯỚNG DẪN SỬ DỤNG:");
      sheet.getRange("A" + (sampleTemplates.length + 3))
        .setFontWeight("bold")
        .setFontSize(12)
        .setFontColor(COLOR_SCHEME.PRIMARY);
      
      var instructions = [
        "• Template Type: Chọn loại email (NEW_CV, INTERVIEW_INVITE, OFFER_LETTER, REJECTION...)",
        "• Subject: Tiêu đề email - Có thể dùng {{position}}, {{company}}, {{name}}",
        "• Body Text: Nội dung email dạng plain text - Hệ thống sẽ tự động format đẹp",
        "• Custom HTML: (Tùy chọn) Nếu bạn muốn tự design HTML hoàn toàn",
        "",
        "🔑 BIẾN SỬ DỤNG ĐƯỢC:",
        "{{name}} - Tên ứng viên",
        "{{position}} - Vị trí ứng tuyển",
        "{{company}} - Tên công ty",
        "{{interviewDate}} - Ngày phỏng vấn",
        "{{interviewTime}} - Giờ phỏng vấn",
        "{{salary}} - Mức lương",
        "{{startDate}} - Ngày bắt đầu",
        "{{confirmDeadline}} - Hạn xác nhận"
      ];
      
      for (var i = 0; i < instructions.length; i++) {
        sheet.getRange(sampleTemplates.length + 4 + i, 1).setValue(instructions[i]);
      }
      
      sheet.getRange(sampleTemplates.length + 4, 1, instructions.length, 1)
        .setFontSize(9)
        .setFontColor(COLOR_SCHEME.GRAY_600)
        .setWrap(true);
      
      Logger.log("  ✅ Created Email Template sheet with samples");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: CV Database Sheet
    // ========================================
    
    _createCVDatabaseSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
      
      if (sheet) {
        Logger.log("  ⚠️ CV Database sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.CV_DATABASE);
      
      var headers = [
        "Link CV", "Thời gian xử lý", "Vị trí ứng tuyển", "Phòng ban",
        "Họ tên ứng viên", "Email", "Số điện thoại", "Giới tính",
        "Ngày sinh", "Địa chỉ", "Tỉnh/Thành phố", "Trình độ học vấn",
        "Mức lương mong muốn", "Nguồn CV", "Ngày nhận CV", "Tình trạng CV",
        "☑️ Gửi email", "Email đã gửi", "Tên công ty", "Tên NTD", "AI Score",
        "Ngày PV", "Giờ PV", "Có đến PV", "Người PV", "Kết quả PV", "Điểm", "Ghi chú PV",
        "Ngày gửi Offer", "Lương Offer", "Nhận Offer", "Lý do từ chối",
        "Ngày OB dự kiến", "Ngày OB thực tế", "Tình trạng OB", "Lý do không OB", "Ghi chú chung",
        "AI - Điểm mạnh", "AI - Điểm yếu", "AI - Red flags", "AI - Tóm tắt",
        "Nên gọi?", "Độ ưu tiên gọi", "Tags"
      ];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      
      // Header styling with gradient effect
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.PRIMARY)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER)
        .setBorder(true, true, true, true, false, false, "white", SpreadsheetApp.BorderStyle.SOLID);
      
      // Column groups với visual separators
      // Group 1: Info cơ bản (1-4) - Blue
      sheet.getRange(1, 1, 1, 4).setBackground(COLOR_SCHEME.PRIMARY);
      
      // Group 2: Thông tin cá nhân (5-14) - Teal
      sheet.getRange(1, 5, 1, 10).setBackground(COLOR_SCHEME.TEAL);
      
      // Group 3: Trạng thái CV (15-20) - Purple
      sheet.getRange(1, 15, 1, 6).setBackground(COLOR_SCHEME.PURPLE);
      
      // Group 4: AI Score (21) - Warning
      sheet.getRange(1, 21, 1, 1).setBackground(COLOR_SCHEME.WARNING);
      
      // Group 5: Phỏng vấn (22-28) - Success
      sheet.getRange(1, 22, 1, 7).setBackground(COLOR_SCHEME.SUCCESS);
      
      // Group 6: Offer & Onboarding (29-36) - Orange
      sheet.getRange(1, 29, 1, 8).setBackground("#f97316");
      
      // Group 7: AI Analysis (37-41) - Info
      sheet.getRange(1, 37, 1, 5).setBackground(COLOR_SCHEME.INFO);
      
      // Group 8: Actions (42-44) - Gray
      sheet.getRange(1, 42, 1, 3).setBackground(COLOR_SCHEME.GRAY_600);
      
      sheet.setFrozenRows(1);
      sheet.setFrozenColumns(5); // Freeze thông tin cơ bản
      
      // Set column widths
      sheet.setColumnWidth(1, 100);  // Link CV
      sheet.setColumnWidth(2, 100);  // Thời gian
      sheet.setColumnWidth(3, 150);  // Vị trí
      sheet.setColumnWidth(4, 120);  // Phòng ban
      sheet.setColumnWidth(5, 150);  // Họ tên
      sheet.setColumnWidth(6, 180);  // Email
      sheet.setColumnWidth(7, 120);  // Phone
      sheet.setColumnWidth(21, 80);  // AI Score
      sheet.setColumnWidth(37, 250); // AI Điểm mạnh
      sheet.setColumnWidth(38, 250); // AI Điểm yếu
      sheet.setColumnWidth(39, 250); // AI Red flags
      sheet.setColumnWidth(40, 300); // AI Tóm tắt
      
      // Default widths for others
      for (var i = 8; i <= headers.length; i++) {
        if (i !== 21 && i !== 37 && i !== 38 && i !== 39 && i !== 40) {
          sheet.setColumnWidth(i, UI_CONFIG.COL_WIDTH.NORMAL);
        }
      }
      
      Logger.log("  ✅ Created CV Database sheet with " + headers.length + " columns and modern design");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: Config Sheet
    // ========================================
    
    _createConfigSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
      
      if (sheet) {
        Logger.log("  ⚠️ Config sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.CONFIG);
      
      var headers = [
        "Tên folder", "Folder ID", "Vị trí ứng tuyển",
        "Phòng ban", "Nguồn CV", "Mã vị trí"
      ];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.SUCCESS)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER);
      
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 200);
      sheet.setColumnWidth(2, 300);
      sheet.setColumnWidth(3, 180);
      sheet.setColumnWidth(4, 150);
      sheet.setColumnWidth(5, 150);
      sheet.setColumnWidth(6, 120);
      
      // Example row with better styling
      var exampleRow = [
        "Ví dụ: CV Sales",
        "YOUR_FOLDER_ID_HERE",
        "Sales Executive",
        "Kinh doanh",
        "LinkedIn",
        "SALES_001"
      ];
      
      sheet.getRange(2, 1, 1, exampleRow.length).setValues([exampleRow]);
      sheet.getRange(2, 1, 1, exampleRow.length)
        .setFontStyle("italic")
        .setBackground(COLOR_SCHEME.BG_GREEN)
        .setFontColor(COLOR_SCHEME.GRAY_600)
        .setBorder(true, true, true, true, false, false, COLOR_SCHEME.SUCCESS, SpreadsheetApp.BorderStyle.DASHED);
      
      // Instructions
      sheet.getRange("A4").setValue("📝 HƯỚNG DẪN:");
      sheet.getRange("A4")
        .setFontWeight("bold")
        .setFontSize(12)
        .setFontColor(COLOR_SCHEME.SUCCESS);
      
      var instructions = [
        "1. Mở Google Drive, tìm folder chứa CV",
        "2. Click chuột phải > Chia sẻ > Sao chép liên kết",
        "3. Copy phần ID từ link (giữa /folders/ và ?)",
        "4. Dán vào cột 'Folder ID'",
        "",
        "⚡ Mỗi folder = 1 vị trí tuyển dụng"
      ];
      
      for (var i = 0; i < instructions.length; i++) {
        sheet.getRange(5 + i, 1, 1, 3)
          .merge()
          .setValue(instructions[i])
          .setFontSize(9)
          .setFontColor(COLOR_SCHEME.GRAY_600)
          .setWrap(true);
      }
      
      Logger.log("  ✅ Created Config sheet with modern design");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: JD Library Sheet
    // ========================================
    
    _createJDLibrarySheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.JD_LIBRARY);
      
      if (sheet) {
        Logger.log("  ⚠️ JD Library sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.JD_LIBRARY);
      
      var headers = ["Mã vị trí", "Tên vị trí", "Phòng ban", "JD Content"];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.WARNING)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER);
      
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 120);
      sheet.setColumnWidth(2, 180);
      sheet.setColumnWidth(3, 150);
      sheet.setColumnWidth(4, 600);
      
      // Sample JD with better formatting
      var sampleJD = "VỊ TRÍ: Sales Executive\n\nYÊU CẦU:\n• 1-3 năm kinh nghiệm sales B2B\n• Tiếng Anh giao tiếp tốt\n• Kỹ năng đàm phán, thuyết trình\n• Sử dụng thành thạo Excel, CRM\n\nTRÁCH NHIỆM:\n• Tìm kiếm khách hàng mới\n• Đạt target doanh số\n• Báo cáo định kỳ\n\nƯU ĐÃI:\n• Lương: 15-25 triệu + thưởng\n• Bảo hiểm đầy đủ\n• Đào tạo chuyên sâu";
      
      var sampleRow = [
        ["SALES_001", "Sales Executive", "Kinh doanh", sampleJD]
      ];
      
      sheet.getRange(2, 1, 1, 4).setValues(sampleRow);
      sheet.getRange(2, 1, 1, 4)
        .setBackground(COLOR_SCHEME.BG_YELLOW)
        .setBorder(true, true, true, true, false, false, COLOR_SCHEME.WARNING, SpreadsheetApp.BorderStyle.SOLID);
      
      sheet.getRange(2, 4)
        .setWrap(true)
        .setVerticalAlignment("top")
        .setFontFamily("Consolas");
      
      sheet.setRowHeight(2, 200);
      
      // Instructions
      sheet.getRange("A4").setValue("💡 MẸO:");
      sheet.getRange("A4")
        .setFontWeight("bold")
        .setFontSize(11)
        .setFontColor(COLOR_SCHEME.WARNING);
      
      sheet.getRange("A5")
        .setValue("JD càng chi tiết, AI matching càng chính xác! Nên có: Yêu cầu, Trách nhiệm, Kỹ năng, Kinh nghiệm.")
        .setFontSize(9)
        .setFontColor(COLOR_SCHEME.GRAY_600)
        .setWrap(true);
      
      sheet.setRowHeight(5, 40);
      
      Logger.log("  ✅ Created JD Library sheet with sample");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: Talent Pool Sheet
    // ========================================
    
    _createTalentPoolSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.TALENT_POOL);
      
      if (sheet) {
        Logger.log("  ⚠️ Talent Pool sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.TALENT_POOL);
      
      var headers = [
        "CV ID", "Họ tên", "Email", "Điện thoại", "Điểm TB",
        "Kỹ năng", "Kinh nghiệm", "Học vấn", "Tags", "Trạng thái"
      ];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.PURPLE)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER);
      
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 100);
      sheet.setColumnWidth(2, 150);
      sheet.setColumnWidth(3, 180);
      sheet.setColumnWidth(4, 120);
      sheet.setColumnWidth(5, 80);
      sheet.setColumnWidth(6, 250);
      sheet.setColumnWidth(7, 200);
      sheet.setColumnWidth(8, 150);
      sheet.setColumnWidth(9, 200);
      sheet.setColumnWidth(10, 120);
      
      Logger.log("  ✅ Created Talent Pool sheet with modern colors");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: Application History Sheet
    // ========================================
    
    _createApplicationHistorySheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.APPLICATION_HISTORY);
      
      if (sheet) {
        Logger.log("  ⚠️ Application History sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.APPLICATION_HISTORY);
      
      var headers = [
        "Application ID", "CV ID", "Vị trí", "Phòng ban", "Ngày ứng tuyển",
        "Trạng thái", "Điểm", "Đã tuyển?", "Lý do", "Cập nhật"
      ];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.INFO)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER);
      
      sheet.setFrozenRows(1);
      sheet.setColumnWidths(1, headers.length, 120);
      
      Logger.log("  ✅ Created Application History sheet");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: Dashboard Sheet
    // ========================================
    
    _createDashboardSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.DASHBOARD);
      
      if (sheet) {
        Logger.log("  ⚠️ Dashboard sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.DASHBOARD);
      
      // Title
      sheet.getRange("B2").setValue("📊 RECRUITMENT DASHBOARD");
      sheet.getRange("B2")
        .setFontSize(24)
        .setFontWeight("bold")
        .setFontColor(COLOR_SCHEME.PRIMARY);
      
      // Subtitle
      sheet.getRange("B3").setValue("Real-time Recruitment Analytics");
      sheet.getRange("B3")
        .setFontSize(12)
        .setFontColor(COLOR_SCHEME.GRAY_500);
      
      // Last updated
      sheet.getRange("B4").setValue("Cập nhật: Chưa có dữ liệu");
      sheet.getRange("B4")
        .setFontSize(10)
        .setFontColor(COLOR_SCHEME.GRAY_400)
        .setFontStyle("italic");
      
      // KPI Cards placeholders (will be filled by DashboardService)
      var kpiTitles = [
        ["📋 Tổng CV", "📧 CV Mới", "🎯 Phỏng vấn", "✅ Tuyển được"]
      ];
      
      sheet.getRange("B6:E6").setValues(kpiTitles);
      sheet.getRange("B6:E6")
        .setFontWeight("bold")
        .setFontSize(11)
        .setFontColor(COLOR_SCHEME.GRAY_700)
        .setHorizontalAlignment("center");
      
      // KPI Values (placeholders)
      var kpiValues = [
        ["0", "0", "0", "0"]
      ];
      
      sheet.getRange("B7:E7").setValues(kpiValues);
      sheet.getRange("B7:E7")
        .setFontSize(32)
        .setFontWeight("bold")
        .setFontColor(COLOR_SCHEME.PRIMARY)
        .setHorizontalAlignment("center");
      
      // Style KPI cards
      var colors = [COLOR_SCHEME.BG_BLUE, COLOR_SCHEME.BG_GREEN, COLOR_SCHEME.BG_YELLOW, "#dcfce7"];
      
      for (var i = 0; i < 4; i++) {
        var col = String.fromCharCode(66 + i); // B, C, D, E
        sheet.getRange(col + "6:" + col + "7")
          .setBackground(colors[i])
          .setBorder(true, true, true, true, false, false, COLOR_SCHEME.GRAY_300, SpreadsheetApp.BorderStyle.SOLID);
      }
      
      // Chart area placeholder
      sheet.getRange("B10").setValue("📈 CHARTS & TRENDS");
      sheet.getRange("B10")
        .setFontSize(14)
        .setFontWeight("bold")
        .setFontColor(COLOR_SCHEME.PRIMARY);
      
      sheet.getRange("B11").setValue("Biểu đồ sẽ được tạo tự động khi có dữ liệu...");
      sheet.getRange("B11")
        .setFontSize(10)
        .setFontColor(COLOR_SCHEME.GRAY_500)
        .setFontStyle("italic");
      
      // Set column widths
      sheet.setColumnWidth(1, 50);
      sheet.setColumnWidths(2, 4, 180);
      
      // Background
      sheet.getRange("A1:J50").setBackground(COLOR_SCHEME.GRAY_50);
      sheet.getRange("B2:E7").setBackground("white");
      
      Logger.log("  ✅ Created Dashboard sheet with modern KPI cards");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: System Logs Sheet
    // ========================================
    
    _createSystemLogsSheet: function(ss) {
      var sheet = ss.getSheetByName(SHEET_NAMES.SYSTEM_LOGS);
      
      if (sheet) {
        Logger.log("  ⚠️ System Logs sheet already exists");
        return sheet;
      }
      
      sheet = ss.insertSheet(SHEET_NAMES.SYSTEM_LOGS);
      
      var headers = [
        "Timestamp", "Level", "Context", "User Message",
        "Technical Message", "Stack Trace"
      ];
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold")
        .setBackground(COLOR_SCHEME.ERROR)
        .setFontColor("white")
        .setFontSize(UI_CONFIG.FONT_SIZE.HEADER);
      
      sheet.setFrozenRows(1);
      sheet.setColumnWidth(1, 150);
      sheet.setColumnWidth(2, 80);
      sheet.setColumnWidth(3, 120);
      sheet.setColumnWidth(4, 250);
      sheet.setColumnWidth(5, 300);
      sheet.setColumnWidth(6, 400);
      
      Logger.log("  ✅ Created System Logs sheet");
      return sheet;
    },
    
    // ========================================
    // 🎨 REDESIGNED: Welcome Sheet
    // ========================================
    
    _createWelcomeSheet: function(ss) {
      var sheet = ss.getSheetByName("HƯỚNG DẪN");
      
      if (sheet) {
        ss.deleteSheet(sheet);
      }
      
      sheet = ss.insertSheet("HƯỚNG DẪN", 0);
      
      sheet.setColumnWidth(1, 900);
      
      var content = [
        ["🎉 CHÀO MỪNG ĐẾN VỚI CV SCANNER PRO"],
        [""],
        ["Hệ thống tuyển dụng tự động với AI - Version 3.1.0"],
        ["Powered by Gemini AI + Modern Design System"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["📋 BƯỚC 1: CẤU HÌNH API KEY"],
        [""],
        ["1. Vào menu 'CV Scanner Pro' > '⚙️ Cài đặt'"],
        ["2. Nhập Gemini API Key (miễn phí tại: https://aistudio.google.com/app/apikey)"],
        ["3. Click 'Lưu cài đặt'"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["📁 BƯỚC 2: THÊM FOLDER CV"],
        [""],
        ["1. Vào sheet 'Cấu hình folder'"],
        ["2. Thêm Folder ID từ Google Drive"],
        ["   (Chuột phải folder > Chia sẻ > Sao chép link > Lấy phần giữa)"],
        ["3. Điền thông tin: Vị trí, Phòng ban, Nguồn CV"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["📧 BƯỚC 3: TÙY CHỈNH EMAIL TEMPLATES (MỚI!)"],
        [""],
        ["1. Vào sheet 'Email Template'"],
        ["2. Chỉnh sửa nội dung email theo ý bạn"],
        ["3. Hệ thống sẽ tự động format đẹp với SVG icons"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["🧪 BƯỚC 4: TEST VỚI 5 CVS"],
        [""],
        ["1. Apps Script > Function: quickTest5Files"],
        ["2. Click Run"],
        ["3. Kiểm tra sheet 'Tổng hợp CV'"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["🚀 SỬ DỤNG HÀNG NGÀY"],
        [""],
        ["Menu 'CV Scanner Pro':"],
        ["  ⚡ Quét CV - Tự động đọc và phân tích CV"],
        ["  📧 Gửi Email - Gửi email tự động với design hiện đại"],
        ["  📊 Dashboard - Xem báo cáo tuyển dụng real-time"],
        ["  💾 Sync Talent Pool - Đồng bộ database ứng viên"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["✨ TÍNH NĂNG MỚI (v3.1.0)"],
        [""],
        ["✓ Email templates tùy chỉnh (plain text → auto format HTML)"],
        ["✓ Modern UI/UX với color scheme nhất quán"],
        ["✓ SVG icons thay emoji trong emails"],
        ["✓ Conditional formatting tự động"],
        ["✓ Dashboard với KPI cards đẹp mắt"],
        [""],
        ["━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"],
        [""],
        ["❓ HỖ TRỢ"],
        [""],
        ["Email: support@yourcompany.com"],
        ["Hotline: 0912 345 678"],
        ["Docs: https://docs.cvscanpro.com"],
        [""],
        ["💡 Xóa sheet này khi đã hiểu cách sử dụng!"]
      ];
      
      sheet.getRange(1, 1, content.length, 1).setValues(content);
      
      // Title
      sheet.getRange("A1")
        .setFontSize(20)
        .setFontWeight("bold")
        .setFontColor(COLOR_SCHEME.PRIMARY);
      
      // Subtitle
      sheet.getRange("A3:A4")
        .setFontSize(12)
        .setFontColor(COLOR_SCHEME.GRAY_600);
      
      // Section headers
      var sectionRows = [8, 16, 24, 32, 40, 48, 56];
      for (var i = 0; i < sectionRows.length; i++) {
        sheet.getRange(sectionRows[i], 1)
          .setFontSize(14)
          .setFontWeight("bold")
          .setFontColor(COLOR_SCHEME.SUCCESS);
      }
      
      // Dividers
      var dividerRows = [6, 14, 22, 30, 38, 46, 54];
      for (var i = 0; i < dividerRows.length; i++) {
        sheet.getRange(dividerRows[i], 1)
          .setFontColor(COLOR_SCHEME.GRAY_300);
      }
      
      // All text wrap
      sheet.getRange("A1:A" + content.length)
        .setWrap(true)
        .setVerticalAlignment("top");
      
      // Row heights
      sheet.setRowHeights(1, content.length, 28);
      sheet.setRowHeight(1, 40);
      
      // Background
      sheet.getRange("A1:A" + content.length)
        .setBackground(COLOR_SCHEME.GRAY_50);
      
      Logger.log("  ✅ Created Welcome sheet with modern design");
      return sheet;
    },
    
    // ========================================
    // 🎨 NEW: Enhanced Formatting Setup (ĐẦY ĐỦ DROPDOWNS)
    // ========================================
    
    _setupFormatting: function(ss) {
      var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
      
      if (!cvSheet) return;
      
      // 1. Checkboxes
      cvSheet.getRange(2, CV_COL.CHECKBOX + 1, 1000, 1)
        .insertCheckboxes();
      
      // 2. Nguồn CV dropdown
      var sourceRange = cvSheet.getRange(2, CV_COL.NGUON_CV + 1, 1000, 1);
      var sourceRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(CV_SOURCES, true)
        .setAllowInvalid(false)
        .build();
      sourceRange.setDataValidation(sourceRule);
      
      // 3. Học vấn dropdown
      var eduRange = cvSheet.getRange(2, CV_COL.HOC_VAN + 1, 1000, 1);
      var eduRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(EDUCATION_LEVELS, true)
        .setAllowInvalid(false)
        .build();
      eduRange.setDataValidation(eduRule);
      
      // 4. Status dropdown with validation
      var statusRange = cvSheet.getRange(2, CV_COL.TINH_TRANG + 1, 1000, 1);
      var statusRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(CV_STATUSES, true)
        .setAllowInvalid(false)
        .build();
      statusRange.setDataValidation(statusRule);
      
      // 5. Kết quả phỏng vấn dropdown
      var interviewResultRange = cvSheet.getRange(2, CV_COL.KET_QUA_PV + 1, 1000, 1);
      var interviewResultRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(INTERVIEW_RESULTS, true)
        .setAllowInvalid(false)
        .build();
      interviewResultRange.setDataValidation(interviewResultRule);
      
      // 6. Tình trạng Onboarding dropdown
      var obStatusRange = cvSheet.getRange(2, CV_COL.TINH_TRANG_OB + 1, 1000, 1);
      var obStatusRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(ONBOARDING_STATUSES, true)
        .setAllowInvalid(false)
        .build();
      obStatusRange.setDataValidation(obStatusRule);
      
      // 7. Conditional formatting for AI Score (color scale)
      var aiScoreRange = cvSheet.getRange(2, CV_COL.AI_SCORE + 1, 1000, 1);
      
      var rules = cvSheet.getConditionalFormatRules();
      
      // Very Low (0-40): Red
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenNumberBetween(0, 40)
        .setBackground(AI_SCORE_CONFIG.THRESHOLDS.VERY_LOW.bgColor)
        .setFontColor(AI_SCORE_CONFIG.THRESHOLDS.VERY_LOW.color)
        .setRanges([aiScoreRange])
        .build());
      
      // Low (41-60): Orange
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenNumberBetween(41, 60)
        .setBackground(AI_SCORE_CONFIG.THRESHOLDS.LOW.bgColor)
        .setFontColor(AI_SCORE_CONFIG.THRESHOLDS.LOW.color)
        .setRanges([aiScoreRange])
        .build());
      
      // Medium (61-79): Blue
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenNumberBetween(61, 79)
        .setBackground(AI_SCORE_CONFIG.THRESHOLDS.MEDIUM.bgColor)
        .setFontColor(AI_SCORE_CONFIG.THRESHOLDS.MEDIUM.color)
        .setRanges([aiScoreRange])
        .build());
      
      // High (80-89): Green
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenNumberBetween(80, 89)
        .setBackground(AI_SCORE_CONFIG.THRESHOLDS.HIGH.bgColor)
        .setFontColor(AI_SCORE_CONFIG.THRESHOLDS.HIGH.color)
        .setRanges([aiScoreRange])
        .build());
      
      // Very High (90-100): Purple
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenNumberBetween(90, 100)
        .setBackground(AI_SCORE_CONFIG.THRESHOLDS.VERY_HIGH.bgColor)
        .setFontColor(AI_SCORE_CONFIG.THRESHOLDS.VERY_HIGH.color)
        .setRanges([aiScoreRange])
        .build());
      
      // 8. Email sent highlight
      var emailSentRange = cvSheet.getRange(2, CV_COL.EMAIL_DA_GUI + 1, 1000, 1);
      rules.push(SpreadsheetApp.newConditionalFormatRule()
        .whenTextContains("Đã gửi")
        .setBackground(COLOR_SCHEME.BG_GREEN)
        .setFontColor(COLOR_SCHEME.SUCCESS)
        .setRanges([emailSentRange])
        .build());
      
      // 9. Row banding (alternating colors)
      cvSheet.getRange(2, 1, 1000, CV_TOTAL_COLUMNS)
        .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY);
      
      cvSheet.setConditionalFormatRules(rules);
      
      Logger.log("  ✅ Applied conditional formatting and ALL dropdowns");
    },
    
    // ========================================
    // Triggers, Settings
    // ========================================
    
    _setupTriggers: function() {
      var triggers = ScriptApp.getProjectTriggers();
      
      for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getHandlerFunction() === 'onOpen') {
          ScriptApp.deleteTrigger(triggers[i]);
        }
      }
      
      ScriptApp.newTrigger('onOpen')
        .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
        .onOpen()
        .create();
      
      Logger.log("  ✅ Triggers configured");
    },
    
    _initializeSettings: function() {
      var userProps = PropertiesService.getUserProperties();
      
      if (!userProps.getProperty("INSTALLATION_DATE")) {
        userProps.setProperty("INSTALLATION_DATE", new Date().toISOString());
      }
      
      if (!userProps.getProperty("VERSION")) {
        userProps.setProperty("VERSION", SYSTEM_INFO.VERSION);
      }
      
      Logger.log("  ✅ Settings initialized");
    },
    
    // ========================================
    // Verification & Repair
    // ========================================
    
    verifyInstallation: function() {
      Logger.log("🔍 Verifying installation...\n");
      Logger.log("═".repeat(60));
      
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var issues = [];
      
      var requiredSheets = [
        SHEET_NAMES.CV_DATABASE,
        SHEET_NAMES.EMAIL_TEMPLATE,
        SHEET_NAMES.CONFIG,
        SHEET_NAMES.JD_LIBRARY,
        SHEET_NAMES.TALENT_POOL,
        SHEET_NAMES.DASHBOARD,
        SHEET_NAMES.SYSTEM_LOGS
      ];
      
      Logger.log("📋 Checking sheets...");
      for (var i = 0; i < requiredSheets.length; i++) {
        var sheetName = requiredSheets[i];
        var sheet = ss.getSheetByName(sheetName);
        
        if (!sheet) {
          issues.push("Missing sheet: " + sheetName);
          Logger.log("  ❌ " + sheetName + " - NOT FOUND");
        } else {
          Logger.log("  ✅ " + sheetName + " - OK");
        }
      }
      
      Logger.log("\n📋 Checking API key...");
      var apiKey = getGeminiApiKey();
      if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
        issues.push("Gemini API key not configured");
        Logger.log("  ⚠️ API Key - NOT CONFIGURED");
      } else {
        Logger.log("  ✅ API Key - CONFIGURED");
      }
      
      Logger.log("\n" + "═".repeat(60));
      
      if (issues.length === 0) {
        Logger.log("✅ INSTALLATION VERIFIED - ALL OK!");
        Logger.log("═".repeat(60));
        return true;
      } else {
        Logger.log("⚠️ ISSUES FOUND:");
        for (var i = 0; i < issues.length; i++) {
          Logger.log("  • " + issues[i]);
        }
        Logger.log("═".repeat(60));
        return false;
      }
    },
    
    repairInstallation: function() {
      try {
        Logger.log("🔧 Repairing installation...\n");
        
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        
        this._createCVDatabaseSheet(ss);
        this._createEmailTemplatesSheet(ss);
        this._createConfigSheet(ss);
        this._createJDLibrarySheet(ss);
        this._createTalentPoolSheet(ss);
        this._createApplicationHistorySheet(ss);
        this._createDashboardSheet(ss);
        this._createSystemLogsSheet(ss);
        
        this._setupFormatting(ss);
        this._setupTriggers();
        this._initializeSettings();
        
        Logger.log("✅ Repair completed!\n");
        
        return this.verifyInstallation();
        
      } catch (error) {
        Logger.log("❌ Repair failed: " + error);
        return false;
      }
    },
    
    uninstall: function() {
      var ui = SpreadsheetApp.getUi();
      
      var response = ui.alert(
        '⚠️ Gỡ cài đặt CV Scanner Pro',
        'CẢNH BÁO: Thao tác này sẽ:\n\n' +
        '• Xóa tất cả sheets (trừ sheet đầu tiên)\n' +
        '• Xóa menu\n' +
        '• Xóa triggers\n' +
        '• Xóa settings\n\n' +
        'DỮ LIỆU SẼ MẤT VĨNH VIỄN!\n\n' +
        'Bạn có chắc chắn muốn tiếp tục?',
        ui.ButtonSet.YES_NO
      );
      
      if (response !== ui.Button.YES) {
        return false;
      }
      
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var sheets = ss.getSheets();
        
        for (var i = 1; i < sheets.length; i++) {
          ss.deleteSheet(sheets[i]);
        }
        
        var triggers = ScriptApp.getProjectTriggers();
        for (var i = 0; i < triggers.length; i++) {
          ScriptApp.deleteTrigger(triggers[i]);
        }
        
        PropertiesService.getUserProperties().deleteAllProperties();
        
        ui.alert(
          '✅ Gỡ cài đặt thành công',
          'CV Scanner Pro đã được gỡ bỏ hoàn toàn.',
          ui.ButtonSet.OK
        );
        
        return true;
        
      } catch (error) {
        ui.alert('❌ Lỗi khi gỡ cài đặt: ' + error);
        return false;
      }
    }
    
  };
  
})();

// ========================================
// GLOBAL FUNCTIONS (chỉ giữ helper functions)
// ========================================

function runInstaller() {
  Installer.setupNewInstallation();
}

function runVerification() {
  Installer.verifyInstallation();
}

function runRepair() {
  Installer.repairInstallation();
}