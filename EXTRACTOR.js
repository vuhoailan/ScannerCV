function logInfo(message) { Logger.log("INFO: " + message); }
function logError(message) { Logger.log("ERROR: " + message); }
function logWarning(message) { Logger.log("WARNING: " + message); }
function logDebug(message) { Logger.log("DEBUG: " + message); }

function showErrorDialog(title, message) {
  try {
    // âœ… NON-BLOCKING: DÃ¹ng toast thay vÃ¬ alert Ä‘á»ƒ trÃ¡nh UI treo
    SpreadsheetApp.getActiveSpreadsheet().toast(message, title, 10);
    Logger.log("ERROR: " + title + " - " + message);
  } catch (e) {
    Logger.log("ERROR: " + title + " - " + message);
  }
}

function showSuccessDialog(title, message) {
  try {
    // âœ… NON-BLOCKING: DÃ¹ng toast thay vÃ¬ alert Ä‘á»ƒ trÃ¡nh UI treo
    SpreadsheetApp.getActiveSpreadsheet().toast(message, title, 8);
    Logger.log("SUCCESS: " + title + " - " + message);
  } catch (e) {
    Logger.log("SUCCESS: " + title + " - " + message);
  }
}

function showInfoDialog(title, message) {
  try {
    // âœ… NON-BLOCKING: DÃ¹ng toast thay vÃ¬ alert Ä‘á»ƒ trÃ¡nh UI treo
    SpreadsheetApp.getActiveSpreadsheet().toast(message, title, 6);
    Logger.log("INFO: " + title + " - " + message);
  } catch (e) {
    Logger.log("INFO: " + title + " - " + message);
  }
}

function standardizeCVSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
  
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAMES.CV_DATABASE);
  }
  
  if (sheet.getLastRow() === 0) {
    var headers = [
      "Link CV", "Thoi gian xu ly", "Vi tri ung tuyen", "Phong ban",
      "Ho ten ung vien", "Email", "So dien thoai", "Gioi tinh",
      "Ngay sinh", "Dia chi", "Tinh/Thanh pho", "Trinh do hoc van",
      "Muc luong mong muon", "Nguon CV", "Ngay nhan CV", "Tinh trang CV",
      "Gui email", "Email da gui", "Ten cong ty", "Ten NTD", "AI Score",
      "Ngay PV", "Gio PV", "Co den PV", "Nguoi PV", "Ket qua PV", "Diem", "Ghi chu PV",
      "Ngay gui Offer", "Luong Offer", "Nhan Offer", "Ly do tu choi",
      "Ngay OB du kien", "Ngay OB thuc te", "Tinh trang OB", "Ly do khong OB", "Ghi chu chung",
      "AI - Diem manh", "AI - Diem yeu", "AI - Red flags", "AI - Tom tat",
      "Nen goi?", "Do uu tien goi", "Tags"
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#1a73e8")
      .setFontColor("white");
    sheet.setFrozenRows(1);
  }
  
  return sheet;
}

function readFolderConfig() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var configSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  
  if (!configSheet) return [];
  
  var lastRow = configSheet.getLastRow();
  if (lastRow <= 1) return [];
  
  var data = configSheet.getRange(2, 1, lastRow - 1, 6).getValues();
  var folders = [];
  
  for (var i = 0; i < data.length; i++) {
    if (data[i][1]) {
      folders.push({
        folderName: data[i][0] || "",
        folderId: data[i][1],
        positionName: data[i][2] || "",
        department: data[i][3] || "",
        source: data[i][4] || "",
        positionCode: data[i][5] || ""
      });
    }
  }
  
  return folders;
}

function findActualEmptyRow(sheet) {
  var lastRow = sheet.getLastRow();
  
  if (lastRow === 0) return 1;
  if (lastRow === 1) return 2;
  
  var linkCVColumn = sheet.getRange(2, CV_COL.LINK_CV + 1, lastRow - 1, 1).getValues();
  
  for (var i = 0; i < linkCVColumn.length; i++) {
    if (linkCVColumn[i][0] === "" || linkCVColumn[i][0] === null) {
      return i + 2;
    }
  }
  
  return lastRow + 1;
}

function appendRowOptimized(sheetName, rowData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  
  var targetRow = findActualEmptyRow(sheet);
  sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
}

