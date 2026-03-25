const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

class ImageProcessor {
  /**
   * Check if exiftool is installed and available
   */
  static async checkExiftoolAvailable() {
    try {
      await execFileAsync('exiftool', ['-ver']);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Process image: compress and remove metadata if applicable
   * Uses sharp for compression and exiftool for thorough metadata removal
   * @param {string} inputPath - Path to source image
   * @param {string} outputPath - Path to destination image
   * @param {object} options - Processing options
   * @returns {Promise<object>} Result with file info
   */
  static async processImage(inputPath, outputPath, options = {}) {
    const {
      quality = 85,
      removeMetadata = true,
    } = options;

    try {
      const ext = path.extname(inputPath).toLowerCase();
      let pipeline = sharp(inputPath);

      // Get metadata to determine format and preserve orientation
      const metadata = await pipeline.metadata();
      const orientation = metadata.orientation;

      // Apply orientation correction (this rotates the image based on EXIF orientation)
      if (orientation && orientation > 1) {
        // Sharp automatically handles orientation when we use rotate
        // We'll apply the orientation by letting sharp normalize it
        pipeline = pipeline.rotate();
      }

      // Remove metadata (removes all EXIF data including orientation tag)
      pipeline = pipeline.withMetadata(false);

      // Apply compression based on format
      switch (ext) {
        case '.jpg':
        case '.jpeg':
          pipeline = pipeline.jpeg({ quality, progressive: true, mozjpeg: true });
          break;

        case '.png':
          // PNG compression: quality 0-9 (maps from 0-100)
          const pngQuality = Math.ceil((quality / 100) * 9);
          pipeline = pipeline.png({ quality: pngQuality, compressionLevel: 9 });
          break;

        case '.webp':
          pipeline = pipeline.webp({ quality });
          break;

        case '.gif':
          // GIF compression via palette reduction
          pipeline = pipeline.gif({ colors: Math.max(2, Math.ceil(256 * (quality / 100))) });
          break;

        case '.tiff':
        case '.tif':
          // TIFF compression
          pipeline = pipeline.tiff({ compression: 'lzw', quality });
          break;

        default:
          // For unsupported formats, just copy
          await fs.copyFile(inputPath, outputPath);
          return { originalSize: metadata.size, compressedSize: (await fs.stat(outputPath)).size };
      }

      // Write to output
      const buffer = await pipeline.toBuffer();
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.writeFile(outputPath, buffer);

      // Strip all remaining metadata using exiftool for thorough removal
      // This ensures camera model, GPS, and all other metadata is removed
      if (removeMetadata) {
        try {
          await execFileAsync('exiftool', ['-all=', '-overwrite_original', outputPath]);
        } catch (error) {
          // exiftool might not be available, but don't fail - sharp already removed most metadata
          console.warn(`Warning: Could not run exiftool for complete metadata removal: ${error.message}`);
        }
      }

      // Get file sizes for reporting
      const originalStat = await fs.stat(inputPath);
      const compressedStat = await fs.stat(outputPath);

      return {
        originalSize: originalStat.size,
        compressedSize: compressedStat.size,
        compressionRatio: ((1 - compressedStat.size / originalStat.size) * 100).toFixed(1),
      };
    } catch (error) {
      throw new Error(`Failed to process ${inputPath}: ${error.message}`);
    }
  }

  /**
   * Validate image file is readable
   * @param {string} filePath - Path to image file
   * @returns {Promise<boolean>}
   */
  static async isValidImage(filePath) {
    try {
      const metadata = await sharp(filePath).metadata();
      return !!metadata.format;
    } catch {
      return false;
    }
  }
}

module.exports = ImageProcessor;
