const glob = require('glob');
const path = require('path');
const fs = require('fs').promises;

const SUPPORTED_FORMATS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'tiff', 'tif', 'svg'];

class PhotoFinder {
  static async findPhotos(inputDir) {
    try {
      // Verify input directory exists
      await fs.access(inputDir);
    } catch (error) {
      throw new Error(`Input directory does not exist: ${inputDir}`);
    }

    const patterns = SUPPORTED_FORMATS.map(
      (format) => `${inputDir}/**/*.${format}`
    );

    let files = [];
    for (const pattern of patterns) {
      const matches = glob.sync(pattern, { nocase: true });
      files = files.concat(matches);
    }

    // Remove duplicates (in case .jpg and .JPG both match)
    files = [...new Set(files)];

    return files;
  }

  static getRelativePath(filePath, baseDir) {
    return path.relative(baseDir, filePath);
  }

  static getOutputPath(inputFile, inputDir, outputDir) {
    const relativePath = this.getRelativePath(inputFile, inputDir);
    return path.join(outputDir, relativePath);
  }
}

module.exports = PhotoFinder;
