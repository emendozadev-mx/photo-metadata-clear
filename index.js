#!/usr/bin/env node

const { program } = require('commander');
const fs = require('fs').promises;
const path = require('path');
const Logger = require('./lib/logger');
const CopyWithoutMetadata = require('./lib/copyWithoutMetadata');
const ImageProcessor = require('./lib/imageProcessor');

const packageJson = require('./package.json');

async function loadConfig(configPath) {
  try {
    const configContent = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(configContent);
  } catch (error) {
    throw new Error(`Failed to load config file: ${error.message}`);
  }
}

async function main() {
  program
    .version(packageJson.version)
    .description('Copy photos to another folder without metadata (EXIF data) and with optional compression')
    .option('-i, --input <path>', 'Source directory containing photos')
    .option('-o, --output <path>', 'Destination directory for photos without metadata')
    .option('-c, --config <path>', 'Path to JSON configuration file')
    .option('-q, --quality <number>', 'Compression quality 0-100 (default: 85)', '85')
    .option('-d, --dry-run', 'Preview operations without copying files')
    .option('-s, --skip-existing', 'Skip photos that already exist in output directory')
    .option('-v, --verbose', 'Show detailed logging output')
    .parse(process.argv);

  const options = program.opts();

  try {
    // Load config file if provided
    let config = {};
    if (options.config) {
      config = await loadConfig(options.config);
    }

    // CLI arguments override config file
    const inputDir = options.input || config.input;
    const outputDir = options.output || config.output;
    const quality = parseInt(options.quality || config.quality || 85);
    const dryRun = options.dryRun || config.dryRun || false;
    const skipExisting = options.skipExisting || config.skipExisting || false;
    const verbose = options.verbose || config.verbose || false;

    // Validate quality parameter
    if (quality < 0 || quality > 100 || isNaN(quality)) {
      logger.error('Quality must be a number between 0 and 100');
      process.exit(1);
    }

    // Validate required parameters
    if (!inputDir || !outputDir) {
      program.help();
      process.exit(1);
    }

    const logger = new Logger(verbose);

    // Check if exiftool is available (required for thorough metadata removal)
    logger.info('Checking if exiftool is available...');
    const exiftoolAvailable = await ImageProcessor.checkExiftoolAvailable();
    if (!exiftoolAvailable) {
      logger.warning('exiftool not found - some metadata may not be removed completely');
      logger.info('For best results, install exiftool:');
      logger.info('  Windows: choco install exiftool');
      logger.info('  macOS: brew install exiftool');
      logger.info('  Linux: sudo apt-get install libimage-exiftool-perl');
    } else {
      logger.success('exiftool is available');
    }

    // Verify output directory is writable
    logger.info('Verifying output directory permissions...');
    try {
      await fs.mkdir(outputDir, { recursive: true });
      // Try to create a temp file to verify write permissions
      const tempFile = path.join(outputDir, '.permission_test');
      await fs.writeFile(tempFile, 'test');
      await fs.unlink(tempFile);
      logger.success('Output directory is writable');
    } catch (error) {
      logger.error(`Output directory is not writable: ${error.message}`);
      process.exit(1);
    }

    // Copy photos
    logger.info(`Processing photos from: ${inputDir}`);
    logger.info(`Destination: ${outputDir}`);
    logger.info(`Compression quality: ${quality}`);
    if (dryRun) {
      logger.warning('DRY RUN MODE - No files will be copied');
    }

    const copier = new CopyWithoutMetadata(logger);
    const result = await copier.copyPhotos(inputDir, outputDir, {
      dryRun,
      skipExisting,
      quality,
    });

    logger.summary();

    if (result.failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

main();
