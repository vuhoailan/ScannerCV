var EmailService = (function() {
  
  return {
    
    getPendingEmails: function() {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        if (!cvSheet) {
          Logger.log("⚠️ CV Database sheet not found");
          return {};
        }
        
        var lastRow = cvSheet.getLastRow();
        if (lastRow <= 1) {
          return {};
        }
        
        // ✅ FIX: Đọc đúng số cột
        var data = cvSheet.getRange(2, 1, lastRow - 1, CV_TOTAL_COLUMNS).getValues();
        var grouped = {};
        
        for (var i = 0; i < data.length; i++) {
          var checkbox = data[i][CV_COL.CHECKBOX];
          var status = data[i][CV_COL.TINH_TRANG];
          var email = data[i][CV_COL.EMAIL];
          var name = data[i][CV_COL.HO_TEN];
          
          // ✅ Chỉ lấy những CV được tick checkbox, có email valid, và có status
          if (checkbox === true && email && status && Validators.validateEmail(email)) {
            if (!grouped[status]) {
              grouped[status] = [];
            }
            
            grouped[status].push({
              rowIndex: i + 2,
              name: name || "N/A",
              email: email,
              status: status,
              position: data[i][CV_COL.VI_TRI] || "N/A"
            });
          }
        }
        
        Logger.log("✅ Found pending emails: " + JSON.stringify(Object.keys(grouped)));
        return grouped;
        
      } catch (error) {
        Logger.log("❌ Error in getPendingEmails: " + error);
        throw error; // ✅ Throw để UI biết lỗi
      }
    },
    
    sendEmail: function(candidate, template) {
      try {
        // ✅ Validate email trước khi gửi
        if (!candidate.email || !Validators.validateEmail(candidate.email)) {
          throw new Error("Email không hợp lệ: " + (candidate.email || "N/A"));
        }
        
        Logger.log("📧 Preparing email for: " + candidate.name + " (" + candidate.email + ")");
        
        var subject = this._replaceVariables(template.subject, candidate);
        var body = this._replaceVariables(template.body, candidate);
        
        // ✅ Gửi email
        try {
          GmailApp.sendEmail(
            candidate.email,
            subject,
            body,
            {
              name: EMAIL_CONFIG.FROM_NAME || "CV Scanner Pro",
              replyTo: EMAIL_CONFIG.REPLY_TO || Session.getActiveUser().getEmail(),
              htmlBody: body
            }
          );
          
          Logger.log("✅ Email sent successfully to: " + candidate.email);
          
        } catch (sendError) {
          Logger.log("❌ Gmail API error: " + sendError);
          throw new Error("Không thể gửi email: " + sendError.message);
        }
        
        // ✅ FIX: Update checkbox với validation đầy đủ
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        // ✅ CRITICAL FIX: Validate row và column index
        var rowIndex = candidate.rowIndex;
        var checkboxCol = CV_COL.CHECKBOX + 1; // Convert 0-based to 1-based
        var emailHistoryCol = CV_COL.EMAIL_DA_GUI + 1; // Cột "Email đã gửi"
        
        // Validate rowIndex
        if (rowIndex < 2 || rowIndex > cvSheet.getLastRow()) {
          throw new Error("Invalid row index: " + rowIndex);
        }
        
        // Validate column index
        if (checkboxCol < 1 || checkboxCol > cvSheet.getLastColumn()) {
          throw new Error("Invalid checkbox column: " + checkboxCol + " (max: " + cvSheet.getLastColumn() + ")");
        }
        
        if (emailHistoryCol < 1 || emailHistoryCol > cvSheet.getLastColumn()) {
          throw new Error("Invalid email history column: " + emailHistoryCol);
        }
        
        // ✅ Uncheck checkbox
        cvSheet.getRange(rowIndex, checkboxCol).setValue(false);
        
        // ✅ Update email history
        var currentHistory = cvSheet.getRange(rowIndex, emailHistoryCol).getValue() || "";
        var newHistory = currentHistory + "\n" + getCurrentDateTime() + ": Đã gửi email " + candidate.status;
        cvSheet.getRange(rowIndex, emailHistoryCol).setValue(newHistory.trim());
        
        Logger.log("✅ Updated sheet for row " + rowIndex);
        
        return true;
        
      } catch (error) {
        Logger.log("❌ Error sending email to " + (candidate.email || "N/A") + ": " + error);
        throw error;
      }
    },
    
    sendBatchEmails: function(rowIndices) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
        
        var results = {
          total: rowIndices.length,
          success: 0,
          failed: 0,
          errors: []
        };
        
        Logger.log("📤 Starting batch email send: " + rowIndices.length + " emails");
        
        for (var i = 0; i < rowIndices.length; i++) {
          try {
            var rowIndex = rowIndices[i];
            
            // ✅ Validate row index
            if (rowIndex < 2 || rowIndex > cvSheet.getLastRow()) {
              throw new Error("Invalid row index: " + rowIndex);
            }
            
            // ✅ Đọc đúng số cột
            var rowData = cvSheet.getRange(rowIndex, 1, 1, CV_TOTAL_COLUMNS).getValues()[0];
            
            var candidate = {
              rowIndex: rowIndex,
              name: rowData[CV_COL.HO_TEN] || "N/A",
              email: rowData[CV_COL.EMAIL],
              status: rowData[CV_COL.TINH_TRANG] || "Mới nhận",
              position: rowData[CV_COL.VI_TRI] || "N/A",
              department: rowData[CV_COL.PHONG_BAN] || "N/A",
              interviewDate: rowData[CV_COL.NGAY_PV],
              interviewTime: rowData[CV_COL.GIO_PV],
              interviewLocation: "Văn phòng công ty", // Default value
              salary: rowData[CV_COL.LUONG_OFFER],
              startDate: rowData[CV_COL.NGAY_OB_DU_KIEN],
              company: rowData[CV_COL.TEN_CONG_TY] || "Công ty"
            };
            
            var template = this._getTemplateByStatus(candidate.status);
            
            this.sendEmail(candidate, template);
            results.success++;
            
            Logger.log("✅ [" + (i+1) + "/" + rowIndices.length + "] Sent to: " + candidate.email);
            
            // Rate limiting: 20 emails/minute
            if ((i + 1) % 20 === 0 && i < rowIndices.length - 1) {
              Logger.log("⏸️ Rate limit pause (20 emails sent)");
              Utilities.sleep(60000);
            } else if (i < rowIndices.length - 1) {
              // Small delay between emails
              Utilities.sleep(1000);
            }
            
          } catch (error) {
            results.failed++;
            var errorEmail = "Row " + rowIndices[i];
            try {
              errorEmail = rowData[CV_COL.EMAIL] || errorEmail;
            } catch (e) {}
            
            results.errors.push({
              row: rowIndices[i],
              email: errorEmail,
              error: error.message
            });
            
            Logger.log("❌ [" + (i+1) + "/" + rowIndices.length + "] Failed: " + error.message);
          }
        }
        
        Logger.log("\n📊 Batch email results:");
        Logger.log("   Total: " + results.total);
        Logger.log("   Success: " + results.success);
        Logger.log("   Failed: " + results.failed);
        
        return results;
        
      } catch (error) {
        Logger.log("❌ Error in sendBatchEmails: " + error);
        throw error;
      }
    },
    
    _getTemplateByStatus: function(status) {
      var templates = EMAIL_TEMPLATES;
      
      if (!status) {
        return templates.THANK_YOU;
      }
      
      status = status.toLowerCase();
      
      if (status.indexOf("chờ phỏng vấn") > -1 || status.indexOf("hẹn") > -1) {
        return templates.INTERVIEW_INVITE;
      }
      
      if (status.indexOf("pass") > -1 && status.indexOf("phỏng vấn") > -1) {
        return templates.INTERVIEW_PASS;
      }
      
      if (status.indexOf("fail") > -1 && status.indexOf("phỏng vấn") > -1) {
        return templates.INTERVIEW_FAIL;
      }
      
      if (status.indexOf("offer") > -1 && status.indexOf("gửi") > -1) {
        return templates.OFFER_LETTER;
      }
      
      if (status.indexOf("onboard") > -1 || status.indexOf("chấp nhận") > -1) {
        return templates.ONBOARDING;
      }
      
      if (status.indexOf("từ chối") > -1 || status.indexOf("không phù hợp") > -1) {
        return templates.REJECTION;
      }
      
      return templates.THANK_YOU;
    },
    
    _replaceVariables: function(text, data) {
      if (!text) return "";
      
      // ✅ Tạo safeData với DEFAULT VALUES
      var safeData = {
        name: data.name || "Ứng viên",
        position: data.position || "Vị trí ứng tuyển",
        department: data.department || "Phòng ban",
        company: data.company || "Công ty",
        interviewDate: data.interviewDate ? Helpers.formatDate(data.interviewDate) : "Chưa xác định",
        interviewTime: data.interviewTime || "Chưa xác định",
        interviewLocation: data.interviewLocation || "Sẽ thông báo sau",
        salary: data.salary ? Helpers.formatCurrency(data.salary) : "Thỏa thuận",
        startDate: data.startDate ? Helpers.formatDate(data.startDate) : "Chưa xác định",
        email: data.email || "",
        phone: data.phone || ""
      };
      
      // ✅ Replace {{variable}}
      var result = text;
      
      for (var key in safeData) {
        var regex = new RegExp("\\{\\{" + key + "\\}\\}", "g");
        result = result.replace(regex, safeData[key]);
      }
      
      // ✅ Xử lý biến còn sót
      result = result.replace(/\{\{[^}]+\}\}/g, "N/A");
      
      return result;
    }
    
  };
  
})();