function extractCVData() {
  logInfo("Bat dau quet CV - DIRECT MODE + PROTECTION...");
  
  var startTime = Date.now();
  
  try {
    if (typeof OCRService !== 'undefined') OCRService.resetStats();
    if (typeof GeminiService !== 'undefined') GeminiService.resetStats();
    if (typeof CacheService !== 'undefined') CacheService.resetSessionStats();
    
    logInfo("Kiem tra anti-abuse...");
    var abuseCheck = checkAntiAbuse();
    if (!abuseCheck.allowed) {
      showErrorDialog("Gioi han su dung", abuseCheck.message);
      return false;
    }
    
    logInfo("Kiem tra quota Gemini...");
    if (typeof GeminiService !== 'undefined') {
      var quotaStatus = GeminiService.getQuotaStatus();
      logInfo("Quota hien tai: " + quotaStatus.used + "/" + quotaStatus.max + " (" + quotaStatus.percentage + "%)");
      
      if (quotaStatus.remaining < 20) {
        showErrorDialog("Khong du quota", 
          "Chi con " + quotaStatus.remaining + " calls.\n\n" +
          "Vui long cho den ngay mai (7h sang) hoac nang cap API key.");
        return false;
      }
    }
    
    logInfo("Kiem tra quota CV...");
    var quotaCheck = checkCVQuota();
    if (!quotaCheck.allowed) {
      showErrorDialog("Vuot qua gioi han", quotaCheck.message);
      return false;
    }
    
    logInfo("Chuan bi he thong...");
    var apiKey = getGeminiApiKey();
    if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
      showErrorDialog("Thieu API Key", "Vui long cau hinh Gemini API key");
      return false;
    }
    
    var sheet = standardizeCVSheet();
    var existingFiles = getProcessedFiles(sheet);
    logInfo("Da xu ly: " + existingFiles.length + " files");
    
    var folderList = readFolderConfig();
    if (folderList.length === 0) {
      showErrorDialog("Khong co cau hinh", "Vui long cau hinh folder");
      return false;
    }
    
    logInfo("Loading JD Library...");
    if (typeof JDLibraryService !== 'undefined') {
      JDLibraryService.loadAll();
    }
    
    logInfo("Pre-scanning folders...");
    var scanResult = preScanAllFolders(folderList, existingFiles);
    
    if (scanResult.totalNewFiles === 0) {
      showInfoDialog("Hoan tat", "Khong co CV moi de xu ly.");
      return true;
    }
    
    logInfo("Se xu ly: " + scanResult.totalNewFiles + " CVs moi");
    
    if (typeof GeminiService !== 'undefined') {
      var quotaStatus = GeminiService.getQuotaStatus();
      var estimatedCalls = scanResult.totalNewFiles * 2;
      
      if (quotaStatus.remaining < estimatedCalls) {
        var maxProcessable = Math.floor(quotaStatus.remaining / 2);
        logWarning("Khong du quota cho tat ca CVs!");
        logWarning("Can: " + estimatedCalls + " calls, Co: " + quotaStatus.remaining + " calls");
        logWarning("Chi xu ly duoc: " + maxProcessable + " CVs");
        
        showInfoDialog("Canh bao quota", 
          "Chi du quota cho " + maxProcessable + "/" + scanResult.totalNewFiles + " CVs.\n\n" +
          "He thong se xu ly toi da " + maxProcessable + " CVs.\n" +
          "Con lai se xu ly vao ngay mai.");
      }
    }
    
    var result = processAllFoldersOptimized(scanResult, apiKey, sheet, existingFiles, startTime);
    
    if (result.needsResume) {
      logInfo("Timeout - creating resume trigger...");
      saveProcessingState(scanResult.validFolders, result.currentFolderIndex || 0,
                         result.currentFileIndex || 0, result.totalProcessed, result.totalErrors);
      showInfoDialog("Tam dung", "Da xu ly: " + result.totalProcessed + " CVs");
      return true;
    }
    
    var totalTime = Date.now() - startTime;
    logInfo("\n" + "=".repeat(60));
    logInfo("HOAN THANH!");
    logInfo("Files xu ly: " + result.totalProcessed);
    logInfo("Loi: " + result.totalErrors);
    logInfo("Thoi gian: " + Math.round(totalTime/1000) + "s");
    
    if (typeof OCRService !== 'undefined') {
      var ocrStats = OCRService.getStats();
      logInfo("OCR cache hit: " + ocrStats.hitRate + "%");
    }
    
    if (typeof GeminiService !== 'undefined') {
      var geminiStats = GeminiService.getStats();
      logInfo("Gemini cache hit: " + geminiStats.hitRate + "%");
      
      var finalQuota = GeminiService.getQuotaStatus();
      logInfo("Quota con lai: " + finalQuota.remaining + "/" + finalQuota.max);
    }
    
    logInfo("=".repeat(60));
    
    showSuccessDialog("Hoan tat!", 
      "Da xu ly: " + result.totalProcessed + " CVs\n" +
      "Thoi gian: " + Math.round(totalTime/1000) + "s\n" +
      "Loi: " + result.totalErrors);
    
    return true;
    
  } catch (error) {
    logError("Critical error: " + error);
    logError(error.stack);
    showErrorDialog("Loi he thong", error.toString());
    return false;
  }
}

