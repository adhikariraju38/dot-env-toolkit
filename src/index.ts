/**
 * dev-env-toolkit
 *
 * Type-safe environment variables, config management, and debugging utilities
 * for Node.js and TypeScript projects.
 *
 * @packageDocumentation
 */

// Main env module
export { env, default } from './env/index.js';

// Types
export type {
  EnvSchema,
  InferEnv,
  EnvParseOptions,
  EnvValidationError,
  EnvParseResult,
  Validator,
  StringValidator,
  NumberValidator,
  BooleanValidator,
  EnumValidator,
  ArrayValidator,
} from './env/types.js';

// Error classes
export { EnvValidationException, EnvParseError } from './utils/errors.js';