// ========================================
// EMAIL TEMPLATES
// ========================================
var EMAIL_TEMPLATES = {
  
  THANK_YOU: {
    subject: "Cảm ơn bạn đã ứng tuyển vị trí {{position}} tại {{company}}",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-bottom: 20px;">Xin chào {{name}},</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Cảm ơn bạn đã quan tâm và gửi hồ sơ ứng tuyển vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi đã nhận được CV của bạn và sẽ xem xét kỹ lưỡng. Nếu hồ sơ phù hợp, chúng tôi sẽ liên hệ bạn trong thời gian sớm nhất.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Trân trọng,<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Email này được gửi tự động. Vui lòng không reply trực tiếp.<br>
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  },
  
  INTERVIEW_INVITE: {
    subject: "Mời phỏng vấn vị trí {{position}} - {{company}}",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #4CAF50; margin-bottom: 20px;">🎉 Chúc mừng {{name}}!</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Hồ sơ của bạn đã được chọn để tham gia phỏng vấn vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
          </p>
          
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 6px; margin: 20px 0;">
            <h3 style="color: #333; margin-bottom: 15px;">📅 Thông tin buổi phỏng vấn:</h3>
            <ul style="color: #555; line-height: 1.8;">
              <li><strong>Thời gian:</strong> {{interviewTime}}, {{interviewDate}}</li>
              <li><strong>Địa điểm:</strong> {{interviewLocation}}</li>
              <li><strong>Vị trí:</strong> {{position}}</li>
            </ul>
          </div>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Vui lòng xác nhận tham dự bằng cách reply email này hoặc liên hệ số điện thoại bên dưới.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúc bạn thành công!<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  },
  
  INTERVIEW_PASS: {
    subject: "Chúc mừng - Bạn đã vượt qua vòng phỏng vấn {{position}}",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #4CAF50; margin-bottom: 20px;">🎊 Chúc mừng {{name}}!</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Bạn đã <strong>vượt qua vòng phỏng vấn</strong> cho vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>!
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi rất ấn tượng với năng lực và kinh nghiệm của bạn. Chúng tôi sẽ liên hệ bạn trong thời gian sớm nhất về các bước tiếp theo.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Một lần nữa, chúc mừng bạn!<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  },
  
  INTERVIEW_FAIL: {
    subject: "Kết quả phỏng vấn vị trí {{position}} - {{company}}",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-bottom: 20px;">Kính gửi {{name}},</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Cảm ơn bạn đã dành thời gian tham gia phỏng vấn vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Sau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng lần này chúng tôi sẽ không thể tiếp tục với hồ sơ của bạn cho vị trí này.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi đánh giá cao sự quan tâm của bạn và hy vọng sẽ có cơ hội hợp tác trong tương lai.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúc bạn thành công!<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  },
  
  OFFER_LETTER: {
    subject: "Thư mời làm việc - {{position}} tại {{company}}",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #4CAF50; margin-bottom: 20px;">🎉 Chúc mừng {{name}}!</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi rất vui mừng gửi đến bạn <strong>Thư mời làm việc</strong> cho vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>!
          </p>
          
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 6px; margin: 20px 0;">
            <h3 style="color: #333; margin-bottom: 15px;">📋 Thông tin công việc:</h3>
            <ul style="color: #555; line-height: 1.8;">
              <li><strong>Vị trí:</strong> {{position}}</li>
              <li><strong>Phòng ban:</strong> {{department}}</li>
              <li><strong>Mức lương:</strong> {{salary}}</li>
              <li><strong>Ngày bắt đầu:</strong> {{startDate}}</li>
            </ul>
          </div>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Vui lòng xác nhận chấp nhận Offer bằng cách reply email này trước ngày <strong>{{startDate}}</strong>.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi rất mong được chào đón bạn vào đội ngũ!<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  },
  
  ONBOARDING: {
    subject: "Chào mừng đến với {{company}} - Hướng dẫn Onboarding",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #4CAF50; margin-bottom: 20px;">🎊 Chào mừng {{name}} đến với {{company}}!</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi rất vui mừng chào đón bạn gia nhập đội ngũ với vị trí <strong>{{position}}</strong>!
          </p>
          
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 6px; margin: 20px 0;">
            <h3 style="color: #333; margin-bottom: 15px;">📅 Thông tin ngày đầu tiên:</h3>
            <ul style="color: #555; line-height: 1.8;">
              <li><strong>Ngày bắt đầu:</strong> {{startDate}}</li>
              <li><strong>Thời gian:</strong> 8:30 AM</li>
              <li><strong>Địa điểm:</strong> {{interviewLocation}}</li>
              <li><strong>Liên hệ:</strong> {{email}}</li>
            </ul>
          </div>
          
          <h3 style="color: #333; margin: 20px 0 10px 0;">📝 Chuẩn bị:</h3>
          <ul style="color: #555; line-height: 1.8;">
            <li>CMND/CCCD (bản gốc và photocopy)</li>
            <li>Hộ khẩu (bản sao công chứng)</li>
            <li>Bằng cấp liên quan</li>
            <li>Giấy khám sức khỏe</li>
          </ul>
          
          <p style="color: #555; line-height: 1.6; margin: 20px 0 15px 0;">
            Chúc bạn có một khởi đầu tuyệt vời!<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  },
  
  REJECTION: {
    subject: "Thông báo kết quả tuyển dụng - {{company}}",
    body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin-bottom: 20px;">Kính gửi {{name}},</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Cảm ơn bạn đã quan tâm và ứng tuyển vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Sau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng lần này chúng tôi sẽ không thể tiếp tục với hồ sơ của bạn.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúng tôi đánh giá cao thời gian và sự quan tâm của bạn. Chúng tôi hy vọng sẽ có cơ hội hợp tác với bạn trong tương lai.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 15px;">
            Chúc bạn thành công trong sự nghiệp!<br>
            <strong>{{company}}</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            Mọi thắc mắc xin liên hệ: {{email}}
          </p>
        </div>
      </div>
    `
  }
  
};

// ========================================
// HELPER FUNCTIONS FOR UI
// ========================================
function getPendingEmails() {
  return EmailService.getPendingEmails();
}

function sendBatchEmails(rowIndices) {
  return EmailService.sendBatchEmails(rowIndices);
}

function sendSingleEmail(rowIndex) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cvSheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
    
    var rowData = cvSheet.getRange(rowIndex, 1, 1, CV_TOTAL_COLUMNS).getValues()[0];
    
    var candidate = {
      rowIndex: rowIndex,
      name: rowData[CV_COL.HO_TEN] || "N/A",
      email: rowData[CV_COL.EMAIL],
      status: rowData[CV_COL.TINH_TRANG] || "Mới nhận",
      position: rowData[CV_COL.VI_TRI] || "N/A",
      department: rowData[CV_COL.PHONG_BAN] || "N/A",
      interviewDate: rowData[CV_COL.NGAY_PV],
      interviewTime: rowData[CV_COL.GIO_PV],
      interviewLocation: "Văn phòng công ty",
      salary: rowData[CV_COL.LUONG_OFFER],
      startDate: rowData[CV_COL.NGAY_OB_DU_KIEN],
      company: rowData[CV_COL.TEN_CONG_TY] || "Công ty"
    };
    
    var template = EmailService._getTemplateByStatus(candidate.status);
    
    return EmailService.sendEmail(candidate, template);
    
  } catch (error) {
    Logger.log("❌ Error in sendSingleEmail: " + error);
    return false;
  }
}

// Test function
function testEmailService() {
  Logger.log("🧪 Testing Email Service...\n");
  
  // Test 1: Get pending emails
  try {
    var pending = EmailService.getPendingEmails();
    Logger.log("✅ Pending emails count: " + Object.keys(pending).length);
    for (var status in pending) {
      Logger.log("   - " + status + ": " + pending[status].length + " emails");
    }
  } catch (e) {
    Logger.log("❌ Error getting pending emails: " + e);
  }
  
  Logger.log("\n✅ Email Service test completed!");
}