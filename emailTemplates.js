var EmailTemplates = (function() {
  
  return {
    
    // ========================================
    // 📧 NEW: Read Template from Sheet
    // ========================================
    
    _readTemplateFromSheet: function(templateType) {
      try {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var templateSheet = ss.getSheetByName(SHEET_NAMES.EMAIL_TEMPLATE);
        
        if (!templateSheet) {
          Logger.log("⚠️ Email Template sheet not found, using hardcoded templates");
          return null;
        }
        
        var lastRow = templateSheet.getLastRow();
        if (lastRow <= 1) {
          return null;
        }
        
        // Find template by type
        var data = templateSheet.getRange(2, 1, lastRow - 1, 4).getValues();
        
        for (var i = 0; i < data.length; i++) {
          var type = data[i][0];
          
          if (type === templateType) {
            return {
              subject: data[i][1] || "Thông báo từ {{company}}",
              bodyText: data[i][2] || "",
              customHTML: data[i][3] || ""
            };
          }
        }
        
        return null;
        
      } catch (error) {
        Logger.log("❌ Error reading template from sheet: " + error);
        return null;
      }
    },
    
    // ========================================
    // Get Template (with Sheet fallback)
    // ========================================
    
    getTemplate: function(templateType) {
      // Try to read from sheet first
      var sheetTemplate = this._readTemplateFromSheet(templateType);
      
      if (sheetTemplate && sheetTemplate.bodyText) {
        // User has custom template in sheet
        var body = sheetTemplate.customHTML || this._autoFormatPlainText(sheetTemplate.bodyText);
        
        return {
          subject: sheetTemplate.subject,
          body: body
        };
      }
      
      // Fallback to hardcoded templates
      var templates = {
        "NEW_CV": this.newCVTemplate(),
        "INTERVIEW_INVITE": this.interviewInviteTemplate(),
        "INTERVIEW_REMINDER": this.interviewReminderTemplate(),
        "OFFER_LETTER": this.offerLetterTemplate(),
        "REJECTION": this.rejectionTemplate(),
        "DECISION_PENDING": this.decisionPendingTemplate(),
        "SECOND_INTERVIEW": this.secondInterviewTemplate()
      };
      
      return templates[templateType] || templates["NEW_CV"];
    },
    
    // ========================================
    // 🎨 NEW: Auto-format plain text to HTML
    // ========================================
    
    _autoFormatPlainText: function(plainText) {
      if (!plainText || plainText.trim() === "") {
        return this._buildHTML({
          headerColor: COLOR_SCHEME.PRIMARY,
          headerTitle: "Thông báo",
          greeting: "Chào {{name}},",
          mainContent: "<p>Nội dung email...</p>",
          closing: "Trân trọng,<br><strong>{{company}}</strong>"
        });
      }
      
      // Split by paragraphs
      var paragraphs = plainText.split("\n\n");
      var formattedContent = "";
      
      for (var i = 0; i < paragraphs.length; i++) {
        var para = paragraphs[i].trim();
        if (para) {
          formattedContent += '<p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">' + para + '</p>';
        }
      }
      
      return this._buildHTML({
        headerColor: COLOR_SCHEME.PRIMARY,
        headerTitle: "Thông báo từ {{company}}",
        greeting: "Chào {{name}},",
        mainContent: formattedContent,
        closing: "Trân trọng,<br><strong>{{company}} - Phòng Nhân sự</strong>"
      });
    },
    
    // ========================================
    // Hardcoded Templates (Modern Design)
    // ========================================
    
    newCVTemplate: function() {
      return {
        subject: "Cảm ơn bạn đã ứng tuyển vị trí {{position}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.PRIMARY,
          headerIcon: this._svgIcon("check"),
          headerTitle: "Xác Nhận Nhận CV",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Cảm ơn bạn đã ứng tuyển vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
            </p>
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Chúng tôi đã nhận được hồ sơ của bạn và đang trong quá trình xem xét. 
              Chúng tôi sẽ liên hệ lại với bạn trong thời gian sớm nhất.
            </p>
            <div style="background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); padding: 24px; border-radius: 12px; margin: 25px 0; border-left: 4px solid ${COLOR_SCHEME.PRIMARY};">
              <div style="display: flex; align-items: start; margin-bottom: 12px;">
                ${this._svgIcon("briefcase", 20, COLOR_SCHEME.PRIMARY)}
                <div style="margin-left: 12px;">
                  <div style="color: #6b7280; font-size: 12px; margin-bottom: 4px;">Vị trí ứng tuyển</div>
                  <div style="color: #111827; font-weight: 600; font-size: 15px;">{{position}}</div>
                </div>
              </div>
              <div style="display: flex; align-items: start; margin-bottom: 12px;">
                ${this._svgIcon("calendar", 20, COLOR_SCHEME.PRIMARY)}
                <div style="margin-left: 12px;">
                  <div style="color: #6b7280; font-size: 12px; margin-bottom: 4px;">Ngày nhận CV</div>
                  <div style="color: #111827; font-weight: 600; font-size: 15px;">{{receivedDate}}</div>
                </div>
              </div>
              <div style="display: flex; align-items: start;">
                ${this._svgIcon("building", 20, COLOR_SCHEME.PRIMARY)}
                <div style="margin-left: 12px;">
                  <div style="color: #6b7280; font-size: 12px; margin-bottom: 4px;">Công ty</div>
                  <div style="color: #111827; font-weight: 600; font-size: 15px;">{{company}}</div>
                </div>
              </div>
            </div>
            <p style="color: #6b7280; line-height: 1.8; margin: 15px 0; font-size: 14px;">
              Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ với chúng tôi qua email này.
            </p>
          `,
          closing: "Trân trọng,<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    interviewInviteTemplate: function() {
      return {
        subject: "🎯 Thư mời phỏng vấn - Vị trí {{position}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.SUCCESS,
          headerIcon: this._svgIcon("star"),
          headerTitle: "Thư Mời Phỏng Vấn",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Chúng tôi rất vui mừng thông báo hồ sơ của bạn đã được chọn cho vòng phỏng vấn vị trí 
              <strong style="color: ${COLOR_SCHEME.SUCCESS};">{{position}}</strong> tại <strong>{{company}}</strong>.
            </p>
            
            <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); padding: 28px; border-radius: 16px; margin: 25px 0; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15); border: 2px solid ${COLOR_SCHEME.SUCCESS};">
              <h3 style="margin: 0 0 20px 0; color: ${COLOR_SCHEME.SUCCESS}; font-size: 18px; font-weight: 600;">Thông tin buổi phỏng vấn</h3>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("calendar", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Ngày:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewDate}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("clock", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Giờ:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewTime}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("map", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Địa điểm:</span>
                <span style="color: #374151; margin-left: 8px;">Văn phòng {{company}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("user", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Người phỏng vấn:</span>
                <span style="color: #374151; margin-left: 8px;">{{recruiterName}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("phone", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Liên hệ:</span>
                <span style="color: #374151; margin-left: 8px;">{{recruiterPhone}}</span>
              </div>
            </div>
            
            <div style="background: #fef3c7; padding: 18px; border-radius: 10px; margin: 20px 0; border-left: 4px solid ${COLOR_SCHEME.WARNING};">
              ${this._svgIcon("alert", 18, COLOR_SCHEME.WARNING)}
              <span style="color: #92400e; font-size: 14px; margin-left: 8px; font-weight: 500;">
                <strong>Lưu ý:</strong> Vui lòng xác nhận tham dự bằng cách reply email này trước <strong>{{confirmDeadline}}</strong>
              </span>
            </div>
            
            <div style="margin: 25px 0;">
              <p style="color: #374151; font-weight: 600; margin-bottom: 12px;">Vui lòng mang theo:</p>
              <ul style="color: #6b7280; line-height: 2; margin: 0; padding-left: 24px; list-style: none;">
                <li>✓ CMND/CCCD</li>
                <li>✓ Bản CV in</li>
                <li>✓ Bằng cấp liên quan (nếu có)</li>
              </ul>
            </div>
          `,
          closing: "Chúc bạn thành công!<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    interviewReminderTemplate: function() {
      return {
        subject: "⏰ Nhắc nhở: Buổi phỏng vấn vào {{interviewDate}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.WARNING,
          headerIcon: this._svgIcon("bell"),
          headerTitle: "Nhắc Nhở Phỏng Vấn",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Đây là email nhắc nhở về buổi phỏng vấn của bạn cho vị trí <strong>{{position}}</strong>.
            </p>
            <div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); padding: 28px; border-radius: 16px; margin: 25px 0; border: 2px solid ${COLOR_SCHEME.WARNING};">
              <h3 style="margin: 0 0 20px 0; color: #f59e0b; font-size: 18px; font-weight: 600;">Thông tin buổi phỏng vấn</h3>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("calendar", 20, COLOR_SCHEME.WARNING)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Ngày:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewDate}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("clock", 20, COLOR_SCHEME.WARNING)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Giờ:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewTime}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("map", 20, COLOR_SCHEME.WARNING)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Địa điểm:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewLocation}}</span>
              </div>
            </div>
            <p style="color: #6b7280; line-height: 1.8; margin: 15px 0; font-size: 14px;">
              Nếu có bất kỳ thay đổi nào, vui lòng thông báo cho chúng tôi sớm nhất có thể.
            </p>
          `,
          closing: "Hẹn gặp bạn!<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    offerLetterTemplate: function() {
      return {
        subject: "🎉 Thư chào việc - Vị trí {{position}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.SUCCESS,
          headerIcon: this._svgIcon("gift"),
          headerTitle: "Thư Chào Việc",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 16px;">
              <strong style="color: ${COLOR_SCHEME.SUCCESS};">Chúc mừng!</strong> Chúng tôi rất vui mừng gửi đến bạn lời đề nghị 
              làm việc cho vị trí <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
            </p>
            
            <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); padding: 32px; border-radius: 16px; margin: 25px 0; box-shadow: 0 8px 16px rgba(16, 185, 129, 0.2); border: 2px solid ${COLOR_SCHEME.SUCCESS};">
              <h3 style="margin: 0 0 24px 0; color: #15803d; font-size: 20px; text-align: center; font-weight: 600;">
                Chi Tiết Công Việc
              </h3>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("briefcase", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Vị trí:</span>
                <span style="color: #374151; margin-left: 8px;">{{position}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("building", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Phòng ban:</span>
                <span style="color: #374151; margin-left: 8px;">{{department}}</span>
              </div>
              
              <div style="margin: 16px 0; padding: 16px; background: white; border-radius: 8px;">
                ${this._svgIcon("dollar", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Mức lương:</span>
                <span style="color: #15803d; font-size: 20px; font-weight: bold; margin-left: 8px;">{{salary}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("calendar", 20, COLOR_SCHEME.SUCCESS)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Ngày bắt đầu:</span>
                <span style="color: #374151; margin-left: 8px;">{{startDate}}</span>
              </div>
            </div>
            
            <div style="background: #e0f2fe; padding: 18px; border-radius: 10px; margin: 20px 0;">
              ${this._svgIcon("info", 18, COLOR_SCHEME.INFO)}
              <span style="color: #075985; font-size: 14px; margin-left: 8px;">
                Vui lòng xác nhận chấp nhận offer trước <strong>{{confirmDeadline}}</strong> bằng cách reply email này.
              </span>
            </div>
          `,
          closing: "Chúc mừng một lần nữa!<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    rejectionTemplate: function() {
      return {
        subject: "Kết quả tuyển dụng - Vị trí {{position}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.GRAY_600,
          headerIcon: this._svgIcon("document"),
          headerTitle: "Kết Quả Tuyển Dụng",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Cảm ơn bạn đã dành thời gian tham gia quy trình tuyển dụng cho vị trí 
              <strong>{{position}}</strong> tại <strong>{{company}}</strong>.
            </p>
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Sau khi xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng chúng tôi 
              quyết định không tiếp tục với hồ sơ của bạn cho vị trí này.
            </p>
            <div style="background: #f9fafb; padding: 20px; border-radius: 10px; margin: 25px 0; border-left: 4px solid ${COLOR_SCHEME.GRAY_400};">
              <p style="margin: 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                Quyết định này không phản ánh năng lực của bạn. Chúng tôi có nhiều ứng viên xuất sắc 
                và phải đưa ra những quyết định khó khăn dựa trên nhu cầu cụ thể của vị trí.
              </p>
            </div>
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Chúng tôi sẽ lưu hồ sơ của bạn trong hệ thống và sẽ liên hệ khi có cơ hội phù hợp hơn.
            </p>
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Một lần nữa, cảm ơn bạn đã quan tâm đến {{company}}. Chúc bạn sớm tìm được công việc 
              phù hợp và thành công trong sự nghiệp!
            </p>
          `,
          closing: "Trân trọng,<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    decisionPendingTemplate: function() {
      return {
        subject: "Cập nhật tiến trình tuyển dụng - Vị trí {{position}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.INFO,
          headerIcon: this._svgIcon("clock"),
          headerTitle: "Cập Nhật Tiến Trình",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Cảm ơn bạn đã tham gia buổi phỏng vấn cho vị trí <strong>{{position}}</strong> tại 
              <strong>{{company}}</strong>.
            </p>
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Chúng tôi đang trong quá trình đánh giá và sẽ thông báo kết quả cuối cùng cho bạn 
              trong thời gian sớm nhất.
            </p>
            <div style="background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); padding: 20px; border-radius: 10px; margin: 25px 0; border-left: 4px solid ${COLOR_SCHEME.INFO};">
              ${this._svgIcon("calendar", 18, COLOR_SCHEME.INFO)}
              <span style="color: #1e40af; font-size: 14px; line-height: 1.6; margin-left: 8px;">
                <strong>Thời gian dự kiến thông báo:</strong> {{expectedDate}}
              </span>
            </div>
            <p style="color: #6b7280; line-height: 1.8; margin: 15px 0; font-size: 14px;">
              Nếu có bất kỳ câu hỏi nào, vui lòng liên hệ với chúng tôi.
            </p>
          `,
          closing: "Trân trọng,<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    secondInterviewTemplate: function() {
      return {
        subject: "🎯 Mời phỏng vấn vòng 2 - Vị trí {{position}}",
        body: this._buildHTML({
          headerColor: COLOR_SCHEME.PURPLE,
          headerIcon: this._svgIcon("trophy"),
          headerTitle: "Mời Phỏng Vấn Vòng 2",
          greeting: "Chào <strong>{{name}}</strong>,",
          mainContent: `
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Chúc mừng! Bạn đã vượt qua vòng phỏng vấn đầu tiên. Chúng tôi rất ấn tượng với 
              kỹ năng và kinh nghiệm của bạn.
            </p>
            <p style="color: #374151; line-height: 1.8; margin: 15px 0; font-size: 15px;">
              Chúng tôi xin mời bạn tham gia <strong style="color: ${COLOR_SCHEME.PURPLE};">vòng phỏng vấn thứ 2</strong> 
              cho vị trí <strong>{{position}}</strong>.
            </p>
            
            <div style="background: linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%); padding: 28px; border-radius: 16px; margin: 25px 0; box-shadow: 0 4px 12px rgba(139, 92, 246, 0.2); border: 2px solid ${COLOR_SCHEME.PURPLE};">
              <h3 style="margin: 0 0 20px 0; color: #7c3aed; font-size: 18px; font-weight: 600;">Thông tin vòng 2</h3>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("calendar", 20, COLOR_SCHEME.PURPLE)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Ngày:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewDate}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("clock", 20, COLOR_SCHEME.PURPLE)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Giờ:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewTime}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("map", 20, COLOR_SCHEME.PURPLE)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Địa điểm:</span>
                <span style="color: #374151; margin-left: 8px;">{{interviewLocation}}</span>
              </div>
              
              <div style="margin: 16px 0;">
                ${this._svgIcon("users", 20, COLOR_SCHEME.PURPLE)}
                <span style="color: #111827; font-weight: 600; margin-left: 8px;">Phỏng vấn với:</span>
                <span style="color: #374151; margin-left: 8px;">Ban Giám Đốc</span>
              </div>
            </div>
            
            <p style="color: #6b7280; line-height: 1.8; margin: 15px 0; font-size: 14px;">
              Vui lòng xác nhận tham dự bằng cách reply email này.
            </p>
          `,
          closing: "Chúc bạn thành công!<br><strong>{{company}} - Phòng Nhân sự</strong>"
        })
      };
    },
    
    // ========================================
    // 🎨 NEW: Modern HTML Builder with SVG Icons
    // ========================================
    
    _buildHTML: function(config) {
      var html = '<!DOCTYPE html>';
      html += '<html>';
      html += '<head>';
      html += '<meta charset="UTF-8">';
      html += '<meta name="viewport" content="width=device-width, initial-scale=1.0">';
      html += '<meta http-equiv="X-UA-Compatible" content="IE=edge">';
      html += '</head>';
      html += '<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, \'Helvetica Neue\', Arial, sans-serif; background: linear-gradient(135deg, #f5f7fa 0%, #e8eef3 100%);">';
      
      // Main Container
      html += '<div style="max-width: 600px; margin: 40px auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1);">';
      
      // Header with gradient
      var headerGradient = 'linear-gradient(135deg, ' + config.headerColor + ' 0%, ' + this._darkenColor(config.headerColor) + ' 100%)';
      html += '<div style="background: ' + headerGradient + '; padding: 48px 32px; text-align: center; position: relative;">';
      
      if (config.headerIcon) {
        html += '<div style="margin-bottom: 16px;">' + config.headerIcon + '</div>';
      }
      
      html += '<h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">' + config.headerTitle + '</h1>';
      html += '</div>';
      
      // Body
      html += '<div style="padding: 40px 32px; background: white;">';
      html += '<p style="font-size: 16px; color: #111827; margin: 0 0 24px 0; font-weight: 500;">' + config.greeting + '</p>';
      html += config.mainContent;
      
      // Divider
      html += '<div style="margin: 32px 0; height: 1px; background: linear-gradient(90deg, transparent 0%, #e5e7eb 50%, transparent 100%);"></div>';
      
      // Closing
      html += '<p style="color: #374151; line-height: 1.8; margin: 0; font-size: 15px;">' + config.closing + '</p>';
      html += '</div>';
      
      // Footer
      html += '<div style="background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%); padding: 28px 32px; text-align: center; border-top: 1px solid #e5e7eb;">';
      html += '<p style="margin: 0 0 8px 0; color: #6b7280; font-size: 13px; line-height: 1.6;">';
      html += 'Email này được gửi tự động từ <strong style="color: #374151;">CV Scanner Pro</strong>';
      html += '</p>';
      html += '<p style="margin: 0; color: #9ca3af; font-size: 12px;">{{company}} - Phòng Nhân sự</p>';
      
      // Brand badge
      html += '<div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb;">';
      html += '<span style="display: inline-block; background: linear-gradient(135deg, ' + COLOR_SCHEME.PRIMARY + ' 0%, ' + COLOR_SCHEME.PURPLE + ' 100%); color: white; padding: 6px 12px; border-radius: 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.5px;">POWERED BY CV SCANNER PRO</span>';
      html += '</div>';
      
      html += '</div>';
      html += '</div>';
      html += '</body>';
      html += '</html>';
      
      return html;
    },
    
    // ========================================
    // 🎨 SVG Icons Library
    // ========================================
    
    _svgIcon: function(name, size, color) {
      size = size || 24;
      color = color || "#ffffff";
      
      var icons = {
        "check": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="' + color + '"/></svg>',
        
        "star": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="' + color + '"/></svg>',
        
        "briefcase": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M20 6h-4V4c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6 0h-4V4h4v2z" fill="' + color + '"/></svg>',
        
        "calendar": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" fill="' + color + '"/></svg>',
        
        "clock": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" fill="' + color + '"/></svg>',
        
        "map": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z" fill="' + color + '"/></svg>',
        
        "user": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="' + color + '"/></svg>',
        
        "phone": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" fill="' + color + '"/></svg>',
        
        "building": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z" fill="' + color + '"/></svg>',
        
        "bell": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z" fill="' + color + '"/></svg>',
        
        "gift": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z" fill="' + color + '"/></svg>',
        
        "document": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15.01l1.41 1.41L11 14.84V19h2v-4.16l1.59 1.59L16 15.01 12.01 11z" fill="' + color + '"/></svg>',
        
        "dollar": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z" fill="' + color + '"/></svg>',
        
        "info": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" fill="' + color + '"/></svg>',
        
        "alert": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="' + color + '"/></svg>',
        
        "trophy": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" fill="' + color + '"/></svg>',
        
        "users": '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle;"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" fill="' + color + '"/></svg>'
      };
      
      return icons[name] || icons["check"];
    },
    
    _darkenColor: function(hex) {
      var colors = {
        "#2563eb": "#1d4ed8", // PRIMARY
        "#10b981": "#059669", // SUCCESS
        "#f59e0b": "#d97706", // WARNING
        "#3b82f6": "#2563eb", // INFO
        "#8b5cf6": "#7c3aed", // PURPLE
        "#4b5563": "#374151"  // GRAY
      };
      return colors[hex] || hex;
    }
    
  };
  
})();