function processAllFoldersOptimized(scanResult, apiKey, sheet, existingFiles, startTime) {
  var totalProcessed = 0;
  var totalErrors = 0;
  
  var foldersToProcess = scanResult.validFolders.filter(function(f) {
    return f.remainingFiles > 0;
  });
  
  logInfo("Xu ly " + foldersToProcess.length + " folders...\n");
  
  for (var i = 0; i < foldersToProcess.length; i++) {
    var folderDetail = foldersToProcess[i];
    
    logInfo("Folder " + (i+1) + "/" + foldersToProcess.length + ": " + folderDetail.folderInfo.folderName);
    
    if (isTimeout(startTime)) {
      logInfo("Timeout - saving state...");
      return {
        needsResume: true,
        currentFolderIndex: i,
        currentFileIndex: 0,
        totalProcessed: totalProcessed,
        totalErrors: totalErrors
      };
    }
    
    if (typeof GeminiService !== 'undefined') {
      var quotaStatus = GeminiService.getQuotaStatus();
      if (quotaStatus.remaining < 10) {
        logWarning("Gan het quota! Con " + quotaStatus.remaining + " calls. Dung lai.");
        return {
          needsResume: false,
          totalProcessed: totalProcessed,
          totalErrors: totalErrors,
          stoppedReason: "quota_exhausted"
        };
      }
    }
    
    var folderResult = processFolderOptimized(folderDetail, apiKey, sheet, startTime);
    
    totalProcessed += folderResult.processed;
    totalErrors += folderResult.errors;
    
    logInfo("   Processed: " + folderResult.processed + ", Errors: " + folderResult.errors);
  }
  
  clearProcessingState();
  
  return {
    completed: true,
    totalProcessed: totalProcessed,
    totalErrors: totalErrors
  };
}

function processFolderOptimized(folderDetail, apiKey, sheet, startTime) {
  var processed = 0;
  var errors = 0;
  var files = folderDetail.remainingFilesList;
  
  var SMALL_BATCH_SIZE = 5;
  var batchBuffer = [];
  
  for (var i = 0; i < files.length; i++) {
    if (isTimeout(startTime)) break;
    
    if (typeof GeminiService !== 'undefined') {
      var quotaStatus = GeminiService.getQuotaStatus();
      if (quotaStatus.remaining < 5) {
        logWarning("Het quota giua chung! Dung lai.");
        break;
      }
    }
    
    var fileInfo = files[i];
    
    try {
      var cvData = extractSingleCVOptimized(fileInfo, folderDetail, apiKey);
      
      if (cvData) {
        batchBuffer.push(cvData);
        processed++;
        
        if (batchBuffer.length >= 5) {
          writeBatchToSheet(sheet, batchBuffer);
          batchBuffer = [];
        }
      } else {
        errors++;
      }
      
    } catch (error) {
      logError("Error processing " + fileInfo.name + ": " + error);
      errors++;
    }
    
    if (i < files.length - 1) {
      Utilities.sleep(800);
    }
    
    if (i > 0 && i % SMALL_BATCH_SIZE === 0) {
      logInfo("   Da xu ly " + i + "/" + files.length + " files trong folder");
      Utilities.sleep(2000);
    }
  }
  
  if (batchBuffer.length > 0) {
    writeBatchToSheet(sheet, batchBuffer);
  }
  
  return { processed: processed, errors: errors };
}

