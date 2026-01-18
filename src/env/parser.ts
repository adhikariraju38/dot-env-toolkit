/**
 * Get Node.js modules (fs and path) with lazy loading
 * Throws an error if called in browser environment
 */
function getNodeModules() {
  if (typeof (globalThis as { window?: unknown }).window !== 'undefined') {
    throw new Error('env.load() and env.parse() are only available in Node.js environments');
  }
  // Dynamic require for Node.js only
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  return { fs, path };
}

/**
 * Parse a .env file and return key-value pairs
 */
export function parseEnvFile(filePath: string): Record<string, string> {
  const { fs, path } = getNodeModules();
  const absolutePath = path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(absolutePath)) {
    return {};
  }

  const content = fs.readFileSync(absolutePath, 'utf-8');
  return parseEnvContent(content);
}

/**
 * Parse .env file content string into key-value pairs
 */
export function parseEnvContent(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = content.split(/\r?\n/);

  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const line = lines[lineNum]!.trim();

    // Skip empty lines and comments
    if (!line || line.startsWith('#')) {
      continue;
    }

    // Find the first = sign
    const equalsIndex = line.indexOf('=');
    if (equalsIndex === -1) {
      continue;
    }

    const key = line.substring(0, equalsIndex).trim();
    let value = line.substring(equalsIndex + 1).trim();

    // Skip if key is empty
    if (!key) {
      continue;
    }

    // Handle quoted values
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
      // Handle escape sequences in double-quoted strings
      if (line.substring(equalsIndex + 1).trim().startsWith('"')) {
        value = value
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\r')
          .replace(/\\t/g, '\t')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
      }
    } else {
      // Remove inline comments for unquoted values
      const commentIndex = value.indexOf('#');
      if (commentIndex !== -1) {
        value = value.substring(0, commentIndex).trim();
      }
    }

    result[key] = value;
  }

  return result;
}

/**
 * Load environment variables from a .env file into the current environment
 */
export function loadEnvFile(
  filePath = '.env',
  options: { override?: boolean } = {}
): Record<string, string> {
  const parsed = parseEnvFile(filePath);

  for (const [key, value] of Object.entries(parsed)) {
    if (options.override || process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  return parsed;
}
