var QueueService = (function() {
  
  var QUEUE_SHEET_NAME = 'Queue_Storage';
  var STATUS_KEY = 'QUEUE_STATUS';
  
  var COL = {
    FILE_ID: 1,
    FILE_NAME: 2,
    STATUS: 3,
    DATA: 4,
    TIMESTAMP: 5
  };
  
  var AdaptiveBatch = {
    currentSize: QUEUE_CONFIG.BATCH_SIZE_DEFAULT || 12,
    consecutiveSuccesses: 0,
    consecutiveFailures: 0,
    
    getSize: function() {
      return this.currentSize;
    },
    
    recordSuccess: function() {
      this.consecutiveSuccesses++;
      this.consecutiveFailures = 0;
      
      if (this.consecutiveSuccesses >= 3) {
        this.increase();
        this.consecutiveSuccesses = 0;
      }
    },
    
    recordFailure: function() {
      this.consecutiveFailures++;
      this.consecutiveSuccesses = 0;
      this.decrease();
    },
    
    increase: function() {
      var maxSize = QUEUE_CONFIG.BATCH_SIZE_MAX || 20;
      if (this.currentSize < maxSize) {
        this.currentSize = Math.min(maxSize, this.currentSize + 2);
        Logger.log("Tang batch size len: " + this.currentSize);
      }
    },
    
    decrease: function() {
      var minSize = QUEUE_CONFIG.BATCH_SIZE_MIN || 8;
      if (this.currentSize > minSize) {
        this.currentSize = Math.max(minSize, this.currentSize - 3);
        Logger.log("Giam batch size xuong: " + this.currentSize);
      }
    },
    
    reset: function() {
      this.currentSize = QUEUE_CONFIG.BATCH_SIZE_DEFAULT || 12;
      this.consecutiveSuccesses = 0;
      this.consecutiveFailures = 0;
      Logger.log("Reset batch size ve: " + this.currentSize);
    }
  };
  
  return {
    
    addToQueue: function(cvList) {
      try {
        if (!cvList || cvList.length === 0) {
          return { success: false, message: "Khong co CV de them" };
        }
        
        var sheet = this._getQueueSheet();
        var timestamp = new Date().toISOString();
        
        var rowsToAdd = [];
        for (var i = 0; i < cvList.length; i++) {
          var cv = cvList[i];
          rowsToAdd.push([
            cv.fileInfo.id,
            cv.fileName,
            'pending',
            JSON.stringify(cv),
            timestamp
          ]);
        }
        
        if (rowsToAdd.length > 0) {
          sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAdd.length, 5).setValues(rowsToAdd);
        }
        
        var totalPending = this._countByStatus('pending');
        
        Logger.log("Da them " + cvList.length + " CV vao hang doi");
        Logger.log("Tong trong hang doi: " + totalPending);
        
        if (typeof GeminiService !== 'undefined') {
          var quotaStatus = GeminiService.getQuotaStatus();
          Logger.log("Quota status: " + quotaStatus.used + "/" + quotaStatus.max + " (" + quotaStatus.percentage + "%)");
          
          if (quotaStatus.percentage >= 95) {
            Logger.log("CANH BAO: Gan het quota (" + quotaStatus.percentage + "%)");
          }
        }
        
        this._ensureTrigger();
        
        return {
          success: true,
          totalPending: totalPending,
          batchSize: AdaptiveBatch.getSize(),
          message: "Da them " + cvList.length + " CV vao hang doi"
        };
        
      } catch (error) {
        Logger.log("Error adding to queue: " + error);
        return { success: false, message: error.toString() };
      }
    },
    
    getQueue: function() {
      try {
        var sheet = this._getQueueSheet();
        var data = sheet.getDataRange().getValues();
        
        var queue = {
          pending: [],
          processing: [],
          completed: [],
          failed: []
        };
        
        for (var i = 1; i < data.length; i++) {
          var row = data[i];
          var fileId = row[COL.FILE_ID - 1];
          var fileName = row[COL.FILE_NAME - 1];
          var status = row[COL.STATUS - 1];
          var dataStr = row[COL.DATA - 1];
          var timestamp = row[COL.TIMESTAMP - 1];
          
          if (!fileId) continue;
          
          var item = {
            fileName: fileName,
            fileId: fileId,
            timestamp: timestamp,
            rowIndex: i + 1
          };
          
          if (status === 'pending' || status === 'processing') {
            try {
              var fullData = JSON.parse(dataStr);
              item = fullData;
              item.rowIndex = i + 1;
            } catch (e) {
              Logger.log("Parse error for row " + (i+1) + ": " + e);
            }
          }
          
          if (status === 'pending') {
            queue.pending.push(item);
          } else if (status === 'processing') {
            queue.processing.push(item);
          } else if (status === 'completed') {
            queue.completed.push(item);
          } else if (status === 'failed') {
            queue.failed.push(item);
          }
        }
        
        return queue;
        
      } catch (error) {
        Logger.log("Error getting queue: " + error);
        return {
          pending: [],
          processing: [],
          completed: [],
          failed: []
        };
      }
    },
    
    getStatus: function() {
      try {
        var props = PropertiesService.getScriptProperties();
        var statusStr = props.getProperty(STATUS_KEY);
        
        if (!statusStr) {
          return {
            isProcessing: false,
            currentBatch: 0,
            totalBatches: 0,
            lastRun: null,
            nextRun: null
          };
        }
        
        return JSON.parse(statusStr);
        
      } catch (error) {
        Logger.log("Error getting status: " + error);
        return {
          isProcessing: false,
          currentBatch: 0,
          totalBatches: 0,
          lastRun: null,
          nextRun: null
        };
      }
    },
    
    processNextBatch: function() {
      try {
        Logger.log("\n" + "=".repeat(60));
        Logger.log("BAT DAU XU LY BATCH");
        Logger.log("=".repeat(60));
        
        var sheet = this._getQueueSheet();
        
        var pendingCount = this._countByStatus('pending');
        
        if (pendingCount === 0) {
          Logger.log("Hang doi trong - Khong co gi de xu ly");
          this._updateStatus({
            isProcessing: false,
            currentBatch: 0,
            totalBatches: 0,
            lastRun: new Date().toISOString()
          });
          return { 
            done: true, 
            message: "Hang doi trong",
            remaining: 0
          };
        }
        
        var batchSize = AdaptiveBatch.getSize();
        
        if (typeof GeminiService !== 'undefined') {
          var quotaStatus = GeminiService.getQuotaStatus();
          
          if (!quotaStatus || quotaStatus.remaining < batchSize * 2) {
            Logger.log("Khong du quota de xu ly batch (" + quotaStatus.remaining + " calls remaining)");
            
            this._updateStatus({
              isProcessing: false,
              pausedReason: "quota_exhausted",
              quotaStatus: quotaStatus
            });
            
            return {
              done: false,
              paused: true,
              reason: "Da het quota hang ngay",
              quotaStatus: quotaStatus
            };
          }
          
          Logger.log("Quota OK: " + quotaStatus.remaining + " calls remaining (" + quotaStatus.percentage + "% used)");
        }
        
        var batch = this._getBatchItems('pending', batchSize);
        
        Logger.log("Batch size: " + batch.length);
        Logger.log("Con lai: " + (pendingCount - batch.length));
        
        this._updateBatchStatus(batch, 'processing');
        
        var totalBatches = Math.ceil(pendingCount / batchSize);
        var currentBatch = totalBatches - Math.ceil((pendingCount - batch.length) / batchSize);
        
        this._updateStatus({
          isProcessing: true,
          currentBatch: currentBatch,
          totalBatches: totalBatches,
          lastRun: new Date().toISOString()
        });
        
        var results = this._processBatch(batch);
        
        if (results.failed.length === 0) {
          AdaptiveBatch.recordSuccess();
        } else if (results.failed.length > batch.length * 0.3) {
          AdaptiveBatch.recordFailure();
        }
        
        if (typeof GeminiService !== 'undefined') {
          var stats = GeminiService.getDetailedStats();
          Logger.log("Gemini Stats:");
          Logger.log("  - API calls: " + stats.apiCalls);
          Logger.log("  - Cache hit rate: " + stats.cacheHitRate + "%");
          Logger.log("  - Retries: " + stats.retries);
          Logger.log("  - Rate limit hits: " + stats.rateLimitHits);
          Logger.log("  - Quota: " + stats.quota.used + "/" + stats.quota.max + " (" + stats.quota.percentage + "%)");
        }
        
        for (var i = 0; i < results.success.length; i++) {
          this._updateItemStatus(results.success[i].rowIndex, 'completed');
        }
        for (var i = 0; i < results.failed.length; i++) {
          this._updateItemStatus(results.failed[i].rowIndex, 'failed');
        }
        
        var remainingCount = this._countByStatus('pending');
        
        Logger.log("Hoan thanh: " + results.success.length);
        Logger.log("Loi: " + results.failed.length);
        Logger.log("Con lai: " + remainingCount);
        
        if (remainingCount === 0) {
          Logger.log("\nDA XU LY HET HANG DOI!");
          this._removeTrigger();
          
          this._updateStatus({
            isProcessing: false,
            currentBatch: totalBatches,
            totalBatches: totalBatches,
            lastRun: new Date().toISOString()
          });
          
          var queue = this.getQueue();
          this._notifyCompletion(queue);
        }
        
        Logger.log("=".repeat(60) + "\n");
        
        return {
          done: remainingCount === 0,
          processed: results.success.length,
          failed: results.failed.length,
          remaining: remainingCount,
          message: "Da xu ly " + results.success.length + " CV, con " + remainingCount
        };
        
      } catch (error) {
        Logger.log("Error processing batch: " + error);
        Logger.log(error.stack);
        
        this._resetProcessingToPending();
        
        return {
          done: false,
          error: error.toString(),
          remaining: this._countByStatus('pending')
        };
      }
    },
    
    _processBatch: function(batch) {
      var success = [];
      var failed = [];
      
      var apiKey = getGeminiApiKey();
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = ss.getSheetByName(SHEET_NAMES.CV_DATABASE);
      
      if (!sheet) {
        Logger.log("Khong tim thay sheet CV Database");
        return { success: [], failed: batch };
      }
      
      Logger.log("Loading JD Library...");
      if (typeof JDLibraryService !== 'undefined') {
        JDLibraryService.loadAll();
      }
      
      for (var i = 0; i < batch.length; i++) {
        try {
          var cvItem = batch[i];
          
          Logger.log("Xu ly CV " + (i+1) + "/" + batch.length + ": " + cvItem.fileName);
          
          var cvData = extractSingleCVOptimized(cvItem.fileInfo, cvItem.folderDetail, apiKey);
          
          if (cvData) {
            appendRowOptimized(SHEET_NAMES.CV_DATABASE, cvData);
            
            success.push({
              fileName: cvItem.fileName,
              fileId: cvItem.fileInfo.id,
              processedAt: new Date().toISOString(),
              rowIndex: cvItem.rowIndex
            });
            
            Logger.log("  Thanh cong");
          } else {
            failed.push({
              fileName: cvItem.fileName,
              fileId: cvItem.fileInfo.id,
              error: "Khong trich xuat duoc du lieu",
              failedAt: new Date().toISOString(),
              rowIndex: cvItem.rowIndex
            });
            
            Logger.log("  That bai: Khong trich xuat duoc du lieu");
          }
          
        } catch (error) {
          Logger.log("  Loi: " + error);
          
          failed.push({
            fileName: batch[i].fileName || "Unknown",
            fileId: batch[i].fileInfo ? batch[i].fileInfo.id : "Unknown",
            error: error.toString(),
            failedAt: new Date().toISOString(),
            rowIndex: batch[i].rowIndex
          });
        }
        
        if (i < batch.length - 1) {
          Utilities.sleep(100);
        }
      }
      
      return { success: success, failed: failed };
    },
    
    clearQueue: function() {
      try {
        var sheet = this._getQueueSheet();
        
        var lastRow = sheet.getLastRow();
        if (lastRow > 1) {
          sheet.deleteRows(2, lastRow - 1);
        }
        
        var props = PropertiesService.getScriptProperties();
        props.deleteProperty(STATUS_KEY);
        
        this._removeTrigger();
        
        Logger.log("Da xoa hang doi");
        return { success: true };
        
      } catch (error) {
        Logger.log("Error clearing queue: " + error);
        return { success: false, error: error.toString() };
      }
    },
    
    getReport: function() {
      var pendingCount = this._countByStatus('pending');
      var processingCount = this._countByStatus('processing');
      var completedCount = this._countByStatus('completed');
      var failedCount = this._countByStatus('failed');
      var status = this.getStatus();
      
      var report = "\n";
      report += "QUEUE SERVICE REPORT\n\n";
      
      report += "TRANG THAI:\n";
      report += "  - Dang xu ly: " + (status.isProcessing ? "CO" : "KHONG") + "\n";
      report += "  - Batch hien tai: " + status.currentBatch + "/" + status.totalBatches + "\n";
      report += "  - Lan chay cuoi: " + (status.lastRun || "Chua chay") + "\n\n";
      
      report += "HANG DOI:\n";
      report += "  - Cho xu ly: " + pendingCount + " CVs\n";
      report += "  - Dang xu ly: " + processingCount + " CVs\n";
      report += "  - Hoan thanh: " + completedCount + " CVs\n";
      report += "  - Loi: " + failedCount + " CVs\n\n";
      
      if (pendingCount > 0) {
        var batchSize = AdaptiveBatch.getSize();
        var estimatedMinutes = Math.ceil(pendingCount / batchSize) * 5;
        report += "DU KIEN:\n";
        report += "  - So batch con lai: " + Math.ceil(pendingCount / batchSize) + "\n";
        report += "  - Thoi gian uoc tinh: ~" + estimatedMinutes + " phut\n\n";
      }
      
      return report;
    },
    
    getCurrentBatchSize: function() {
      return AdaptiveBatch.getSize();
    },
    
    resetBatchSize: function() {
      AdaptiveBatch.reset();
    },
    
    getDetailedStatus: function() {
      var status = this.getStatus();
      var queue = this.getQueue();
      
      var result = {
        processing: status,
        queue: {
          pending: queue.pending.length,
          processing: queue.processing.length,
          completed: queue.completed.length,
          failed: queue.failed.length
        },
        adaptive: {
          currentBatchSize: AdaptiveBatch.getSize(),
          consecutiveSuccesses: AdaptiveBatch.consecutiveSuccesses,
          consecutiveFailures: AdaptiveBatch.consecutiveFailures
        }
      };
      
      if (typeof GeminiService !== 'undefined') {
        result.gemini = GeminiService.getDetailedStats();
      }
      
      return result;
    },
    
    _getQueueSheet: function() {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = ss.getSheetByName(QUEUE_SHEET_NAME);
      
      if (!sheet) {
        sheet = ss.insertSheet(QUEUE_SHEET_NAME);
        
        sheet.getRange(1, 1, 1, 5).setValues([[
          'File ID', 'File Name', 'Status', 'Data', 'Timestamp'
        ]]);
        
        var headerRange = sheet.getRange(1, 1, 1, 5);
        headerRange.setBackground('#1a73e8');
        headerRange.setFontColor('#ffffff');
        headerRange.setFontWeight('bold');
        
        sheet.hideSheet();
        
        Logger.log("Da tao Queue Storage sheet");
      }
      
      return sheet;
    },
    
    _countByStatus: function(status) {
      var sheet = this._getQueueSheet();
      var data = sheet.getDataRange().getValues();
      var count = 0;
      
      for (var i = 1; i < data.length; i++) {
        if (data[i][COL.STATUS - 1] === status) {
          count++;
        }
      }
      
      return count;
    },
    
    _getBatchItems: function(status, limit) {
      var sheet = this._getQueueSheet();
      var data = sheet.getDataRange().getValues();
      var items = [];
      
      for (var i = 1; i < data.length && items.length < limit; i++) {
        var row = data[i];
        if (row[COL.STATUS - 1] === status) {
          try {
            var item = JSON.parse(row[COL.DATA - 1]);
            item.rowIndex = i + 1;
            items.push(item);
          } catch (e) {
            Logger.log("Parse error for row " + (i+1) + ": " + e);
          }
        }
      }
      
      return items;
    },
    
    _updateItemStatus: function(rowIndex, newStatus) {
      var sheet = this._getQueueSheet();
      sheet.getRange(rowIndex, COL.STATUS).setValue(newStatus);
      sheet.getRange(rowIndex, COL.TIMESTAMP).setValue(new Date().toISOString());
    },
    
    _updateBatchStatus: function(batch, newStatus) {
      var sheet = this._getQueueSheet();
      
      for (var i = 0; i < batch.length; i++) {
        if (batch[i].rowIndex) {
          sheet.getRange(batch[i].rowIndex, COL.STATUS).setValue(newStatus);
        }
      }
    },
    
    _resetProcessingToPending: function() {
      var sheet = this._getQueueSheet();
      var data = sheet.getDataRange().getValues();
      
      for (var i = 1; i < data.length; i++) {
        if (data[i][COL.STATUS - 1] === 'processing') {
          sheet.getRange(i + 1, COL.STATUS).setValue('pending');
        }
      }
      
      Logger.log("Da reset processing items ve pending");
    },
    
    _updateStatus: function(status) {
      var props = PropertiesService.getScriptProperties();
      props.setProperty(STATUS_KEY, JSON.stringify(status));
    },
    
    _ensureTrigger: function() {
      var triggers = ScriptApp.getProjectTriggers();
      var hasTrigger = false;
      
      for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getHandlerFunction() === 'processQueueBatchTrigger') {
          hasTrigger = true;
          break;
        }
      }
      
      if (!hasTrigger) {
        Logger.log("Tao trigger tu dong...");
        ScriptApp.newTrigger('processQueueBatchTrigger')
          .timeBased()
          .everyMinutes(5)
          .create();
        Logger.log("Da tao trigger - Se tu dong chay moi 5 phut");
      }
    },
    
    _removeTrigger: function() {
      var triggers = ScriptApp.getProjectTriggers();
      
      for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getHandlerFunction() === 'processQueueBatchTrigger') {
          ScriptApp.deleteTrigger(triggers[i]);
          Logger.log("Da xoa trigger tu dong");
        }
      }
    },
    
    _notifyCompletion: function(queue) {
      try {
        var userEmail = Session.getActiveUser().getEmail();
        if (!userEmail) return;
        
        var subject = "CV Scanner Pro - Hoan thanh xu ly";
        var body = "Xin chao,\n\n";
        body += "He thong da xu ly xong tat ca CV trong hang doi.\n\n";
        body += "Ket qua:\n";
        body += "Thanh cong: " + queue.completed.length + " CVs\n";
        body += "Loi: " + queue.failed.length + " CVs\n\n";
        body += "Vui long kiem tra sheet de xem chi tiet.\n\n";
        body += "---\n";
        body += "CV Scanner Pro";
        
        GmailApp.sendEmail(userEmail, subject, body);
        Logger.log("Da gui email thong bao den: " + userEmail);
        
      } catch (error) {
        Logger.log("Khong gui duoc email thong bao: " + error);
      }
    }
    
  };
  
})();

