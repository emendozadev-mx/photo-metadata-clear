# Photo Metadata Clear

A Node.js CLI tool to copy photos to another folder while removing all EXIF metadata (and other metadata).

## Features

- **Metadata Removal**: Thorough removal of EXIF, GPS, camera model, IPTC, XMP, and other metadata using exiftool
- **Image Compression**: Configurable quality settings for lossy/lossless compression using sharp
- **Orientation Preservation**: Automatically corrects image orientation based on original EXIF data
- **Batch Processing**: Copy multiple photos at once while preserving folder structure
- **Dry-Run Mode**: Preview operations before actually copying files
- **Config File Support**: Use a JSON config file to store settings
- **Progress Tracking**: Real-time progress indicators with compression ratio reporting
- **Error Handling**: Graceful error handling with detailed error messages
- **Format Support**: Works with JPG, JPEG, PNG, GIF, WebP, TIFF, and SVG

## Prerequisites

### Node.js

Download and install from [nodejs.org](https://nodejs.org) (v14 or higher recommended).

### exiftool (Optional but Recommended)

For complete metadata removal (including camera model, GPS, etc.), install `exiftool`:

**Windows**
```powershell
choco install exiftool
```

**macOS**
```bash
brew install exiftool
```

**Linux (Debian/Ubuntu)**
```bash
sudo apt-get install libimage-exiftool-perl
```

**Note:** The script will still work without exiftool, but some metadata may remain. For best results, install it.

## Installation

1. Clone or download this project
2. Navigate to the project directory
3. Install dependencies:

```bash
npm install
```

## Usage

### Basic Usage

Copy photos from source directory to destination, removing metadata and compressing:

```bash
node index.js --input ./source-photos --output ./clean-photos
```

### With Custom Compression Quality

Set quality from 0 (smallest size) to 100 (best quality):

```bash
node index.js --input ./source-photos --output ./clean-photos --quality 90
```

### Dry-Run Mode

Preview what will be copied without actually copying:

```bash
node index.js --input ./source-photos --output ./clean-photos --dry-run
```

### Using a Config File

Create a `config.json` file (or use the included template):

```json
{
  "input": "./source-photos",
  "output": "./clean-photos",
  "dryRun": false,
  "skipExisting": false,
  "verbose": true
}
```

Run with config file:

```bash
node index.js --config config.json
```

### Skip Existing Files

If you've already copied some photos and want to avoid re-processing them:

```bash
node index.js --input ./source-photos --output ./clean-photos --skip-existing
```

### Verbose Mode

Show detailed logging of each file being processed:

```bash
node index.js --input ./source-photos --output ./clean-photos --verbose
```

## Command Line Options

- `-i, --input <path>` — Source directory containing photos (required)
- `-o, --output <path>` — Destination directory (required)
- `-c, --config <path>` — Path to JSON configuration file (optional)
- `-q, --quality <number>` — Compression quality 0-100 (default: 85)
- `-d, --dry-run` — Preview what would be copied without actually copying (optional)
- `-s, --skip-existing` — Skip files that already exist in output (optional)
- `-v, --verbose` — Show detailed logging output (optional)
- `-h, --help` — Display help message

## Configuration File Format

The JSON config file supports the following options:

```json
{
  "input": "./path/to/source",
  "output": "./path/to/destination",
  "quality": 85,
  "dryRun": false,
  "skipExisting": false,
  "verbose": false
}
```

**Note:** Command-line arguments override settings in the config file.

### Quality Settings

- **0-20**: Aggressive compression, small file size, lower quality
- **21-50**: Moderate compression, good balance
- **51-85**: Light compression, minimal quality loss (default: 85)
- **86-100**: Very light/no compression, highest quality

## What Gets Removed?

The script removes:
- **EXIF Data** — Camera settings, timestamps, GPS coordinates
- **Camera Model** — Camera and lens information
- **GPS Data** — Latitude, longitude, altitude
- **IPTC Tags** — Keywords, copyright, description
- **XMP Data** — Extended metadata
- **Color Profiles** — Embedded color space information
- **Other Metadata** — Any other embedded metadata

**What Gets Preserved:**
- **Image Orientation** — The image is correctly rotated based on original orientation, then all metadata is removed
- **Pixel Data** — The actual image content is preserved and compressed based on quality settings

## Compression Details

**Three-Stage Processing:**
1. **Orientation Correction** — Reads EXIF orientation data and rotates image to correct orientation
2. **Sharp Compression** — Reduces file size while re-encoding the image
   - Faster processing
   - Removes basic metadata
3. **Exiftool Stripping** — Thorough metadata removal for any remaining tags
   - Ensures camera model, GPS, and all other metadata is removed
   - More secure for privacy-sensitive use cases

**Result:** Image with correct orientation, compressed, and completely clean of metadata

**Format-Specific Handling:**
- **JPG/JPEG** — Uses mozjpeg for efficient compression with progressive encoding
- **PNG** — Lossless compression with compression level optimization
- **WebP** — Modern format with configurable quality
- **GIF** — Palette reduction based on quality setting
- **TIFF** — LZW lossless compression

## Examples

### Example 1: Basic Processing with Default Quality

```bash
node index.js --input ./source-photos --output ./compressed-photos
```

### Example 2: High Quality (Minimal Compression)

```bash
node index.js --input ./photos --output ./photos-hq --quality 95
```

### Example 3: Aggressive Compression (Small File Size)

```bash
node index.js --input ./photos --output ./photos-compact --quality 60
```

### Example 4: Dry-Run to Preview Operations

```bash
node index.js --input ./photos --output ./photos-clean --dry-run --verbose
```

### Example 5: Using Config File

Create `photo-settings.json`:
```json
{
  "input": "./vacation-photos",
  "output": "./vacation-optimized",
  "quality": 80,
  "skipExisting": true,
  "verbose": true
}
```

Then run:
```bash
node index.js --config photo-settings.json
```

### Example 6: Override Config File Quality

```bash
node index.js --config photo-settings.json --quality 90
```

## Troubleshooting

### Error: "Input directory does not exist"

**Solution:** Verify the input directory path is correct and exists

### Error: "Output directory is not writable"

**Solution:** Check that you have write permissions for the output directory

### Metadata still present in images

**Solution:**
- Ensure exiftool is installed: `exiftool -ver`
- Try running with verbose mode to see if exiftool is being used:
  ```bash
  node index.js --input ./photos --output ./clean --verbose
  ```
- If exiftool shows as "not found", install it (see Prerequisites section)
- Verify image files are not corrupted

### Some files fail to process

**Solution:** 
- Ensure the image files are not corrupted
- Check that the files are actually valid image files
- Try with verbose mode to see detailed error messages:
  ```bash
  node index.js --input ./photos --output ./clean --verbose
  ```

### Quality parameter not working as expected

**Solution:**
- Ensure quality is between 0-100
- Remember lower values = smaller files but lower quality
- Start with quality 85 (default) as a good balance
- Test with a few photos first before processing entire batch

### File size didn't reduce much

**Solution:**
- Your images may already be optimized
- Try lower quality settings (e.g., 70 instead of 85)
- PNG files compress most with lossless settings
- Check original file format - some formats compress better than others

## Performance Notes

- Processing speed depends on:
  - Number and size of photos
  - Compression quality (lower quality = faster processing)
  - Disk speed (especially for large files)
  - System resources (CPU, RAM)
  
- Typical processing speed: 2-10 seconds per photo (varies by size, quality, and system)

- Estimated file size reduction with default quality (85):
  - JPG: 20-40% smaller (already compressed format)
  - PNG: 30-50% smaller (with lossless compression)
  - Original metadata: 5-20% of file size
  
- For large batches (1000+ photos), the script may take several minutes

- **Tip**: Use lower quality settings if you prioritize speed and file size over image quality

## License

MIT

## Support

If you encounter issues:
1. Check the Troubleshooting section above
2. Ensure all dependencies are installed: `npm install`
3. Verify exiftool is available: `exiftool -ver` (recommended for complete metadata removal)
4. Try running with `--verbose` flag for more details
5. Ensure input photos are valid image files in supported formats
