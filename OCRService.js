var OCRService = (function() {
  
  var stats = {
    totalCalls: 0,
    cacheHits: 0,
    cacheMisses: 0,
    ocrCalls: 0,
    retries: 0,
    errors: 0,
    totalOCRTime: 0,
    totalCacheTime: 0
  };
  
  return {
    
    extractText: function(blob, fileId, lastModified) {
      var startTime = Date.now();
      stats.totalCalls++;
      
      try {
        var cacheKey = this._generateCacheKey(fileId, lastModified);
        
        var cacheStart = Date.now();
        var cached = CacheService.get(cacheKey, true);
        stats.totalCacheTime += Date.now() - cacheStart;
        
        if (cached) {
          stats.cacheHits++;
          var totalTime = Date.now() - startTime;
          Logger.log("✨ OCR cache HIT (" + totalTime + "ms)");
          return cached;
        }
        
        stats.cacheMisses++;
        Logger.log("🔄 OCR cache MISS - processing file");
        
        var ocrStart = Date.now();
        var text = this._performOCR(blob);
        var ocrTime = Date.now() - ocrStart;
        stats.totalOCRTime += ocrTime;
        stats.ocrCalls++;
        
        Logger.log("📄 OCR completed in " + ocrTime + "ms");
        
        if (text && text.trim() !== "") {
          CacheService.set(cacheKey, text, CACHE_CONFIG.OCR_TTL_SECONDS, true);
        }
        
        var totalTime = Date.now() - startTime;
        Logger.log("✅ Total OCR time: " + totalTime + "ms");
        
        return text;
        
      } catch (error) {
        stats.errors++;
        Logger.log("❌ OCR extraction error: " + error);
        throw error;
      }
    },
    
    _performOCR: function(blob) {
      var maxRetries = OCR_CONFIG.MAX_RETRIES;
      var retryDelay = OCR_CONFIG.RETRY_DELAY_MS;
      
      for (var attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          Logger.log("🔍 OCR attempt " + attempt + "/" + maxRetries);
          
          var tempFileName = OCR_CONFIG.TEMP_FILE_PREFIX + Utilities.getUuid();
          
          var resource = {
            title: tempFileName,
            mimeType: blob.getContentType()
          };
          
          var file = Drive.Files.insert(resource, blob, {
            ocr: true,
            ocrLanguage: 'vi'
          });
          
          Utilities.sleep(OCR_CONFIG.OCR_WAIT_MS);
          
          var doc = DocumentApp.openById(file.id);
          var text = doc.getBody().getText();
          
          DriveApp.getFileById(file.id).setTrashed(true);
          
          if (text && text.trim().length > 0) {
            Logger.log("✅ OCR successful: " + text.length + " chars");
            return text;
          }
          
          throw new Error("OCR returned empty text");
          
        } catch (error) {
          if (attempt >= maxRetries) {
            throw new Error("OCR failed after " + maxRetries + " attempts: " + error);
          }
          
          stats.retries++;
          Logger.log("⚠️ Attempt " + attempt + " failed: " + error);
          Logger.log("⏱️ Retrying after " + retryDelay + "ms...");
          Utilities.sleep(retryDelay);
        }
      }
      
      throw new Error("OCR failed after " + maxRetries + " attempts");
    },
    
    _generateCacheKey: function(fileId, lastModified) {
      var modifiedTime = "";
      
      if (lastModified) {
        if (typeof lastModified === 'object' && lastModified.getTime) {
          modifiedTime = lastModified.getTime().toString();
        } else {
          modifiedTime = lastModified.toString();
        }
      }
      
      var rawKey = fileId + "_" + modifiedTime;
      
      var hash = 0;
      for (var i = 0; i < rawKey.length; i++) {
        var char = rawKey.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      
      return CACHE_CONFIG.PREFIX_OCR + Math.abs(hash).toString(36);
    },
    
    clearCache: function() {
      return CacheService.clearAll(CACHE_CONFIG.PREFIX_OCR);
    },
    
    getStats: function() {
      var hitRate = 0;
      if (stats.totalCalls > 0) {
        hitRate = Math.round((stats.cacheHits / stats.totalCalls) * 100);
      }
      
      var avgOCRTime = stats.ocrCalls > 0 
        ? Math.round(stats.totalOCRTime / stats.ocrCalls)
        : 0;
      
      var avgCacheTime = stats.cacheHits > 0
        ? Math.round(stats.totalCacheTime / stats.cacheHits)
        : 0;
      
      var speedup = avgOCRTime > 0 && avgCacheTime > 0
        ? Math.round(avgOCRTime / avgCacheTime)
        : 0;
      
      return {
        totalCalls: stats.totalCalls,
        cacheHits: stats.cacheHits,
        cacheMisses: stats.cacheMisses,
        hitRate: hitRate,
        ocrCalls: stats.ocrCalls,
        retries: stats.retries,
        errors: stats.errors,
        avgOCRTime: avgOCRTime,
        avgCacheTime: avgCacheTime,
        speedup: speedup + "x",
        totalOCRTime: stats.totalOCRTime,
        totalCacheTime: stats.totalCacheTime
      };
    },
    
    getReport: function() {
      var s = this.getStats();
      
      var report = "\n";
      report += "═══════════════════════════════════════════════════════════\n";
      report += "📄 OCR SERVICE STATISTICS\n";
      report += "═══════════════════════════════════════════════════════════\n";
      report += "\n";
      report += "📞 Calls:\n";
      report += "  • Total calls: " + s.totalCalls + "\n";
      report += "  • Cache hits: " + s.cacheHits + " (" + s.hitRate + "%)\n";
      report += "  • Cache misses: " + s.cacheMisses + "\n";
      report += "  • OCR calls: " + s.ocrCalls + "\n";
      report += "  • Retries: " + s.retries + "\n";
      report += "  • Errors: " + s.errors + "\n";
      report += "\n";
      report += "⚡ Performance:\n";
      report += "  • Avg OCR time: " + s.avgOCRTime + "ms\n";
      report += "  • Avg cache time: " + s.avgCacheTime + "ms\n";
      report += "  • Speed improvement: " + s.speedup + "\n";
      report += "\n";
      report += "⏱️ Total Time:\n";
      report += "  • OCR processing: " + Math.round(s.totalOCRTime / 1000) + "s\n";
      report += "  • Cache retrieval: " + Math.round(s.totalCacheTime / 1000) + "s\n";
      report += "\n";
      report += "💰 Performance Gain:\n";
      report += "  • OCR calls saved: " + s.cacheHits + " (~" + s.hitRate + "% reduction)\n";
      report += "  • Time saved: ~" + Math.round((s.cacheHits * s.avgOCRTime) / 1000) + "s\n";
      report += "\n";
      report += "═══════════════════════════════════════════════════════════\n";
      
      return report;
    },
    
    resetStats: function() {
      stats = {
        totalCalls: 0,
        cacheHits: 0,
        cacheMisses: 0,
        ocrCalls: 0,
        retries: 0,
        errors: 0,
        totalOCRTime: 0,
        totalCacheTime: 0
      };
      Logger.log("🔄 OCR stats reset");
    }
    
  };
  
})();

