var AI_Engine = (function() {
  
  var SCORING_WEIGHTS = {
    EDUCATION: 0.20,
    EXPERIENCE: 0.35,
    SKILLS: 0.25,
    RELEVANCE: 0.20
  };
  
  var PRIORITY_THRESHOLDS = {
    CRITICAL: 90,
    HIGH: 75,
    MEDIUM: 60,
    LOW: 40
  };
  
  var RED_FLAG_KEYWORDS = [
    "thiếu kinh nghiệm",
    "không rõ ràng",
    "nhảy việc",
    "gap trong cv",
    "không liên quan",
    "chất lượng kém"
  ];
  
  return {
    
    enrichCV: function(basicData, jdText) {
      try {
        if (!basicData) {
          throw new Error("Missing basic data");
        }
        
        var cvText = this._buildCVText(basicData);
        
        var aiScore = this.calculateAIScore(basicData, jdText);
        var matching = this.matchWithJD(basicData, jdText);
        var redFlags = this.detectRedFlags(basicData, jdText);
        var priority = this.calculatePriority(aiScore, redFlags);
        var mustCall = this._shouldCall(aiScore, redFlags, priority);
        var insights = this.generateInsights(basicData, jdText, aiScore, matching);
        var tags = this._generateTags(basicData, jdText, aiScore);
        var strengths = this._analyzeStrengths(basicData, jdText);
        var weaknesses = this._analyzeWeaknesses(basicData, jdText);
        
        return {
          fullName: basicData.fullName || "",
          email: basicData.email || "",
          phone: basicData.phone || "",
          dob: basicData.dob || "",
          gender: basicData.gender || "",
          address: basicData.address || "",
          city: basicData.city || "",
          educationLevel: basicData.educationLevel || "",
          expectedSalary: basicData.expectedSalary || "",
          
          aiScore: aiScore,
          matching: matching,
          redFlags: redFlags,
          priority: priority,
          mustCall: mustCall,
          insights: insights,
          tags: tags,
          strengths: strengths,
          weaknesses: weaknesses,
          summary: this._generateSummary(basicData, aiScore, strengths, weaknesses)
        };
        
      } catch (error) {
        Logger.log("❌ AI_Engine.enrichCV error: " + error);
        throw error;
      }
    },
    
    calculateAIScore: function(basicData, jdText) {
      try {
        if (!basicData) {
          return 0;
        }
        
        var educationScore = this._scoreEducation(basicData.educationLevel);
        var experienceScore = this._scoreExperience(basicData);
        var skillsScore = this._scoreSkills(basicData, jdText);
        var relevanceScore = this._scoreRelevance(basicData, jdText);
        
        var totalScore = 
          educationScore * SCORING_WEIGHTS.EDUCATION +
          experienceScore * SCORING_WEIGHTS.EXPERIENCE +
          skillsScore * SCORING_WEIGHTS.SKILLS +
          relevanceScore * SCORING_WEIGHTS.RELEVANCE;
        
        return Math.round(totalScore);
        
      } catch (error) {
        Logger.log("❌ AI_Engine.calculateAIScore error: " + error);
        return 0;
      }
    },
    
    matchWithJD: function(basicData, jdText) {
      try {
        if (!jdText || jdText.trim() === "") {
          return {
            matchPercentage: 0,
            matchedKeywords: [],
            missingKeywords: [],
            details: "Không có JD để so sánh"
          };
        }
        
        var cvText = this._buildCVText(basicData);
        
        var jdKeywords = this._extractKeywords(jdText);
        var cvKeywords = this._extractKeywords(cvText);
        
        var matchedKeywords = [];
        var missingKeywords = [];
        
        for (var i = 0; i < jdKeywords.length; i++) {
          var keyword = jdKeywords[i];
          
          var found = false;
          for (var j = 0; j < cvKeywords.length; j++) {
            if (cvKeywords[j].toLowerCase().indexOf(keyword.toLowerCase()) >= 0 ||
                keyword.toLowerCase().indexOf(cvKeywords[j].toLowerCase()) >= 0) {
              found = true;
              break;
            }
          }
          
          if (found) {
            matchedKeywords.push(keyword);
          } else {
            missingKeywords.push(keyword);
          }
        }
        
        var matchPercentage = jdKeywords.length > 0 
          ? Math.round((matchedKeywords.length / jdKeywords.length) * 100)
          : 0;
        
        return {
          matchPercentage: matchPercentage,
          matchedKeywords: matchedKeywords.slice(0, 10),
          missingKeywords: missingKeywords.slice(0, 10),
          details: this._getMatchDetails(matchPercentage)
        };
        
      } catch (error) {
        Logger.log("❌ AI_Engine.matchWithJD error: " + error);
        return {
          matchPercentage: 0,
          matchedKeywords: [],
          missingKeywords: [],
          details: "Lỗi phân tích"
        };
      }
    },
    
    detectRedFlags: function(basicData, jdText) {
      try {
        var flags = [];
        
        if (!basicData.fullName || basicData.fullName.trim() === "") {
          flags.push("Thiếu họ tên");
        }
        
        if (!basicData.email || basicData.email.trim() === "") {
          flags.push("Thiếu email");
        }
        
        if (!basicData.phone || basicData.phone.trim() === "") {
          flags.push("Thiếu số điện thoại");
        }
        
        if (!basicData.educationLevel || basicData.educationLevel === "") {
          flags.push("Không có thông tin học vấn");
        }
        
        var cvText = this._buildCVText(basicData).toLowerCase();
        
        if (cvText.length < 100) {
          flags.push("CV quá ngắn, thiếu thông tin");
        }
        
        if (jdText && jdText.trim() !== "") {
          var matching = this.matchWithJD(basicData, jdText);
          
          if (matching.matchPercentage < 30) {
            flags.push("Độ phù hợp với JD rất thấp (" + matching.matchPercentage + "%)");
          }
          
          if (matching.missingKeywords.length > 5) {
            flags.push("Thiếu nhiều kỹ năng yêu cầu");
          }
        }
        
        var experienceYears = this._extractExperienceYears(cvText);
        if (experienceYears === 0) {
          flags.push("Không có hoặc thiếu kinh nghiệm");
        }
        
        if (this._hasFrequentJobChanges(cvText)) {
          flags.push("Nhảy việc thường xuyên");
        }
        
        return flags;
        
      } catch (error) {
        Logger.log("❌ AI_Engine.detectRedFlags error: " + error);
        return [];
      }
    },
    
    calculatePriority: function(aiScore, redFlags) {
      try {
        if (redFlags.length > 3) {
          return 5;
        }
        
        if (aiScore >= PRIORITY_THRESHOLDS.CRITICAL) {
          return 1;
        } else if (aiScore >= PRIORITY_THRESHOLDS.HIGH) {
          return 2;
        } else if (aiScore >= PRIORITY_THRESHOLDS.MEDIUM) {
          return 3;
        } else if (aiScore >= PRIORITY_THRESHOLDS.LOW) {
          return 4;
        } else {
          return 5;
        }
        
      } catch (error) {
        Logger.log("❌ AI_Engine.calculatePriority error: " + error);
        return 3;
      }
    },
    
    generateInsights: function(basicData, jdText, aiScore, matching) {
      try {
        var insights = [];
        
        if (aiScore >= 85) {
          insights.push("Ứng viên có điểm số rất cao, phù hợp tốt với yêu cầu");
        } else if (aiScore >= 70) {
          insights.push("Ứng viên có điểm số tốt, đáng xem xét");
        } else if (aiScore >= 50) {
          insights.push("Ứng viên có điểm số trung bình, cần đánh giá thêm");
        } else {
          insights.push("Ứng viên có điểm số thấp, có thể không phù hợp");
        }
        
        if (matching && matching.matchPercentage > 0) {
          if (matching.matchPercentage >= 80) {
            insights.push("Độ phù hợp với JD rất cao (" + matching.matchPercentage + "%)");
          } else if (matching.matchPercentage >= 60) {
            insights.push("Độ phù hợp với JD khá tốt (" + matching.matchPercentage + "%)");
          } else if (matching.matchPercentage >= 40) {
            insights.push("Độ phù hợp với JD ở mức trung bình (" + matching.matchPercentage + "%)");
          } else {
            insights.push("Độ phù hợp với JD thấp (" + matching.matchPercentage + "%)");
          }
        }
        
        var educationLevel = basicData.educationLevel || "";
        if (educationLevel.toLowerCase().indexOf("đại học") >= 0) {
          insights.push("Có bằng đại học");
        } else if (educationLevel.toLowerCase().indexOf("cao đẳng") >= 0) {
          insights.push("Có bằng cao đẳng");
        }
        
        var cvText = this._buildCVText(basicData).toLowerCase();
        var experienceYears = this._extractExperienceYears(cvText);
        
        if (experienceYears >= 5) {
          insights.push("Có kinh nghiệm " + experienceYears + "+ năm");
        } else if (experienceYears >= 2) {
          insights.push("Có kinh nghiệm " + experienceYears + " năm");
        } else if (experienceYears === 0) {
          insights.push("Fresher hoặc ít kinh nghiệm");
        }
        
        return insights;
        
      } catch (error) {
        Logger.log("❌ AI_Engine.generateInsights error: " + error);
        return [];
      }
    },
    
    _scoreEducation: function(educationLevel) {
      if (!educationLevel) return 50;
      
      var level = educationLevel.toLowerCase();
      
      if (level.indexOf("thạc sĩ") >= 0 || level.indexOf("tiến sĩ") >= 0) {
        return 100;
      } else if (level.indexOf("đại học") >= 0) {
        return 85;
      } else if (level.indexOf("cao đẳng") >= 0) {
        return 70;
      } else if (level.indexOf("trung cấp") >= 0) {
        return 55;
      } else {
        return 40;
      }
    },
    
    _scoreExperience: function(basicData) {
      var cvText = this._buildCVText(basicData).toLowerCase();
      var years = this._extractExperienceYears(cvText);
      
      if (years >= 10) {
        return 100;
      } else if (years >= 5) {
        return 85;
      } else if (years >= 3) {
        return 70;
      } else if (years >= 1) {
        return 55;
      } else {
        return 30;
      }
    },
    
    _scoreSkills: function(basicData, jdText) {
      if (!jdText || jdText.trim() === "") {
        return 60;
      }
      
      var matching = this.matchWithJD(basicData, jdText);
      return matching.matchPercentage;
    },
    
    _scoreRelevance: function(basicData, jdText) {
      if (!jdText || jdText.trim() === "") {
        return 60;
      }
      
      var cvText = this._buildCVText(basicData).toLowerCase();
      var jdLower = jdText.toLowerCase();
      
      var commonTerms = [
        "kinh nghiệm", "kỹ năng", "quản lý", "phát triển",
        "dự án", "team", "khách hàng", "sales", "marketing"
      ];
      
      var matchCount = 0;
      for (var i = 0; i < commonTerms.length; i++) {
        if (cvText.indexOf(commonTerms[i]) >= 0 && jdLower.indexOf(commonTerms[i]) >= 0) {
          matchCount++;
        }
      }
      
      return Math.min(100, Math.round((matchCount / commonTerms.length) * 100) + 40);
    },
    
    _buildCVText: function(basicData) {
      var parts = [];
      
      if (basicData.fullName) parts.push(basicData.fullName);
      if (basicData.email) parts.push(basicData.email);
      if (basicData.phone) parts.push(basicData.phone);
      if (basicData.address) parts.push(basicData.address);
      if (basicData.city) parts.push(basicData.city);
      if (basicData.educationLevel) parts.push(basicData.educationLevel);
      if (basicData.expectedSalary) parts.push(basicData.expectedSalary);
      
      return parts.join(" ");
    },
    
    _extractKeywords: function(text) {
      if (!text) return [];
      
      var words = text.toLowerCase()
        .replace(/[^\w\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, " ")
        .split(/\s+/);
      
      var stopWords = [
        "và", "của", "có", "được", "trong", "với", "cho", "để", "các", "một",
        "là", "này", "đó", "khi", "về", "theo", "từ", "trên", "bởi", "những"
      ];
      
      var keywords = [];
      var seen = {};
      
      for (var i = 0; i < words.length; i++) {
        var word = words[i].trim();
        
        if (word.length > 2 && 
            stopWords.indexOf(word) === -1 && 
            !seen[word]) {
          keywords.push(word);
          seen[word] = true;
        }
      }
      
      return keywords.slice(0, 50);
    },
    
    _extractExperienceYears: function(cvText) {
      if (!cvText) return 0;
      
      var patterns = [
        /(\d+)\s*(?:năm|year)/gi,
        /kinh\s*nghiệm\s*(\d+)/gi,
        /(\d+)\+\s*(?:năm|year)/gi
      ];
      
      var maxYears = 0;
      
      for (var i = 0; i < patterns.length; i++) {
        var matches = cvText.match(patterns[i]);
        if (matches) {
          for (var j = 0; j < matches.length; j++) {
            var numMatch = matches[j].match(/\d+/);
            if (numMatch) {
              var years = parseInt(numMatch[0]);
              if (years > maxYears && years < 50) {
                maxYears = years;
              }
            }
          }
        }
      }
      
      return maxYears;
    },
    
    _hasFrequentJobChanges: function(cvText) {
      if (!cvText) return false;
      
      var jobChangePatterns = [
        /nhảy\s*việc/gi,
        /thay\s*đổi\s*công\s*việc/gi,
        /chuyển\s*việc/gi
      ];
      
      for (var i = 0; i < jobChangePatterns.length; i++) {
        if (cvText.match(jobChangePatterns[i])) {
          return true;
        }
      }
      
      var companyMentions = (cvText.match(/công\s*ty/gi) || []).length;
      if (companyMentions > 4) {
        return true;
      }
      
      return false;
    },
    
    _shouldCall: function(aiScore, redFlags, priority) {
      if (redFlags.length > 3) {
        return false;
      }
      
      if (aiScore >= 80 && priority <= 2) {
        return true;
      }
      
      if (aiScore >= 70 && priority === 1) {
        return true;
      }
      
      return false;
    },
    
    _getMatchDetails: function(matchPercentage) {
      if (matchPercentage >= 80) {
        return "Rất phù hợp với yêu cầu JD";
      } else if (matchPercentage >= 60) {
        return "Khá phù hợp với JD";
      } else if (matchPercentage >= 40) {
        return "Phù hợp một phần với JD";
      } else {
        return "Ít phù hợp với JD";
      }
    },
    
    _generateTags: function(basicData, jdText, aiScore) {
      var tags = [];
      
      if (aiScore >= 85) {
        tags.push("top-candidate");
      } else if (aiScore >= 70) {
        tags.push("good-fit");
      } else if (aiScore < 50) {
        tags.push("low-score");
      }
      
      var cvText = this._buildCVText(basicData).toLowerCase();
      var experienceYears = this._extractExperienceYears(cvText);
      
      if (experienceYears >= 5) {
        tags.push("experienced");
      } else if (experienceYears >= 2) {
        tags.push("mid-level");
      } else {
        tags.push("junior");
      }
      
      var educationLevel = (basicData.educationLevel || "").toLowerCase();
      if (educationLevel.indexOf("đại học") >= 0) {
        tags.push("university");
      } else if (educationLevel.indexOf("cao đẳng") >= 0) {
        tags.push("college");
      }
      
      if (jdText && jdText.trim() !== "") {
        var matching = this.matchWithJD(basicData, jdText);
        if (matching.matchPercentage >= 70) {
          tags.push("jd-match");
        }
      }
      
      return tags;
    },
    
    _analyzeStrengths: function(basicData, jdText) {
      var strengths = [];
      
      var educationLevel = (basicData.educationLevel || "").toLowerCase();
      if (educationLevel.indexOf("thạc sĩ") >= 0 || educationLevel.indexOf("tiến sĩ") >= 0) {
        strengths.push("Trình độ học vấn cao (Thạc sĩ/Tiến sĩ)");
      } else if (educationLevel.indexOf("đại học") >= 0) {
        strengths.push("Có bằng đại học");
      }
      
      var cvText = this._buildCVText(basicData).toLowerCase();
      var experienceYears = this._extractExperienceYears(cvText);
      
      if (experienceYears >= 5) {
        strengths.push("Kinh nghiệm làm việc dày dặn (" + experienceYears + "+ năm)");
      } else if (experienceYears >= 3) {
        strengths.push("Có kinh nghiệm làm việc (" + experienceYears + " năm)");
      }
      
      if (jdText && jdText.trim() !== "") {
        var matching = this.matchWithJD(basicData, jdText);
        
        if (matching.matchPercentage >= 70) {
          strengths.push("Kỹ năng phù hợp cao với JD (" + matching.matchPercentage + "%)");
        }
        
        if (matching.matchedKeywords.length > 5) {
          strengths.push("Có nhiều kỹ năng yêu cầu: " + matching.matchedKeywords.slice(0, 3).join(", "));
        }
      }
      
      if (basicData.expectedSalary && basicData.expectedSalary !== "") {
        strengths.push("Có kỳ vọng lương rõ ràng");
      }
      
      return strengths.slice(0, 5);
    },
    
    _analyzeWeaknesses: function(basicData, jdText) {
      var weaknesses = [];
      
      if (!basicData.educationLevel || basicData.educationLevel === "") {
        weaknesses.push("Không có thông tin học vấn");
      }
      
      var cvText = this._buildCVText(basicData).toLowerCase();
      var experienceYears = this._extractExperienceYears(cvText);
      
      if (experienceYears === 0) {
        weaknesses.push("Không có hoặc thiếu kinh nghiệm làm việc");
      } else if (experienceYears < 2) {
        weaknesses.push("Kinh nghiệm còn ít");
      }
      
      if (jdText && jdText.trim() !== "") {
        var matching = this.matchWithJD(basicData, jdText);
        
        if (matching.matchPercentage < 50) {
          weaknesses.push("Độ phù hợp với JD thấp (" + matching.matchPercentage + "%)");
        }
        
        if (matching.missingKeywords.length > 3) {
          weaknesses.push("Thiếu một số kỹ năng: " + matching.missingKeywords.slice(0, 3).join(", "));
        }
      }
      
      if (cvText.length < 100) {
        weaknesses.push("Thông tin CV quá ngắn, chưa đầy đủ");
      }
      
      if (!basicData.expectedSalary || basicData.expectedSalary === "") {
        weaknesses.push("Chưa có kỳ vọng lương");
      }
      
      return weaknesses.slice(0, 5);
    },
    
    _generateSummary: function(basicData, aiScore, strengths, weaknesses) {
      var parts = [];
      
      var name = basicData.fullName || "Ứng viên";
      
      if (aiScore >= 85) {
        parts.push(name + " là ứng viên xuất sắc với điểm số " + aiScore + "/100.");
      } else if (aiScore >= 70) {
        parts.push(name + " là ứng viên tốt với điểm số " + aiScore + "/100.");
      } else if (aiScore >= 50) {
        parts.push(name + " là ứng viên trung bình với điểm số " + aiScore + "/100.");
      } else {
        parts.push(name + " có điểm số thấp (" + aiScore + "/100), cần xem xét kỹ.");
      }
      
      if (strengths.length > 0) {
        parts.push("Điểm mạnh: " + strengths[0] + ".");
      }
      
      if (weaknesses.length > 0) {
        parts.push("Điểm cần cải thiện: " + weaknesses[0] + ".");
      }
      
      return parts.join(" ");
    }
    
  };
  
})();