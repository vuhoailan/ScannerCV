/**
 * GeminiService.js
 * Service để tương tác với Gemini API với tính năng:
 * - Cache kết quả để tối ưu performance
 * - Rate limiting để tránh vượt quota
 * - Retry logic với exponential backoff
 * - Quota monitoring
 * 
 * @encoding UTF-8
 * @charset UTF-8
 */

var GeminiService = (function() {
  
  // ==================== STATISTICS TRACKING ====================
  var stats = {
    totalCalls: 0,
    cacheHits: 0,
    cacheMisses: 0,
    apiCalls: 0,
    retries: 0,
    errors: 0,
    totalAPITime: 0,
    totalCacheTime: 0,
    rateLimitHits: 0,
    quotaWarnings: 0
  };
  
  // ==================== RATE LIMITER ====================
  var RateLimiter = {
    callTimestamps: [],
    
    canMakeCall: function() {
      var now = Date.now();
      var oneMinuteAgo = now - 60000;
      
      // Lọc bỏ các call cũ hơn 1 phút
      this.callTimestamps = this.callTimestamps.filter(function(t) {
        return t > oneMinuteAgo;
      });
      
      var maxCallsPerMin = QUEUE_CONFIG.MAX_GEMINI_CALLS_PER_MIN || 14;
      return this.callTimestamps.length < maxCallsPerMin;
    },
    
    waitIfNeeded: function() {
      var attempts = 0;
      var maxAttempts = 30;
      
      while (!this.canMakeCall() && attempts < maxAttempts) {
        if (attempts === 0) {
          Logger.log("⏸️ Đạt giới hạn rate limit, đang chờ...");
          stats.rateLimitHits++;
        }
        Utilities.sleep(2000);
        attempts++;
      }
      
      if (attempts >= maxAttempts) {
        throw new Error("❌ Timeout: Đã chờ quá lâu do rate limit");
      }
      
      this.callTimestamps.push(Date.now());
    },
    
    reset: function() {
      this.callTimestamps = [];
    }
  };
  
  // ==================== QUOTA MONITOR ====================
  var QuotaMonitor = {
    
    getStorageKey: function() {
      return 'GEMINI_QUOTA_' + new Date().toDateString();
    },
    
    getDailyCalls: function() {
      try {
        var props = PropertiesService.getScriptProperties();
        var data = props.getProperty(this.getStorageKey());
        return data ? parseInt(data) : 0;
      } catch (e) {
        Logger.log("⚠️ Lỗi đọc quota: " + e);
        return 0;
      }
    },
    
    incrementCalls: function() {
      try {
        var props = PropertiesService.getScriptProperties();
        var current = this.getDailyCalls();
        props.setProperty(this.getStorageKey(), (current + 1).toString());
        
        var maxDaily = QUEUE_CONFIG.MAX_GEMINI_CALLS_PER_DAY || 1400;
        if (current >= maxDaily * 0.9) {
          stats.quotaWarnings++;
          Logger.log("⚠️ CẢNH BÁO: Đã dùng " + current + "/" + maxDaily + " quota hàng ngày!");
        }
      } catch (e) {
        Logger.log("⚠️ Lỗi cập nhật quota: " + e);
      }
    },
    
    canMakeCall: function() {
      var current = this.getDailyCalls();
      var maxDaily = QUEUE_CONFIG.MAX_GEMINI_CALLS_PER_DAY || 1400;
      return current < maxDaily;
    },
    
    getStatus: function() {
      var current = this.getDailyCalls();
      var maxDaily = QUEUE_CONFIG.MAX_GEMINI_CALLS_PER_DAY || 1400;
      return {
        used: current,
        max: maxDaily,
        remaining: maxDaily - current,
        percentage: Math.round((current / maxDaily) * 100)
      };
    }
  };
  
  // ==================== RETRY LOGIC ====================
  function callWithRetry(apiFunction, functionName) {
    var maxRetries = QUEUE_CONFIG.MAX_RETRIES || 3;
    var baseDelay = QUEUE_CONFIG.RETRY_DELAY_BASE_MS || 5000;
    
    for (var attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Kiểm tra quota trước khi gọi
        if (!QuotaMonitor.canMakeCall()) {
          throw new Error("QUOTA_EXHAUSTED: Đã hết quota hàng ngày");
        }
        
        // Chờ nếu cần để tránh rate limit
        RateLimiter.waitIfNeeded();
        
        // Thực hiện API call
        var result = apiFunction();
        
        // Tăng counter quota
        QuotaMonitor.incrementCalls();
        
        if (attempt > 0) {
          Logger.log("✅ Thành công: " + functionName + " sau " + attempt + " lần thử lại");
        }
        
        return result;
        
      } catch (error) {
        var errorMsg = error.toString();
        var isRateLimitError = errorMsg.indexOf('429') !== -1 || 
                               errorMsg.indexOf('quota') !== -1 ||
                               errorMsg.indexOf('rate limit') !== -1;
        
        var isQuotaError = errorMsg.indexOf('QUOTA_EXHAUSTED') !== -1;
        
        // Nếu hết quota thì throw luôn, không retry
        if (isQuotaError) {
          Logger.log("❌ Hết quota hàng ngày!");
          throw error;
        }
        
        // Nếu là rate limit error và còn retry thì đợi và thử lại
        if (isRateLimitError && attempt < maxRetries - 1) {
          var waitTime = baseDelay * Math.pow(2, attempt);
          Logger.log("⏳ Rate limit ở lần thử " + (attempt + 1) + ", đợi " + (waitTime/1000) + "s...");
          stats.retries++;
          Utilities.sleep(waitTime);
          continue;
        }
        
        // Nếu đã hết số lần retry thì throw error
        if (attempt === maxRetries - 1) {
          Logger.log("❌ Thất bại: " + functionName + " sau " + maxRetries + " lần thử");
          throw error;
        }
      }
    }
  }
  
  // ==================== PUBLIC API ====================
  return {
    
    /**
     * Trích xuất dữ liệu từ CV với cache
     * @param {string} text - Nội dung CV
     * @param {string} jd - Job Description (optional)
     * @returns {Object} Dữ liệu đã trích xuất
     */
    extractCVData: function(text, jd) {
      var startTime = Date.now();
      stats.totalCalls++;
      
      try {
        if (!text || text.trim() === "") {
          throw new Error("❌ Nội dung CV trống");
        }
        
        // Tạo cache key từ text hash và JD hash
        var textHash = this._hashString(text.substring(0, 500));
        var jdHash = jd ? this._hashString(jd.substring(0, 200)) : "no_jd";
        var cacheKey = CACHE_CONFIG.PREFIX_GEMINI + textHash + "_" + jdHash;
        
        // Thử lấy từ cache trước
        var cacheStart = Date.now();
        var cached = CacheService.get(cacheKey, true);
        stats.totalCacheTime += Date.now() - cacheStart;
        
        if (cached) {
          stats.cacheHits++;
          var totalTime = Date.now() - startTime;
          Logger.log("💾 Cache HIT (" + totalTime + "ms)");
          return cached;
        }
        
        // Không có trong cache -> gọi API
        stats.cacheMisses++;
        Logger.log("🔍 Cache MISS - Gọi API với retry logic");
        
        var self = this;
        var apiStart = Date.now();
        
        var result = callWithRetry(function() {
          return self._extractWithGeminiOriginal(text, jd);
        }, "extractCVData");
        
        var apiTime = Date.now() - apiStart;
        stats.totalAPITime += apiTime;
        stats.apiCalls++;
        
        Logger.log("✅ Gemini API hoàn thành trong " + apiTime + "ms");
        
        // Lưu vào cache
        if (result && Object.keys(result).length > 0) {
          CacheService.set(cacheKey, result, CACHE_CONFIG.GEMINI_TTL_SECONDS, true);
        }
        
        var totalTime = Date.now() - startTime;
        Logger.log("⏱️ Tổng thời gian: " + totalTime + "ms");
        
        return result;
        
      } catch (error) {
        stats.errors++;
        Logger.log("❌ Lỗi trích xuất Gemini: " + error);
        throw error;
      }
    },
    
    /**
     * Phân tích CV với reasoning (suy luận chi tiết)
     * @param {string} cvText - Nội dung CV
     * @param {string} jdText - Job Description
     * @returns {Object} Kết quả phân tích với reasoning
     */
    analyzeCV_WithReasoning: function(cvText, jdText) {
      var startTime = Date.now();
      stats.totalCalls++;
      
      try {
        if (!cvText || cvText.trim() === "") {
          throw new Error("❌ Nội dung CV trống");
        }
        
        // Tạo cache key riêng cho reasoning
        var textHash = this._hashString(cvText.substring(0, 500));
        var jdHash = jdText ? this._hashString(jdText.substring(0, 200)) : "no_jd";
        var cacheKey = CACHE_CONFIG.PREFIX_GEMINI + "REASONING_" + textHash + "_" + jdHash;
        
        // Thử lấy từ cache
        var cacheStart = Date.now();
        var cached = CacheService.get(cacheKey, true);
        stats.totalCacheTime += Date.now() - cacheStart;
        
        if (cached) {
          stats.cacheHits++;
          Logger.log("💾 Reasoning Cache HIT (" + (Date.now() - startTime) + "ms)");
          return cached;
        }
        
        // Không có cache -> gọi API
        stats.cacheMisses++;
        Logger.log("🔍 Reasoning Cache MISS - Gọi API");
        
        var self = this;
        var apiStart = Date.now();
        
        var result = callWithRetry(function() {
          return self._analyzeWithReasoning(cvText, jdText);
        }, "analyzeCV_WithReasoning");
        
        var apiTime = Date.now() - apiStart;
        stats.totalAPITime += apiTime;
        stats.apiCalls++;
        
        Logger.log("✅ Reasoning API hoàn thành trong " + apiTime + "ms");
        
        // Lưu vào cache
        if (result && Object.keys(result).length > 0) {
          CacheService.set(cacheKey, result, CACHE_CONFIG.GEMINI_TTL_SECONDS, true);
        }
        
        Logger.log("⏱️ Tổng thời gian reasoning: " + (Date.now() - startTime) + "ms");
        
        return result;
        
      } catch (error) {
        stats.errors++;
        Logger.log("❌ Lỗi phân tích CV: " + error);
        throw error;
      }
    },
    
    /**
     * Gọi Gemini API trực tiếp để phân tích với reasoning
     * @private
     */
    _analyzeWithReasoning: function(cvText, jdText) {
      try {
        var apiKey = getGeminiApiKey();
        if (!apiKey) {
          throw new Error("❌ Thiếu GEMINI_API_KEY trong cấu hình");
        }
        
        // Tạo prompt với reasoning
        var prompt = this._buildReasoningPrompt(cvText, jdText);
        
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=' + apiKey;
        
        var payload = {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 8192,
            responseMimeType: "application/json"
          }
        };
        
        var options = {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify(payload),
          muteHttpExceptions: true
        };
        
        Logger.log("🤖 Đang gọi Gemini API với reasoning...");
        var response = UrlFetchApp.fetch(url, options);
        var responseCode = response.getResponseCode();
        
        if (responseCode !== 200) {
          throw new Error("❌ Gemini API trả về lỗi " + responseCode + ": " + response.getContentText());
        }
        
        var data = JSON.parse(response.getContentText());
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
          throw new Error("❌ Response không hợp lệ từ Gemini");
        }
        
        var textContent = data.candidates[0].content.parts[0].text;
        var cleanedJSON = this._cleanJSON(textContent);
        
        try {
          return JSON.parse(cleanedJSON);
        } catch (e) {
          Logger.log("⚠️ Không parse được JSON, trả về text: " + cleanedJSON.substring(0, 200));
          throw new Error("❌ Không parse được JSON từ Gemini: " + e);
        }
        
      } catch (error) {
        Logger.log("❌ Lỗi _analyzeWithReasoning: " + error);
        throw error;
      }
    },
    
    /**
     * Gọi Gemini API trực tiếp (original method)
     * @private
     */
    _extractWithGeminiOriginal: function(text, jd) {
      try {
        var apiKey = getGeminiApiKey();
        if (!apiKey) {
          throw new Error("❌ Thiếu GEMINI_API_KEY trong cấu hình");
        }
        
        var prompt = this._buildPrompt(text, jd);
        
        var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=' + apiKey;
        
        var payload = {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.2,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 8192,
            responseMimeType: "application/json"
          }
        };
        
        var options = {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify(payload),
          muteHttpExceptions: true
        };
        
        Logger.log("🤖 Đang gọi Gemini API...");
        var response = UrlFetchApp.fetch(url, options);
        var responseCode = response.getResponseCode();
        
        if (responseCode !== 200) {
          throw new Error("❌ Gemini API trả về lỗi " + responseCode + ": " + response.getContentText());
        }
        
        var data = JSON.parse(response.getContentText());
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
          throw new Error("❌ Response không hợp lệ từ Gemini");
        }
        
        var textContent = data.candidates[0].content.parts[0].text;
        var cleanedJSON = this._cleanJSON(textContent);
        
        try {
          return JSON.parse(cleanedJSON);
        } catch (e) {
          Logger.log("⚠️ Không parse được JSON, trả về text: " + cleanedJSON.substring(0, 200));
          throw new Error("❌ Không parse được JSON từ Gemini: " + e);
        }
        
      } catch (error) {
        Logger.log("❌ Lỗi _extractWithGeminiOriginal: " + error);
        throw error;
      }
    },
    
    /**
     * Xây dựng prompt cho reasoning analysis
     * @private
     */
    _buildReasoningPrompt: function(cvText, jdText) {
      var maxLength = 25000;
      var truncatedCV = cvText.length > maxLength ? cvText.substring(0, maxLength) + "..." : cvText;
      var truncatedJD = jdText && jdText.length > 3000 ? jdText.substring(0, 3000) + "..." : jdText;
      
      var prompt = "";
      
      prompt += "BẠN LÀ CHUYÊN GIA PHÂN TÍCH CV VỚI REASONING LOGIC\n\n";
      
      prompt += "NHIỆM VỤ:\n";
      prompt += "1. Phân tích CV và JD một cách chi tiết\n";
      prompt += "2. Đưa ra suy luận (reasoning) cho mỗi đánh giá\n";
      prompt += "3. Chấm điểm dựa trên độ phù hợp với JD\n";
      prompt += "4. Đánh giá red flags và khuyến nghị gọi điện\n\n";
      
      prompt += "CV:\n" + truncatedCV + "\n\n";
      
      if (truncatedJD) {
        prompt += "JOB DESCRIPTION:\n" + truncatedJD + "\n\n";
      }
      
      prompt += "TIÊU CHÍ ĐÁNH GIÁ:\n\n";
      
      prompt += "1. AI SCORE (0-100):\n";
      prompt += "   - 90-100: Xuất sắc, ưu tiên cao nhất\n";
      prompt += "   - 80-89: Tốt, đáng xem xét\n";
      prompt += "   - 60-79: Trung bình, cần đánh giá thêm\n";
      prompt += "   - 40-59: Thấp, ít phù hợp\n";
      prompt += "   - 0-39: Rất thấp, không phù hợp\n\n";
      
      prompt += "2. CALL PRIORITY (1-5):\n";
      prompt += "   - 1: Khẩn cấp, gọi ngay\n";
      prompt += "   - 2: Cao, gọi trong 1-2 ngày\n";
      prompt += "   - 3: Trung bình, gọi trong tuần\n";
      prompt += "   - 4: Thấp, xem xét sau\n";
      prompt += "   - 5: Rất thấp, không cần gọi\n\n";
      
      prompt += "3. RED FLAGS (Cảnh báo):\n";
      prompt += "   - Thiếu thông tin liên hệ\n";
      prompt += "   - Thiếu kinh nghiệm\n";
      prompt += "   - Nhảy việc thường xuyên\n";
      prompt += "   - Không phù hợp với JD\n";
      prompt += "   - CV chất lượng kém\n\n";
      
      prompt += "YÊU CẦU OUTPUT (JSON FLAT STRUCTURE):\n\n";
      prompt += "{\n";
      prompt += '  "aiScore": 75,\n';
      prompt += '  "strengths": ["Điểm mạnh 1", "Điểm mạnh 2", "Điểm mạnh 3"],\n';
      prompt += '  "weaknesses": ["Điểm yếu 1", "Điểm yếu 2"],\n';
      prompt += '  "redFlags": ["Red flag 1", "Red flag 2"],\n';
      prompt += '  "summary": "Tóm tắt ngắn gọn về ứng viên (2-3 câu)",\n';
      prompt += '  "notes": "Ghi chú chi tiết về phân tích, lý do chấm điểm, khuyến nghị phỏng vấn",\n';
      prompt += '  "mustCall": true,\n';
      prompt += '  "callPriority": 2,\n';
      prompt += '  "tags": ["top-candidate", "experienced", "jd-match"]\n';
      prompt += '}\n\n';
      
      prompt += "LƯU Ý QUAN TRỌNG:\n";
      prompt += "- Trả về JSON thuần, KHÔNG có markdown code block\n";
      prompt += "- strengths: Mảng 3-5 điểm mạnh cụ thể\n";
      prompt += "- weaknesses: Mảng 2-4 điểm yếu cần cải thiện\n";
      prompt += "- redFlags: Mảng các cảnh báo (có thể rỗng [])\n";
      prompt += "- summary: Tóm tắt ngắn 2-3 câu về ứng viên\n";
      prompt += "- notes: Phân tích chi tiết, lý do chấm điểm, khuyến nghị\n";
      prompt += "- mustCall: true nếu aiScore >= 75 và ít red flags\n";
      prompt += "- callPriority: 1-2 nếu xuất sắc, 3 nếu trung bình, 4-5 nếu thấp\n";
      prompt += "- tags: Mảng các tag phân loại (top-candidate, experienced, junior, jd-match...)\n\n";
      
      prompt += "QUAN TRỌNG:\n";
      prompt += "- Phân tích phải cụ thể, dựa trên dữ liệu thực tế từ CV\n";
      prompt += "- Điểm số phải phản ánh chính xác độ phù hợp với JD\n";
      prompt += "- Notes phải đầy đủ thông tin để HR hiểu lý do đánh giá\n";
      
      return prompt;
    },
    
    /**
     * Xây dựng prompt để extract CV data
     * @private
     */
    _buildPrompt: function(text, jd) {
      var maxLength = 25000;
      var truncatedText = text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
      
      var EDUCATION_LEVELS = [
        "Trung học", "Trung cấp", "Cao đẳng", "Đại học", 
        "Thạc sĩ", "Tiến sĩ", "Khác"
      ];
      
      var prompt = "";
      
      if (jd && jd.trim() !== "") {
        // Có JD -> extract + chấm điểm
        prompt += "BẠN LÀ CHUYÊN GIA ĐÁNH GIÁ CV\n\n";
        
        prompt += "NHIỆM VỤ:\n";
        prompt += "1. Trích xuất thông tin từ CV\n";
        prompt += "2. So sánh với JD và chấm điểm độ phù hợp\n\n";
        
        prompt += "CV:\n" + truncatedText + "\n\n";
        prompt += "JOB DESCRIPTION:\n" + jd + "\n\n";
        
        prompt += "TIÊU CHÍ CHẤM ĐIỂM (0-100):\n\n";
        
        prompt += "   80-100 điểm: XUẤT SẮC ⭐⭐⭐\n";
        prompt += "      - Đáp ứng hoàn hảo JD\n";
        prompt += "      - Có kinh nghiệm vượt trội\n";
        prompt += "      - Ưu tiên mời phỏng vấn ngay\n\n";
        
        prompt += "   60-79 điểm: TỐT ⭐⭐\n";
        prompt += "      - Đáp ứng tốt yêu cầu JD\n";
        prompt += "      - Có thể training thêm\n\n";
        
        prompt += "   40-59 điểm: TRUNG BÌNH ⭐\n";
        prompt += "      - Đáp ứng một phần yêu cầu\n";
        prompt += "      - Thiếu nhiều kỹ năng quan trọng\n";
        prompt += "      - Cần cân nhắc kỹ\n\n";
        
        prompt += "   0-39 điểm: KHÔNG PHÙ HỢP ❌\n";
        prompt += "      - Không match JD\n";
        prompt += "      - Thiếu kinh nghiệm cần thiết\n";
        prompt += "      - Không nên gọi\n\n";
        
        prompt += "OUTPUT FORMAT (JSON THUẦN):\n\n";
        
        prompt += "{\n";
        prompt += '  "fullName": "Nguyễn Văn A",\n';
        prompt += '  "email": "nguyenvana@gmail.com",\n';
        prompt += '  "phone": "0901234567",\n';
        prompt += '  "dob": "15/03/1995",\n';
        prompt += '  "gender": "Nam",\n';
        prompt += '  "address": "123 Nguyễn Huệ, Q1",\n';
        prompt += '  "city": "Hồ Chí Minh",\n';
        prompt += '  "educationLevel": "Đại học",\n';
        prompt += '  "expectedSalary": "15-20 triệu",\n';
        prompt += '  "aiScore": 75\n';
        prompt += "}\n\n";
        
        prompt += "LƯU Ý QUAN TRỌNG:\n";
        prompt += "- ĐỪNG BỎ QUA fullName, email, phone - BẮT BUỘC PHẢI CÓ\n";
        prompt += "- ĐỪNG CẮT NGẮN email hoặc tên - PHẢI ĐẦY ĐỦ\n";
        prompt += "- Trả về JSON thuần, KHÔNG có markdown\n";
        prompt += "- Nếu thực sự không tìm thấy info → để \"\" (KHÔNG BÍA)\n";
        prompt += "- educationLevel CHỈ chọn từ: " + EDUCATION_LEVELS.join(", ") + "\n";
        
      } else {
        // Không có JD -> chỉ extract
        prompt += "NHIỆM VỤ: TRÍCH XUẤT THÔNG TIN TỪ CV\n\n";
        
        prompt += "CV CONTENT:\n";
        prompt += truncatedText + "\n\n";
        
        prompt += "YÊU CẦU TRÍCH XUẤT:\n\n";
        
        prompt += "QUAN TRỌNG - PHẢI TRÍCH XUẤT ĐẦY ĐỦ:\n\n";
        
        prompt += "1. fullName (Họ tên ĐẦY ĐỦ):\n";
        prompt += "   - Tìm kỹ trong CV, thường ở đầu trang\n";
        prompt += "   - VD: \"Nguyễn Văn A\", \"TRẦN THỊ B\"\n";
        prompt += "   - KHÔNG ĐỂ TRỐNG nếu có tên trong CV\n\n";
        
        prompt += "2. email (Email ĐẦY ĐỦ):\n";
        prompt += "   - Lấy toàn bộ email, không cắt bớt\n";
        prompt += "   - VD: \"contact@example.com\"\n\n";
        
        prompt += "3. phone (Số điện thoại ĐẦY ĐỦ):\n";
        prompt += "   - VD: \"0901234567\", \"(+84) 901234567\"\n\n";
        
        prompt += "4. Thông tin bổ sung:\n";
        prompt += "   - dob: Ngày sinh (dd/mm/yyyy)\n";
        prompt += "   - gender: \"Nam\" hoặc \"Nữ\"\n";
        prompt += "   - address: Địa chỉ\n";
        prompt += "   - city: Tỉnh/TP\n";
        prompt += "   - educationLevel: " + EDUCATION_LEVELS.join(", ") + "\n";
        prompt += "   - expectedSalary: Lương mong muốn\n";
        prompt += "   - aiScore: 0 (vì không có JD để chấm)\n\n";
        
        prompt += "OUTPUT FORMAT (JSON THUẦN):\n\n";
        
        prompt += "{\n";
        prompt += '  "fullName": "Nguyễn Văn A",\n';
        prompt += '  "email": "nguyenvana@gmail.com",\n';
        prompt += '  "phone": "0901234567",\n';
        prompt += '  "dob": "15/03/1995",\n';
        prompt += '  "gender": "Nam",\n';
        prompt += '  "address": "123 Nguyễn Huệ, Q1, HCM",\n';
        prompt += '  "city": "Hồ Chí Minh",\n';
        prompt += '  "educationLevel": "Đại học",\n';
        prompt += '  "expectedSalary": "15-20 triệu",\n';
        prompt += '  "aiScore": 0\n';
        prompt += "}\n\n";
        
        prompt += "LƯU Ý:\n";
        prompt += "- Trả về JSON thuần, KHÔNG có markdown\n";
        prompt += "- ĐỪNG BỎ QUA fullName, email, phone\n";
        prompt += "- Nếu không tìm thấy → để \"\" (KHÔNG BÍA)\n";
        prompt += "- educationLevel CHỈ chọn: " + EDUCATION_LEVELS.join(", ") + "\n";
        prompt += "- gender CHỈ \"Nam\" hoặc \"Nữ\"\n";
      }
      
      return prompt;
    },
    
    /**
     * Làm sạch JSON response từ Gemini
     * @private
     */
    _cleanJSON: function(text) {
      var cleaned = text.replace(/```json\n?/g, "").replace(/\n?```/g, "");
      cleaned = cleaned.replace(/^\*\*.*?\*\*\n?/gm, "");
      cleaned = cleaned.trim();
      
      if (!cleaned.startsWith("{")) {
        var jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          cleaned = jsonMatch[0];
        }
      }
      
      return cleaned;
    },
    
    /**
     * Hash một string để tạo cache key
     * @private
     */
    _hashString: function(str) {
      if (!str) return "empty";
      
      var hash = 0;
      for (var i = 0; i < str.length; i++) {
        var char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      
      return Math.abs(hash).toString(36);
    },
    
    /**
     * Extract CV data mà không dùng cache (debug mode)
     */
    extractNoCache: function(text, jd) {
      Logger.log("🔧 Gemini debug mode (không dùng cache)");
      return this._extractWithGeminiOriginal(text, jd);
    },
    
    /**
     * Xóa toàn bộ cache của Gemini
     */
    clearCache: function() {
      return CacheService.clearAll(CACHE_CONFIG.PREFIX_GEMINI);
    },
    
    /**
     * Lấy thống kê cơ bản
     */
    getStats: function() {
      var hitRate = 0;
      if (stats.totalCalls > 0) {
        hitRate = Math.round((stats.cacheHits / stats.totalCalls) * 100);
      }
      
      var avgAPITime = stats.apiCalls > 0 
        ? Math.round(stats.totalAPITime / stats.apiCalls) 
        : 0;
      
      var avgCacheTime = stats.cacheHits > 0 
        ? Math.round(stats.totalCacheTime / stats.cacheHits) 
        : 0;
      
      var speedup = avgAPITime > 0 && avgCacheTime > 0
        ? Math.round(avgAPITime / avgCacheTime)
        : 0;
      
      return {
        totalCalls: stats.totalCalls,
        cacheHits: stats.cacheHits,
        cacheMisses: stats.cacheMisses,
        hitRate: hitRate,
        apiCalls: stats.apiCalls,
        retries: stats.retries,
        errors: stats.errors,
        avgAPITime: avgAPITime,
        avgCacheTime: avgCacheTime,
        speedup: speedup + "x",
        totalAPITime: stats.totalAPITime,
        totalCacheTime: stats.totalCacheTime
      };
    },
    
    /**
     * Lấy trạng thái quota
     */
    getQuotaStatus: function() {
      return QuotaMonitor.getStatus();
    },
    
    /**
     * Lấy trạng thái rate limiter
     */
    getRateLimiterStatus: function() {
      return {
        callsInLastMinute: RateLimiter.callTimestamps.length,
        canMakeCall: RateLimiter.canMakeCall()
      };
    },
    
    /**
     * Lấy thống kê chi tiết
     */
    getDetailedStats: function() {
      var quota = QuotaMonitor.getStatus();
      return {
        totalCalls: stats.totalCalls,
        cacheHits: stats.cacheHits,
        cacheMisses: stats.cacheMisses,
        apiCalls: stats.apiCalls,
        retries: stats.retries,
        errors: stats.errors,
        rateLimitHits: stats.rateLimitHits,
        quotaWarnings: stats.quotaWarnings,
        cacheHitRate: stats.totalCalls > 0 ? Math.round((stats.cacheHits / stats.totalCalls) * 100) : 0,
        avgAPITime: stats.apiCalls > 0 ? Math.round(stats.totalAPITime / stats.apiCalls) : 0,
        quota: quota
      };
    },
    
    /**
     * Reset rate limiter
     */
    resetRateLimiter: function() {
      RateLimiter.reset();
      Logger.log("🔄 Rate limiter đã được reset");
    },
    
    /**
     * Lấy báo cáo thống kê dạng text
     */
    getReport: function() {
      var s = this.getStats();
      
      var report = "\n";
      report += "═══════════════════════════════════════════\n";
      report += "📊 GEMINI SERVICE STATISTICS\n";
      report += "═══════════════════════════════════════════\n\n";
      
      report += "📞 Calls:\n";
      report += "  • Tổng số calls: " + s.totalCalls + "\n";
      report += "  • Cache hits: " + s.cacheHits + " (" + s.hitRate + "%)\n";
      report += "  • Cache misses: " + s.cacheMisses + "\n";
      report += "  • API calls: " + s.apiCalls + "\n";
      report += "  • Retries: " + s.retries + "\n";
      report += "  • Errors: " + s.errors + "\n\n";
      
      report += "⚡ Performance:\n";
      report += "  • Avg API time: " + s.avgAPITime + "ms\n";
      report += "  • Avg cache time: " + s.avgCacheTime + "ms\n";
      report += "  • Speed improvement: " + s.speedup + "\n\n";
      
      report += "⏱️ Total Time:\n";
      report += "  • API processing: " + Math.round(s.totalAPITime / 1000) + "s\n";
      report += "  • Cache retrieval: " + Math.round(s.totalCacheTime / 1000) + "s\n\n";
      
      report += "💰 Cost Savings:\n";
      report += "  • API calls saved: " + s.cacheHits + " (~" + s.hitRate + "% reduction)\n";
      report += "  • Estimated cost reduction: " + s.hitRate + "%\n\n";
      
      report += "═══════════════════════════════════════════\n";
      
      return report;
    },
    
    /**
     * Reset toàn bộ thống kê
     */
    resetStats: function() {
      stats = {
        totalCalls: 0,
        cacheHits: 0,
        cacheMisses: 0,
        apiCalls: 0,
        retries: 0,
        errors: 0,
        totalAPITime: 0,
        totalCacheTime: 0,
        rateLimitHits: 0,
        quotaWarnings: 0
      };
      Logger.log("🔄 Thống kê Gemini đã được reset");
    }
  };
  
})();