function extractSingleCVOptimized(fileInfo, folderDetail, apiKey) {
  try {
    var file = DriveApp.getFileById(fileInfo.id);
    var blob = file.getBlob();
    
    var text = "";
    if (typeof OCRService !== 'undefined') {
      text = OCRService.extractText(blob, file.getId(), file.getLastUpdated());
    } else {
      text = extractTextFromPDFOriginal(blob);
    }
    
    if (!text || text.trim() === "") return null;
    
    var regexData = extractBasicInfoWithRegex(text);
    logDebug("Regex extracted - Name: '" + (regexData.fullName || "EMPTY") + "', Email: '" + (regexData.email || "EMPTY") + "'");
    
    var geminiData = {};
    var jd = "";
    
    if (folderDetail.folderInfo.positionCode && typeof JDLibraryService !== 'undefined') {
      var jdInfo = JDLibraryService.getByCode(folderDetail.folderInfo.positionCode);
      if (jdInfo) {
        jd = jdInfo.jd;
        logDebug("JD loaded: " + jd.length + " chars for position " + folderDetail.folderInfo.positionCode);
      }
    }
    
    try {
      if (typeof GeminiService !== 'undefined') {
        geminiData = GeminiService.extractCVData(text, jd);
        logDebug("Gemini extracted - Name: '" + (geminiData.fullName || "EMPTY") + "', Email: '" + (geminiData.email || "EMPTY") + "', Score: " + (geminiData.aiScore || 0));
      }
    } catch (e) {
      logWarning("Gemini extraction error: " + e);
    }
    
    var reasoningData = {
      aiScore: 0,
      strengths: [],
      weaknesses: [],
      redFlags: [],
      summary: "",
      mustCall: false,
      callPriority: 3,
      tags: []
    };
    
    try {
      if (typeof GeminiService !== 'undefined') {
        reasoningData = GeminiService.analyzeCV_WithReasoning(text, jd);
        logDebug("Reasoning completed - Score: " + reasoningData.aiScore + ", Priority: " + reasoningData.callPriority + ", MustCall: " + reasoningData.mustCall);
      }
    } catch (e) {
      logWarning("Reasoning error: " + e);
    }
    
    var combinedData = combineExtractedDataOptimized(regexData, geminiData);
    logDebug("Combined - Final Name: '" + combinedData.fullName + "', Final Email: '" + combinedData.email + "'");
    
    var enrichedData = enrichDataWithIntelligenceOptimized(combinedData, folderDetail);
    var rowData = buildOptimizedRowData(enrichedData, reasoningData, file, folderDetail, getCurrentDateTime());
    
    return rowData;
    
  } catch (error) {
    logError("Extract error: " + error);
    return null;
  }
}

function writeBatchToSheet(sheet, batchData) {
  if (!batchData || batchData.length === 0) return;
  
  try {
    var startRow = findActualEmptyRow(sheet);
    sheet.getRange(startRow, 1, batchData.length, batchData[0].length).setValues(batchData);
    logInfo("Batch wrote " + batchData.length + " rows");
  } catch (error) {
    logError("Batch write error: " + error);
    for (var i = 0; i < batchData.length; i++) {
      try {
        appendRowOptimized(sheet.getName(), batchData[i]);
      } catch (e) {
        logError("Row write error: " + e);
      }
    }
  }
}

function isTimeout(startTime) {
  return (Date.now() - startTime) > 280000;
}

function preScanAllFolders(folderList, existingFiles) {
  var validFolders = [];
  var totalScanned = 0;
  var totalExisting = 0;
  var totalNewFiles = 0;
  
  for (var i = 0; i < folderList.length; i++) {
    var folderInfo = folderList[i];
    
    try {
      var folder = DriveApp.getFolderById(folderInfo.folderId);
      var pdfFiles = folder.getFilesByType(MimeType.PDF);
      
      var newFilesList = [];
      
      while (pdfFiles.hasNext()) {
        var file = pdfFiles.next();
        var fileId = file.getId();
        
        totalScanned++;
        
        if (existingFiles.indexOf(fileId) === -1) {
          newFilesList.push({ id: fileId, name: file.getName() });
        } else {
          totalExisting++;
        }
      }
      
      if (newFilesList.length > 0) {
        validFolders.push({
          folderInfo: folderInfo,
          remainingFiles: newFilesList.length,
          remainingFilesList: newFilesList
        });
        totalNewFiles += newFilesList.length;
      }
      
    } catch (error) {
      logError("Error scanning folder " + folderInfo.folderName + ": " + error);
    }
  }
  
  return {
    validFolders: validFolders,
    totalScanned: totalScanned,
    totalExisting: totalExisting,
    totalNewFiles: totalNewFiles
  };
}

