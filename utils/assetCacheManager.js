import * as FileSystem from 'expo-file-system';

const CACHE_FOLDER = `${FileSystem.cacheDirectory}glb_models/`;
const MAX_CACHE_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB Cache Limit

// Helper to convert URL to clean alphanumeric string
const getCacheFilename = (url) => {
  if (!url) return '';
  // Extract file name or generate a simple hash-like string from url characters
  const cleanUrl = url.split('?')[0];
  const parts = cleanUrl.split('/');
  const baseName = parts[parts.length - 1];
  
  // Use a quick hash algorithm to ensure uniqueness for identical file names
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash << 5) - hash + url.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return `${Math.abs(hash)}_${baseName}`;
};

/**
 * Downloads and caches a GLB model locally on the mobile device.
 * If the model has been downloaded previously, it returns the cached URI.
 */
export const cacheAsset = async (remoteUrl) => {
  try {
    // 1. Ensure cache directory exists
    const dirInfo = await FileSystem.getInfoAsync(CACHE_FOLDER);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(CACHE_FOLDER, { intermediates: true });
    }

    const filename = getCacheFilename(remoteUrl);
    const localUri = `${CACHE_FOLDER}${filename}`;

    // 2. Check if file already exists
    const fileInfo = await FileSystem.getInfoAsync(localUri);
    if (fileInfo.exists) {
      console.log(`[CacheManager] Cache hit for URL: ${remoteUrl} -> ${localUri}`);
      return localUri;
    }

    // 3. Download asset if not found in cache
    console.log(`[CacheManager] Downloading asset to: ${localUri}`);
    const downloadResult = await FileSystem.downloadAsync(remoteUrl, localUri);

    if (downloadResult.status !== 200) {
      throw new Error(`Server returned code ${downloadResult.status} during download.`);
    }

    // 4. Trigger asynchronous cache pruning to respect space limit
    pruneCacheIfNeeded().catch(err => 
      console.error('[CacheManager] Cache pruning error:', err)
    );

    return downloadResult.uri;
  } catch (error) {
    console.error(`[CacheManager] Failed to cache asset:`, error);
    throw new Error(`Caching failed: ${error.message}`);
  }
};

/**
 * Checks cache size and deletes oldest items if it exceeds the limit.
 */
const pruneCacheIfNeeded = async () => {
  try {
    const dirInfo = await FileSystem.getInfoAsync(CACHE_FOLDER);
    if (!dirInfo.exists) return;

    const files = await FileSystem.readDirectoryAsync(CACHE_FOLDER);
    const fileStats = [];

    // Retrieve stats (modification time, size) for all files
    for (const fileName of files) {
      const filePath = `${CACHE_FOLDER}${fileName}`;
      const stat = await FileSystem.getInfoAsync(filePath);
      if (stat.exists) {
        fileStats.push({
          name: fileName,
          path: filePath,
          size: stat.size || 0,
          modificationTime: stat.modificationTime || Date.now()
        });
      }
    }

    // Calculate total size of the cache
    let totalSize = fileStats.reduce((sum, f) => sum + f.size, 0);

    if (totalSize <= MAX_CACHE_SIZE_BYTES) {
      return; // Under limit, nothing to prune
    }

    console.log(`[CacheManager] Cache size (${(totalSize / 1024 / 1024).toFixed(2)}MB) exceeds limit. Pruning...`);

    // Sort files by modification time (oldest first)
    fileStats.sort((a, b) => a.modificationTime - b.modificationTime);

    for (const file of fileStats) {
      if (totalSize <= MAX_CACHE_SIZE_BYTES) break;

      await FileSystem.deleteAsync(file.path, { idempotent: true });
      totalSize -= file.size;
      console.log(`[CacheManager] Deleted old cache file: ${file.name}`);
    }
  } catch (error) {
    console.error('[CacheManager] Pruning cache failed:', error);
  }
};

/**
 * Manually clears all cached models.
 */
export const clearAllCache = async () => {
  try {
    const dirInfo = await FileSystem.getInfoAsync(CACHE_FOLDER);
    if (dirInfo.exists) {
      await FileSystem.deleteAsync(CACHE_FOLDER, { idempotent: true });
      console.log('[CacheManager] All cached models cleared.');
    }
  } catch (error) {
    console.error('[CacheManager] Failed to clear cache:', error);
  }
};
