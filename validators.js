var Validators = (function() {
  
  return {
    
    validateEmail: function(email) {
      if (!email || email.trim() === "") {
        return {
          valid: false,
          message: "Email không được để trống"
        };
      }
      
      var emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      
      if (!emailRegex.test(email)) {
        return {
          valid: false,
          message: "Email không đúng định dạng"
        };
      }
      
      if (email.length > 254) {
        return {
          valid: false,
          message: "Email quá dài (tối đa 254 ký tự)"
        };
      }
      
      var parts = email.split("@");
      if (parts[0].length > 64) {
        return {
          valid: false,
          message: "Phần trước @ quá dài (tối đa 64 ký tự)"
        };
      }
      
      return {
        valid: true,
        message: "Email hợp lệ"
      };
    },
    
    validatePhone: function(phone) {
      if (!phone || phone.toString().trim() === "") {
        return {
          valid: false,
          message: "Số điện thoại không được để trống"
        };
      }
      
      var cleaned = phone.toString().replace(/[\s\-\(\)\.]/g, "");
      
      if (cleaned.startsWith("+84")) {
        cleaned = "0" + cleaned.substring(3);
      } else if (cleaned.startsWith("84")) {
        cleaned = "0" + cleaned.substring(2);
      }
      
      var vnPhoneRegex = /^0[3|5|7|8|9][0-9]{8}$/;
      
      if (!vnPhoneRegex.test(cleaned)) {
        return {
          valid: false,
          message: "Số điện thoại không đúng định dạng Việt Nam (phải có 10 số và bắt đầu bằng 03, 05, 07, 08, 09)"
        };
      }
      
      return {
        valid: true,
        message: "Số điện thoại hợp lệ",
        cleaned: cleaned
      };
    },
    
    validateDate: function(dateStr, format) {
      format = format || "dd/MM/yyyy";
      
      if (!dateStr || dateStr.toString().trim() === "") {
        return {
          valid: false,
          message: "Ngày không được để trống"
        };
      }
      
      try {
        var date;
        
        if (format === "dd/MM/yyyy") {
          var parts = dateStr.toString().split("/");
          
          if (parts.length !== 3) {
            return {
              valid: false,
              message: "Ngày phải có định dạng dd/MM/yyyy (VD: 15/01/2025)"
            };
          }
          
          var day = parseInt(parts[0]);
          var month = parseInt(parts[1]);
          var year = parseInt(parts[2]);
          
          if (isNaN(day) || isNaN(month) || isNaN(year)) {
            return {
              valid: false,
              message: "Ngày, tháng, năm phải là số"
            };
          }
          
          if (day < 1 || day > 31) {
            return {
              valid: false,
              message: "Ngày phải từ 1-31"
            };
          }
          
          if (month < 1 || month > 12) {
            return {
              valid: false,
              message: "Tháng phải từ 1-12"
            };
          }
          
          if (year < 1900 || year > 2100) {
            return {
              valid: false,
              message: "Năm phải từ 1900-2100"
            };
          }
          
          date = new Date(year, month - 1, day);
          
          if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
            return {
              valid: false,
              message: "Ngày không hợp lệ (VD: 31/02/2025 không tồn tại)"
            };
          }
        } else {
          date = new Date(dateStr);
          
          if (isNaN(date.getTime())) {
            return {
              valid: false,
              message: "Ngày không hợp lệ"
            };
          }
        }
        
        return {
          valid: true,
          message: "Ngày hợp lệ",
          date: date
        };
        
      } catch (error) {
        return {
          valid: false,
          message: "Lỗi khi kiểm tra ngày: " + error
        };
      }
    },
    
    validateName: function(name) {
      if (!name || name.trim() === "") {
        return {
          valid: false,
          message: "Họ tên không được để trống"
        };
      }
      
      if (name.length < 2) {
        return {
          valid: false,
          message: "Họ tên quá ngắn (tối thiểu 2 ký tự)"
        };
      }
      
      if (name.length > 100) {
        return {
          valid: false,
          message: "Họ tên quá dài (tối đa 100 ký tự)"
        };
      }
      
      var nameRegex = /^[a-zA-ZÀ-ỹ\s]+$/;
      if (!nameRegex.test(name)) {
        return {
          valid: false,
          message: "Họ tên chỉ được chứa chữ cái và khoảng trắng"
        };
      }
      
      var words = name.trim().split(/\s+/);
      if (words.length < 2) {
        return {
          valid: false,
          message: "Họ tên phải có ít nhất 2 từ"
        };
      }
      
      return {
        valid: true,
        message: "Họ tên hợp lệ"
      };
    },
    
    validateSalary: function(salary) {
      if (!salary || salary.toString().trim() === "") {
        return {
          valid: false,
          message: "Mức lương không được để trống"
        };
      }
      
      var cleaned = salary.toString()
        .replace(/[,.\s]/g, "")
        .replace(/triệu|trieu|tr|vnđ|vnd|đồng|dong/gi, "");
      
      var amount = parseFloat(cleaned);
      
      if (isNaN(amount)) {
        return {
          valid: false,
          message: "Mức lương phải là số"
        };
      }
      
      if (amount < 0) {
        return {
          valid: false,
          message: "Mức lương phải lớn hơn 0"
        };
      }
      
      if (amount > 1000) {
        return {
          valid: false,
          message: "Mức lương quá cao (tối đa 1000 triệu)"
        };
      }
      
      return {
        valid: true,
        message: "Mức lương hợp lệ",
        amount: amount
      };
    },
    
    validateScore: function(score) {
      if (score === null || score === undefined || score === "") {
        return {
          valid: false,
          message: "Điểm không được để trống"
        };
      }
      
      var num = parseFloat(score);
      
      if (isNaN(num)) {
        return {
          valid: false,
          message: "Điểm phải là số"
        };
      }
      
      if (num < 0 || num > 100) {
        return {
          valid: false,
          message: "Điểm phải từ 0-100"
        };
      }
      
      return {
        valid: true,
        message: "Điểm hợp lệ",
        score: num
      };
    },
    
    validateStatus: function(status) {
      if (!status || status.trim() === "") {
        return {
          valid: false,
          message: "Trạng thái không được để trống"
        };
      }
      
      var validStatuses = CV_STATUSES;
      
      if (validStatuses.indexOf(status) === -1) {
        return {
          valid: false,
          message: "Trạng thái không hợp lệ. Chọn từ: " + validStatuses.join(", ")
        };
      }
      
      return {
        valid: true,
        message: "Trạng thái hợp lệ"
      };
    },
    
    validateEducation: function(education) {
      if (!education || education.trim() === "") {
        return {
          valid: false,
          message: "Trình độ học vấn không được để trống"
        };
      }
      
      var validLevels = EDUCATION_LEVELS;
      
      if (validLevels.indexOf(education) === -1) {
        return {
          valid: false,
          message: "Trình độ học vấn không hợp lệ. Chọn từ: " + validLevels.join(", ")
        };
      }
      
      return {
        valid: true,
        message: "Trình độ học vấn hợp lệ"
      };
    },
    
    validateSource: function(source) {
      if (!source || source.trim() === "") {
        return {
          valid: false,
          message: "Nguồn CV không được để trống"
        };
      }
      
      var validSources = CV_SOURCES;
      
      if (validSources.indexOf(source) === -1) {
        return {
          valid: false,
          message: "Nguồn CV không hợp lệ. Chọn từ: " + validSources.join(", ")
        };
      }
      
      return {
        valid: true,
        message: "Nguồn CV hợp lệ"
      };
    },
    
    validateGender: function(gender) {
      if (!gender || gender.trim() === "") {
        return {
          valid: false,
          message: "Giới tính không được để trống"
        };
      }
      
      var validGenders = ["Nam", "Nữ"];
      
      if (validGenders.indexOf(gender) === -1) {
        return {
          valid: false,
          message: "Giới tính phải là 'Nam' hoặc 'Nữ'"
        };
      }
      
      return {
        valid: true,
        message: "Giới tính hợp lệ"
      };
    },
    
    validateURL: function(url) {
      if (!url || url.trim() === "") {
        return {
          valid: false,
          message: "URL không được để trống"
        };
      }
      
      var urlRegex = /^(https?:\/\/)?([\w\-]+(\.[\w\-]+)+)([\w\-\.,@?^=%&:/~\+#]*)?$/;
      
      if (!urlRegex.test(url)) {
        return {
          valid: false,
          message: "URL không đúng định dạng"
        };
      }
      
      return {
        valid: true,
        message: "URL hợp lệ"
      };
    },
    
    validateFolderId: function(folderId) {
      if (!folderId || folderId.trim() === "") {
        return {
          valid: false,
          message: "Folder ID không được để trống"
        };
      }
      
      try {
        var folder = DriveApp.getFolderById(folderId);
        var name = folder.getName();
        
        return {
          valid: true,
          message: "Folder ID hợp lệ",
          folderName: name
        };
        
      } catch (error) {
        return {
          valid: false,
          message: "Folder ID không hợp lệ hoặc không có quyền truy cập"
        };
      }
    },
    
    validatePriority: function(priority) {
      if (priority === null || priority === undefined || priority === "") {
        return {
          valid: false,
          message: "Độ ưu tiên không được để trống"
        };
      }
      
      var num = parseInt(priority);
      
      if (isNaN(num)) {
        return {
          valid: false,
          message: "Độ ưu tiên phải là số"
        };
      }
      
      if (num < 1 || num > 5) {
        return {
          valid: false,
          message: "Độ ưu tiên phải từ 1-5 (1=cao nhất, 5=thấp nhất)"
        };
      }
      
      return {
        valid: true,
        message: "Độ ưu tiên hợp lệ",
        priority: num
      };
    },
    
    validateBatch: function(data, rules) {
      var results = [];
      
      for (var i = 0; i < data.length; i++) {
        var row = data[i];
        var rowErrors = [];
        
        for (var field in rules) {
          if (rules.hasOwnProperty(field)) {
            var validator = rules[field];
            var value = row[field];
            
            var result = this[validator](value);
            
            if (!result.valid) {
              rowErrors.push({
                field: field,
                message: result.message
              });
            }
          }
        }
        
        results.push({
          rowIndex: i,
          valid: rowErrors.length === 0,
          errors: rowErrors
        });
      }
      
      return results;
    },
    
    sanitizeInput: function(input) {
      if (!input) return "";
      
      var sanitized = input.toString()
        .replace(/[<>]/g, "")
        .replace(/javascript:/gi, "")
        .replace(/on\w+\s*=/gi, "")
        .trim();
      
      return sanitized;
    }
    
  };
  
})();

function testValidators() {
  Logger.log("🧪 Testing Validators...\n");
  
  Logger.log("validateEmail('test@example.com'):");
  Logger.log(JSON.stringify(Validators.validateEmail("test@example.com"), null, 2));
  
  Logger.log("\nvalidateEmail('invalid-email'):");
  Logger.log(JSON.stringify(Validators.validateEmail("invalid-email"), null, 2));
  
  Logger.log("\nvalidatePhone('0912345678'):");
  Logger.log(JSON.stringify(Validators.validatePhone("0912345678"), null, 2));
  
  Logger.log("\nvalidatePhone('+84912345678'):");
  Logger.log(JSON.stringify(Validators.validatePhone("+84912345678"), null, 2));
  
  Logger.log("\nvalidatePhone('123456'):");
  Logger.log(JSON.stringify(Validators.validatePhone("123456"), null, 2));
  
  Logger.log("\nvalidateDate('15/01/2025'):");
  Logger.log(JSON.stringify(Validators.validateDate("15/01/2025"), null, 2));
  
  Logger.log("\nvalidateDate('31/02/2025'):");
  Logger.log(JSON.stringify(Validators.validateDate("31/02/2025"), null, 2));
  
  Logger.log("\nvalidateName('Nguyễn Văn A'):");
  Logger.log(JSON.stringify(Validators.validateName("Nguyễn Văn A"), null, 2));
  
  Logger.log("\nvalidateName('A'):");
  Logger.log(JSON.stringify(Validators.validateName("A"), null, 2));
  
  Logger.log("\nvalidateSalary('25 triệu'):");
  Logger.log(JSON.stringify(Validators.validateSalary("25 triệu"), null, 2));
  
  Logger.log("\nvalidateScore(85):");
  Logger.log(JSON.stringify(Validators.validateScore(85), null, 2));
  
  Logger.log("\nvalidateScore(150):");
  Logger.log(JSON.stringify(Validators.validateScore(150), null, 2));
  
  Logger.log("\nvalidateStatus('Đã tuyển'):");
  Logger.log(JSON.stringify(Validators.validateStatus("Đã tuyển"), null, 2));
  
  Logger.log("\nvalidateStatus('Invalid Status'):");
  Logger.log(JSON.stringify(Validators.validateStatus("Invalid Status"), null, 2));
  
  Logger.log("\nvalidatePriority(3):");
  Logger.log(JSON.stringify(Validators.validatePriority(3), null, 2));
  
  Logger.log("\nvalidatePriority(10):");
  Logger.log(JSON.stringify(Validators.validatePriority(10), null, 2));
  
  Logger.log("\n✅ Validators test completed!");
}