function getProcessedFiles(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  
  var links = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var fileIds = [];
  
  for (var i = 0; i < links.length; i++) {
    var link = links[i][0];
    if (link) {
      var match = link.toString().match(/\/d\/([^\/]+)/);
      if (match) fileIds.push(match[1]);
    }
  }
  
  return fileIds;
}

function extractBasicInfoWithRegex(text) {
  var data = {
    fullName: "",
    email: "",
    phone: ""
  };
  
  var emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
  data.email = emailMatch ? emailMatch[0] : "";
  
  var phoneMatch = text.match(/(?:\+?84|0)[\s\-]?(?:\d[\s\-]?){9,10}/);
  if (phoneMatch) {
    data.phone = phoneMatch[0].replace(/[\s\-]/g, "");
  }
  
  var candidateName = "";
  
  var namePattern1 = /(?:Ho va ten|Ho ten|Full name|Name)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,4})/i;
  var nameMatch = text.match(namePattern1);
  
  if (nameMatch && nameMatch[1]) {
    candidateName = nameMatch[1].trim();
  } else {
    var lines = text.split('\n');
    for (var i = 0; i < Math.min(5, lines.length); i++) {
      var line = lines[i].trim();
      
      if (!line) continue;
      
      var namePattern2 = /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,4})$/;
      var match = line.match(namePattern2);
      
      if (match && match[1]) {
        candidateName = match[1].trim();
        break;
      }
    }
    
    if (!candidateName) {
      var namePattern3 = /^([A-Z\s]{10,50})/m;
      nameMatch = text.match(namePattern3);
      
      if (nameMatch && nameMatch[1]) {
        var nameAllCaps = nameMatch[1].trim();
        if (nameAllCaps === nameAllCaps.toUpperCase()) {
          candidateName = nameAllCaps.toLowerCase().replace(/\b\w/g, function(char) {
            return char.toUpperCase();
          });
        }
      }
    }
  }
  
  if (candidateName) {
    var isValid = true;
    
    if (data.email && candidateName.indexOf(data.email) !== -1) {
      logDebug("Rejected name (contains email): " + candidateName);
      isValid = false;
    }
    
    if (isValid) {
      var addressKeywords = ["Quan", "Huyen", "Phuong", "Xa", "Thanh pho", "Tinh", "TP", "Duong", "So", "Ngo", "Thon"];
      for (var i = 0; i < addressKeywords.length; i++) {
        if (candidateName.indexOf(addressKeywords[i]) !== -1) {
          logDebug("Rejected name (contains address keyword '" + addressKeywords[i] + "'): " + candidateName);
          isValid = false;
          break;
        }
      }
    }
    
    if (isValid) {
      var jobKeywords = ["Manager", "Director", "Leader", "Senior", "Junior", "Intern", "Executive",
                         "Marketing", "Sales", "HR", "Content", "Designer", "Developer", "Engineer",
                         "Truong", "Pho", "Giam doc", "Nhan vien", "Chuyen vien", "Quan ly"];
      for (var i = 0; i < jobKeywords.length; i++) {
        if (candidateName.indexOf(jobKeywords[i]) !== -1) {
          logDebug("Rejected name (contains job title '" + jobKeywords[i] + "'): " + candidateName);
          isValid = false;
          break;
        }
      }
    }
    
    if (isValid) {
      var words = candidateName.trim().split(/\s+/);
      if (words.length < 2) {
        logDebug("Rejected name (less than 2 words): " + candidateName);
        isValid = false;
      }
    }
    
    if (isValid) {
      if (candidateName.length < 5 || candidateName.length > 50) {
        logDebug("Rejected name (invalid length " + candidateName.length + "): " + candidateName);
        isValid = false;
      }
    }
    
    if (isValid) {
      if (/[^a-zA-Z\s]/.test(candidateName)) {
        logDebug("Rejected name (contains special chars): " + candidateName);
        isValid = false;
      }
    }
    
    if (isValid) {
      if (/\d/.test(candidateName)) {
        logDebug("Rejected name (contains numbers): " + candidateName);
        isValid = false;
      }
    }
    
    if (!isValid) {
      candidateName = "";
    }
  }
  
  data.fullName = candidateName;
  
  return data;
}

