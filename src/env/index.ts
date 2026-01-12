import type {
  EnvSchema,
  InferEnv,
  EnvParseOptions,
  EnvValidationError,
  EnvParseResult,
} from './types.js';
import { validators } from './validators.js';
import { loadEnvFile, parseEnvFile } from './parser.js';
import { EnvValidationException, EnvParseError } from '../utils/errors.js';

export type { EnvSchema, InferEnv, EnvParseOptions, EnvValidationError, EnvParseResult };
export { EnvValidationException, EnvParseError };

/**
 * Create a type-safe environment configuration
 *
 * @example
 * ```typescript
 * import { env } from 'dev-env-toolkit';
 *
 * const config = env.create({
 *   PORT: env.number().default(3000),
 *   DATABASE_URL: env.string(),
 *   NODE_ENV: env.enum(['development', 'production', 'test']),
 *   DEBUG: env.boolean().default(false),
 * });
 *
 * // Fully typed!
 * console.log(config.PORT); // number
 * console.log(config.DEBUG); // boolean
 * ```
 */
function create<T extends EnvSchema>(
  schema: T,
  options: EnvParseOptions = {}
): InferEnv<T> {
  const { path, throwOnError = true, env: customEnv } = options;

  // Load .env file if path is provided
  if (path) {
    loadEnvFile(path);
  }

  // Use custom env or process.env
  const envSource = customEnv ?? process.env;

  const errors: EnvValidationError[] = [];
  const result: Record<string, unknown> = {};

  for (const [key, validator] of Object.entries(schema)) {
    try {
      const value = envSource[key];
      result[key] = validator.parse(value, key);
    } catch (error) {
      if (error instanceof EnvParseError) {
        errors.push({
          key: error.key,
          message: error.message.replace(`${error.key}: `, ''),
          value: error.value,
        });
      } else {
        throw error;
      }
    }
  }

  if (errors.length > 0 && throwOnError) {
    throw new EnvValidationException(errors);
  }

  return result as InferEnv<T>;
}

/**
 * Safely parse environment variables without throwing
 *
 * @example
 * ```typescript
 * const result = env.safeParse({
 *   PORT: env.number(),
 * });
 *
 * if (result.success) {
 *   console.log(result.data.PORT);
 * } else {
 *   console.error(result.errors);
 * }
 * ```
 */
function safeParse<T extends EnvSchema>(
  schema: T,
  options: Omit<EnvParseOptions, 'throwOnError'> = {}
): EnvParseResult<InferEnv<T>> {
  const { path, env: customEnv } = options;

  // Load .env file if path is provided
  if (path) {
    loadEnvFile(path);
  }

  // Use custom env or process.env
  const envSource = customEnv ?? process.env;

  const errors: EnvValidationError[] = [];
  const result: Record<string, unknown> = {};

  for (const [key, validator] of Object.entries(schema)) {
    try {
      const value = envSource[key];
      result[key] = validator.parse(value, key);
    } catch (error) {
      if (error instanceof EnvParseError) {
        errors.push({
          key: error.key,
          message: error.message.replace(`${error.key}: `, ''),
          value: error.value,
        });
      } else {
        throw error;
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: result as InferEnv<T> };
}

/**
 * The main env object with all utilities
 */
export const env = {
  // Schema creation
  create,
  safeParse,

  // Validators
  string: validators.string,
  number: validators.number,
  boolean: validators.boolean,
  enum: validators.enum,
  array: validators.array,

  // File utilities
  load: loadEnvFile,
  parse: parseEnvFile,
};

export default env;
