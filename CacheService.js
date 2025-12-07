// Lưu reference của native CacheService trước khi override
var _NativeCache = CacheService;

var CacheService = (function() {
  
  var cache = _NativeCache.getScriptCache();
  
  var sessionStats = {
    reads: 0,
    writes: 0,
    hits: 0,
    misses: 0,
    totalReadTime: 0,
    totalWriteTime: 0
  };
  
  return {
    
    get: function(key, isCompressed) {
      var startTime = Date.now();
      sessionStats.reads++;
      
      try {
        var cached = cache.get(key);
        
        var readTime = Date.now() - startTime;
        sessionStats.totalReadTime += readTime;
        
        if (cached) {
          sessionStats.hits++;
          
          if (isCompressed) {
            var decompressed = Utilities.newBlob(
              Utilities.base64Decode(cached)
            ).getDataAsString();
            return JSON.parse(decompressed);
          }
          
          return JSON.parse(cached);
        }
        
        sessionStats.misses++;
        return null;
        
      } catch (error) {
        Logger.log("❌ Cache get error: " + error);
        sessionStats.misses++;
        return null;
      }
    },
    
    set: function(key, value, ttlSeconds, compress) {
      var startTime = Date.now();
      sessionStats.writes++;
      
      try {
        var stringValue = JSON.stringify(value);
        
        if (compress) {
          var compressed = Utilities.base64Encode(
            Utilities.newBlob(stringValue).getBytes()
          );
          
          if (compressed.length > CACHE_CONFIG.MAX_VALUE_SIZE) {
            Logger.log("⚠️ Compressed value too large for cache: " + compressed.length);
            return false;
          }
          
          cache.put(key, compressed, ttlSeconds || CACHE_CONFIG.SCRIPT_CACHE_MAX_TTL);
        } else {
          if (stringValue.length > CACHE_CONFIG.MAX_VALUE_SIZE) {
            Logger.log("⚠️ Value too large for cache: " + stringValue.length);
            return false;
          }
          
          cache.put(key, stringValue, ttlSeconds || CACHE_CONFIG.SCRIPT_CACHE_MAX_TTL);
        }
        
        var writeTime = Date.now() - startTime;
        sessionStats.totalWriteTime += writeTime;
        
        return true;
        
      } catch (error) {
        Logger.log("❌ Cache set error: " + error);
        return false;
      }
    },
    
    remove: function(key) {
      try {
        cache.remove(key);
        return true;
      } catch (error) {
        Logger.log("❌ Cache remove error: " + error);
        return false;
      }
    },
    
    clearAll: function(prefix) {
      try {
        if (prefix) {
          Logger.log("⚠️ Script cache doesn't support prefix clearing");
          return false;
        }
        
        cache.removeAll(cache.getKeys());
        Logger.log("✅ Cache cleared");
        return true;
        
      } catch (error) {
        Logger.log("❌ Cache clear error: " + error);
        return false;
      }
    },
    
    getStats: function() {
      var hitRate = sessionStats.reads > 0 
        ? Math.round((sessionStats.hits / sessionStats.reads) * 100)
        : 0;
      
      var avgReadTime = sessionStats.reads > 0
        ? Math.round(sessionStats.totalReadTime / sessionStats.reads)
        : 0;
      
      var avgWriteTime = sessionStats.writes > 0
        ? Math.round(sessionStats.totalWriteTime / sessionStats.writes)
        : 0;
      
      return {
        reads: sessionStats.reads,
        writes: sessionStats.writes,
        hits: sessionStats.hits,
        misses: sessionStats.misses,
        hitRate: hitRate,
        avgReadTime: avgReadTime,
        avgWriteTime: avgWriteTime,
        totalReadTime: sessionStats.totalReadTime,
        totalWriteTime: sessionStats.totalWriteTime
      };
    },
    
    getReport: function() {
      var s = this.getStats();
      
      var report = "\n";
      report += "═══════════════════════════════════════════════════════════\n";
      report += "📦 CACHE SERVICE STATISTICS\n";
      report += "═══════════════════════════════════════════════════════════\n";
      report += "\n";
      report += "📊 Operations:\n";
      report += "  • Total reads: " + s.reads + "\n";
      report += "  • Total writes: " + s.writes + "\n";
      report += "  • Cache hits: " + s.hits + " (" + s.hitRate + "%)\n";
      report += "  • Cache misses: " + s.misses + "\n";
      report += "\n";
      report += "⚡ Performance:\n";
      report += "  • Avg read time: " + s.avgReadTime + "ms\n";
      report += "  • Avg write time: " + s.avgWriteTime + "ms\n";
      report += "  • Total read time: " + Math.round(s.totalReadTime / 1000) + "s\n";
      report += "  • Total write time: " + Math.round(s.totalWriteTime / 1000) + "s\n";
      report += "\n";
      report += "💾 Cache Efficiency:\n";
      report += "  • Hit rate: " + s.hitRate + "%\n";
      report += "  • Time saved: ~" + Math.round((s.hits * 2000) / 1000) + "s (estimated)\n";
      report += "\n";
      report += "═══════════════════════════════════════════════════════════\n";
      
      return report;
    },
    
    resetSessionStats: function() {
      sessionStats = {
        reads: 0,
        writes: 0,
        hits: 0,
        misses: 0,
        totalReadTime: 0,
        totalWriteTime: 0
      };
      Logger.log("🔄 Cache session stats reset");
    }
    
  };
  
})();

function testCacheService() {
  Logger.log("🧪 Testing Cache Service...\n");
  
  CacheService.resetSessionStats();
  
  var testData = {
    name: "Test User",
    email: "test@example.com",
    score: 85
  };
  
  Logger.log("--- Test 1: Set & Get (No compression) ---");
  var key1 = "TEST_KEY_1";
  
  var setResult = CacheService.set(key1, testData, 600, false);
  Logger.log("Set result: " + setResult);
  
  var getData = CacheService.get(key1, false);
  Logger.log("Get result: " + JSON.stringify(getData));
  
  Logger.log("\n--- Test 2: Set & Get (With compression) ---");
  var key2 = "TEST_KEY_2";
  
  var setResult2 = CacheService.set(key2, testData, 600, true);
  Logger.log("Set result: " + setResult2);
  
  var getData2 = CacheService.get(key2, true);
  Logger.log("Get result: " + JSON.stringify(getData2));
  
  Logger.log("\n--- Test 3: Cache miss ---");
  var noData = CacheService.get("NON_EXISTENT_KEY", false);
  Logger.log("Non-existent key result: " + noData);
  
  Logger.log("\n--- Test 4: Remove key ---");
  var removeResult = CacheService.remove(key1);
  Logger.log("Remove result: " + removeResult);
  
  var afterRemove = CacheService.get(key1, false);
  Logger.log("After remove: " + afterRemove);
  
  Logger.log(CacheService.getReport());
  
  Logger.log("\n✅ Cache Service test completed!");
}