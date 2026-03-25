const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

class MetadataRemover {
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
   * Remove EXIF metadata from a photo file
   * @param {string} filePath - Path to the photo file
   * @returns {Promise<void>}
   */
  static async removeMetadata(filePath) {
    try {
      // Use exiftool to remove all metadata and save back to the same file
      // -all: Remove all metadata
      // -overwrite_original: Save back to same file
      await execFileAsync('exiftool', ['-all=', '-overwrite_original', filePath]);
    } catch (error) {
      throw new Error(`Failed to remove metadata from ${filePath}: ${error.message}`);
    }
  }

  /**
   * Remove EXIF metadata from a photo and save to a new location
   * @param {string} inputPath - Path to source photo
   * @param {string} outputPath - Path to destination photo
   * @returns {Promise<void>}
   */
  static async removeMetadataToNew(inputPath, outputPath) {
    try {
      // Copy file and remove metadata:
      // -all: Remove all metadata tags
      // -FileName: Use this as output filename
      // -d: Set output directory
      await execFileAsync('exiftool', [
        '-all=',
        '-overwrite_original',
        '-FileName=' + require('path').basename(outputPath),
        '-d',
        require('path').dirname(outputPath),
        inputPath
      ]);
    } catch (error) {
      throw new Error(
        `Failed to remove metadata from ${inputPath} to ${outputPath}: ${error.message}`
      );
    }
  }
}

module.exports = MetadataRemover;
