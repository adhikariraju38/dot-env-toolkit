import type { EnvValidationError } from '../env/types.js';

/**
 * Custom error class for environment validation errors
 */
export class EnvValidationException extends Error {
  public readonly errors: EnvValidationError[];

  constructor(errors: EnvValidationError[]) {
    const message = formatValidationErrors(errors);
    super(message);
    this.name = 'EnvValidationException';
    this.errors = errors;

    // Maintains proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, EnvValidationException);
    }
  }
}

/**
 * Format validation errors into a readable message
 */
function formatValidationErrors(errors: EnvValidationError[]): string {
  const lines = [
    '',
    '\x1b[31m\x1b[1mEnvironment Validation Failed\x1b[0m',
    '',
    `Found ${errors.length} error${errors.length > 1 ? 's' : ''}:`,
    '',
  ];

  for (const error of errors) {
    lines.push(`  \x1b[33m${error.key}\x1b[0m: ${error.message}`);
    if (error.value !== undefined) {
      lines.push(`    Received: \x1b[90m${error.value || '(empty)'}\x1b[0m`);
    }
    if (error.expected) {
      lines.push(`    Expected: \x1b[90m${error.expected}\x1b[0m`);
    }
    lines.push('');
  }

  lines.push('\x1b[36mTip:\x1b[0m Check your .env file or environment variables');
  lines.push('');

  return lines.join('\n');
}

/**
 * Custom error for parsing errors
 */
export class EnvParseError extends Error {
  public readonly key: string;
  public readonly value?: string;

  constructor(key: string, message: string, value?: string) {
    super(`${key}: ${message}`);
    this.name = 'EnvParseError';
    this.key = key;
    this.value = value;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, EnvParseError);
    }
  }
}