// ========================================
// TEST FUNCTIONS
// ========================================

function testEmailTemplates() {
  Logger.log("🧪 Testing Email Templates...\n");
  
  var testData = {
    name: "Nguyễn Văn A",
    position: "Senior Developer",
    company: "Tech Corp",
    interviewDate: "15/02/2025",
    interviewTime: "14:00",
    interviewLocation: "Tầng 5, Tòa nhà ABC",
    recruiterName: "Trần Thị B",
    recruiterPhone: "0912345678",
    salary: "25 triệu VND",
    department: "Engineering"
  };
  
  Logger.log("Template: NEW_CV");
  var newCV = EmailTemplates.getTemplate("NEW_CV");
  Logger.log("Subject: " + newCV.subject);
  
  Logger.log("\nTemplate: INTERVIEW_INVITE");
  var interview = EmailTemplates.getTemplate("INTERVIEW_INVITE");
  Logger.log("Subject: " + interview.subject);
  
  Logger.log("\nTemplate: OFFER_LETTER");
  var offer = EmailTemplates.getTemplate("OFFER_LETTER");
  Logger.log("Subject: " + offer.subject);
  
  Logger.log("\n✅ All templates loaded successfully!");
}

function testSheetTemplateRead() {
  Logger.log("🧪 Testing Sheet Template Read...\n");
  
  var template = EmailTemplates._readTemplateFromSheet("NEW_CV");
  
  if (template) {
    Logger.log("✅ Template found in sheet:");
    Logger.log("  Subject: " + template.subject);
    Logger.log("  Has body text: " + (template.bodyText ? "Yes" : "No"));
    Logger.log("  Has custom HTML: " + (template.customHTML ? "Yes" : "No"));
  } else {
    Logger.log("⚠️ No template found in sheet, will use hardcoded");
  }
}