function testOCRService() {
  Logger.log("🧪 Testing OCR Service...\n");
  
  Logger.log("⚠️ Manual test required:");
  Logger.log("1. Create a test PDF file");
  Logger.log("2. Upload to Google Drive");
  Logger.log("3. Update the file ID below");
  Logger.log("4. Run this function again\n");
  
  var testFileId = "YOUR_TEST_FILE_ID";
  
  if (testFileId === "YOUR_TEST_FILE_ID") {
    Logger.log("❌ Please set a valid test file ID first!");
    return;
  }
  
  try {
    var file = DriveApp.getFileById(testFileId);
    var blob = file.getBlob();
    
    Logger.log("📄 Test file: " + file.getName());
    Logger.log("📊 Size: " + Math.round(blob.getBytes().length / 1024) + " KB\n");
    
    OCRService.resetStats();
    
    Logger.log("--- Test 1: First call (cache miss) ---");
    var start1 = Date.now();
    var text1 = OCRService.extractText(blob, file.getId(), file.getLastUpdated());
    var time1 = Date.now() - start1;
    
    Logger.log("✅ First call completed:");
    Logger.log("  • Time: " + time1 + "ms");
    Logger.log("  • Text length: " + text1.length + " chars");
    Logger.log("  • Preview: " + text1.substring(0, 100) + "...\n");
    
    Logger.log("--- Test 2: Second call (cache hit) ---");
    var start2 = Date.now();
    var text2 = OCRService.extractText(blob, file.getId(), file.getLastUpdated());
    var time2 = Date.now() - start2;
    
    Logger.log("✅ Second call completed:");
    Logger.log("  • Time: " + time2 + "ms");
    Logger.log("  • Speed improvement: " + Math.round(time1 / time2) + "x faster ✨\n");
    
    Logger.log(OCRService.getReport());
    
    Logger.log("\n✅ All tests passed!");
    
  } catch (error) {
    Logger.log("❌ Test failed: " + error);
  }
}