function processQueueBatchTrigger() {
  QueueService.processNextBatch();
}

function testQueueService() {
  Logger.log("Testing Queue Service...\n");
  
  Logger.log("--- Test 1: Add to queue ---");
  var testCVs = [
    { fileName: "CV_Test_1.pdf", fileInfo: { id: "test1" }, folderDetail: {} },
    { fileName: "CV_Test_2.pdf", fileInfo: { id: "test2" }, folderDetail: {} },
    { fileName: "CV_Test_3.pdf", fileInfo: { id: "test3" }, folderDetail: {} }
  ];
  
  var result = QueueService.addToQueue(testCVs);
  Logger.log("Add result: " + JSON.stringify(result));
  
  Logger.log("\n--- Test 2: Get queue ---");
  var queue = QueueService.getQueue();
  Logger.log("Queue pending: " + queue.pending.length);
  Logger.log("Queue completed: " + queue.completed.length);
  
  Logger.log("\n--- Test 3: Get status ---");
  var status = QueueService.getStatus();
  Logger.log("Status: " + JSON.stringify(status, null, 2));
  
  Logger.log("\n--- Test 4: Get report ---");
  Logger.log(QueueService.getReport());
  
  Logger.log("\nAll tests completed!");
}

function debugQueueStatus() {
  Logger.log(QueueService.getReport());
}

function clearQueueManual() {
  var result = QueueService.clearQueue();
  Logger.log("Clear result: " + JSON.stringify(result));
}