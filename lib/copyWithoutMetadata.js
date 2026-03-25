const fs = require('fs').promises;
const path = require('path');
const PhotoFinder = require('./photoFinder');
const ImageProcessor = require('./imageProcessor');

class CopyWithoutMetadata {
  constructor(logger) {
    this.logger = logger;
  }

  /**
   * Copy all photos from input to output, removing metadata and applying compression
   * @param {string} inputDir - Source directory
   * @param {string} outputDir - Destination directory
   * @param {object} options - Configuration options
   * @returns {Promise<object>} Summary of operations
   */
  async copyPhotos(inputDir, outputDir, options = {}) {
    const {
      dryRun = false,
      skipExisting = false,
      quality = 85,
    } = options;

    // Find all photos
    this.logger.info(`Scanning for photos in: ${inputDir}`);
    const photos = await PhotoFinder.findPhotos(inputDir);

    if (photos.length === 0) {
      this.logger.warning('No photos found');
      return { total: 0, processed: 0, failed: 0, skipped: 0 };
    }

    this.logger.success(`Found ${photos.length} photo(s)`);
    this.logger.setTotal(photos.length);

    if (dryRun) {
      this.logger.info('DRY RUN MODE - No files will be copied');
      for (const photo of photos) {
        const outputPath = PhotoFinder.getOutputPath(photo, inputDir, outputDir);
        this.logger.verbose_log(`Would process: ${photo} → ${outputPath}`);
      }
      return { total: photos.length, processed: photos.length, failed: 0, skipped: 0 };
    }

    // Process each photo
    for (let i = 0; i < photos.length; i++) {
      const inputFile = photos[i];
      const outputFile = PhotoFinder.getOutputPath(inputFile, inputDir, outputDir);

      try {
        // Check if output file already exists
        if (skipExisting) {
          try {
            await fs.access(outputFile);
            this.logger.verbose_log(`Skipping existing file: ${outputFile}`);
            this.logger.incrementSkipped();
            this.logger.progress(i + 1, photos.length);
            continue;
          } catch {
            // File doesn't exist, proceed with processing
          }
        }

        // Create output directory if it doesn't exist
        const outputFileDir = path.dirname(outputFile);
        await fs.mkdir(outputFileDir, { recursive: true });

        // Process image: compress and remove metadata
        const result = await ImageProcessor.processImage(inputFile, outputFile, {
          quality,
          removeMetadata: true,
        });
        
        this.logger.verbose_log(
          `Processed: ${outputFile} (${result.originalSize} → ${result.compressedSize} bytes, ${result.compressionRatio}% reduction)`
        );

        this.logger.incrementProcessed();
      } catch (error) {
        this.logger.error(`Failed to process ${inputFile}: ${error.message}`);
        this.logger.incrementFailed();
      }

      this.logger.progress(i + 1, photos.length);
    }

    return {
      total: photos.length,
      processed: this.logger.processed,
      failed: this.logger.failed,
      skipped: this.logger.skipped,
    };
  }
}

module.exports = CopyWithoutMetadata;