function combineExtractedDataOptimized(regexData, geminiData) {
  return {
    fullName: geminiData.fullName || regexData.fullName || "",
    email: regexData.email || geminiData.email || "",
    phone: regexData.phone || geminiData.phone || "",
    dob: geminiData.dob || "",
    gender: geminiData.gender || "",
    address: geminiData.address || "",
    city: geminiData.city || "",
    educationLevel: geminiData.educationLevel || "",
    expectedSalary: geminiData.expectedSalary || "",
    aiScore: geminiData.aiScore || 0
  };
}

function enrichDataWithIntelligenceOptimized(data, folderDetail) {
  if (data.fullName) {
    data.fullName = data.fullName.split(/\s+/).map(function(w) {
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(" ");
  }
  
  if (data.phone) {
    var cleaned = data.phone.replace(/[\s\-]/g, "");
    if (cleaned.startsWith("84")) cleaned = "0" + cleaned.substring(2);
    else if (cleaned.startsWith("+84")) cleaned = "0" + cleaned.substring(3);
    data.phone = cleaned;
  }
  
  return data;
}

function buildOptimizedRowData(enrichedData, reasoningData, file, folderDetail, timestamp) {
  var row = new Array(44).fill("");
  
  row[0] = file.getUrl();
  row[1] = timestamp;
  row[2] = folderDetail.folderInfo.positionName || "";
  row[3] = folderDetail.folderInfo.department || "";
  row[4] = enrichedData.fullName;
  row[5] = enrichedData.email;
  row[6] = enrichedData.phone;
  row[7] = enrichedData.gender;
  row[8] = enrichedData.dob;
  row[9] = enrichedData.address;
  row[10] = enrichedData.city;
  row[11] = enrichedData.educationLevel;
  row[12] = enrichedData.expectedSalary;
  row[13] = folderDetail.folderInfo.source || "";
  row[14] = getCurrentDate();
  row[15] = CV_STATUSES[0];  // ✅ FIX: Dùng CV_STATUSES[0] thay vì hardcode để đảm bảo encoding khớp
  row[20] = reasoningData.aiScore > 0 ? reasoningData.aiScore : enrichedData.aiScore;
  
  row[37] = reasoningData.strengths.join(", ");
  row[38] = reasoningData.weaknesses.join(", ");
  row[39] = reasoningData.redFlags.join(", ");
  row[40] = reasoningData.summary;
  row[41] = reasoningData.mustCall ? "Co" : "Khong";
  row[42] = reasoningData.callPriority;
  row[43] = reasoningData.tags.join(", ");
  
  return row;
}

function extractTextFromPDFOriginal(blob) {
  try {
    var resource = { title: "temp_ocr_" + Utilities.getUuid(), mimeType: blob.getContentType() };
    var file = Drive.Files.insert(resource, blob, { ocr: true });
    Utilities.sleep(3000);
    var doc = DocumentApp.openById(file.id);
    var text = doc.getBody().getText();
    DriveApp.getFileById(file.id).setTrashed(true);
    return text;
  } catch (e) {
    throw new Error("OCR failed: " + e);
  }
}

function checkAntiAbuse() {
  return { allowed: true };
}

function checkCVQuota() {
  return { allowed: true };
}

function saveProcessingState(folders, folderIndex, fileIndex, processed, errors) {
  try {
    var state = {
      timestamp: Date.now(),
      currentFolderIndex: folderIndex,
      currentFileIndex: fileIndex,
      totalProcessed: processed,
      totalErrors: errors,
      foldersToProcess: folders
    };
    PropertiesService.getUserProperties().setProperty("CV_EXTRACTION_STATE", JSON.stringify(state));
  } catch (e) {
    logError("Error saving state: " + e);
  }
}

function clearProcessingState() {
  try {
    PropertiesService.getUserProperties().deleteProperty("CV_EXTRACTION_STATE");
  } catch (e) {}
}

function getCurrentDate() {
  var now = new Date();
  return Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "dd/MM/yyyy");
}

function getCurrentDateTime() {
  var now = new Date();
  return Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm:ss");
}