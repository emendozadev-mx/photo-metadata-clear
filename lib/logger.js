const chalk = require('chalk');

class Logger {
  constructor(verbose = false) {
    this.verbose = verbose;
    this.total = 0;
    this.processed = 0;
    this.failed = 0;
    this.skipped = 0;
  }

  info(message) {
    console.log(chalk.blue('ℹ'), message);
  }

  success(message) {
    console.log(chalk.green('✓'), message);
  }

  error(message) {
    console.log(chalk.red('✗'), message);
  }

  warning(message) {
    console.log(chalk.yellow('⚠'), message);
  }

  verbose_log(message) {
    if (this.verbose) {
      console.log(chalk.gray('  →'), message);
    }
  }

  progress(current, total) {
    const percentage = Math.round((current / total) * 100);
    process.stdout.write(
      `\rProgress: ${current}/${total} (${percentage}%) | Processed: ${this.processed} | Failed: ${this.failed} | Skipped: ${this.skipped}`
    );
  }

  summary() {
    console.log('\n' + chalk.bold('\n=== Summary ==='));
    console.log(`Total files found: ${this.total}`);
    console.log(chalk.green(`Successfully processed: ${this.processed}`));
    if (this.failed > 0) {
      console.log(chalk.red(`Failed: ${this.failed}`));
    }
    if (this.skipped > 0) {
      console.log(chalk.yellow(`Skipped: ${this.skipped}`));
    }
  }

  incrementProcessed() {
    this.processed++;
  }

  incrementFailed() {
    this.failed++;
  }

  incrementSkipped() {
    this.skipped++;
  }

  setTotal(count) {
    this.total = count;
  }
}

module.exports = Logger;
