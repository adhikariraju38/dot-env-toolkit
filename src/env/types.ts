/**
 * Represents a validation error for an environment variable
 */
export interface EnvValidationError {
  key: string;
  message: string;
  value?: string;
  expected?: string;
}

/**
 * Result of parsing environment variables
 */
export type EnvParseResult<T> =
  | { success: true; data: T }
  | { success: false; errors: EnvValidationError[] };

/**
 * Options for the env parser
 */
export interface EnvParseOptions {
  /** Path to .env file (optional) */
  path?: string;
  /** Whether to throw on validation errors (default: true) */
  throwOnError?: boolean;
  /** Custom environment object (default: process.env) */
  env?: Record<string, string | undefined>;
}

/**
 * Base validator interface
 */
export interface Validator<T> {
  _type: T;
  _optional: boolean;
  _default?: T;
  parse(value: string | undefined, key: string): T;
  optional(): Validator<T | undefined>;
  default(value: T): Validator<T>;
}

/**
 * String validator with additional methods
 */
export interface StringValidator extends Validator<string> {
  min(length: number): StringValidator;
  max(length: number): StringValidator;
  url(): StringValidator;
  email(): StringValidator;
  regex(pattern: RegExp): StringValidator;
}

/**
 * Number validator with additional methods
 */
export interface NumberValidator extends Validator<number> {
  min(value: number): NumberValidator;
  max(value: number): NumberValidator;
  int(): NumberValidator;
  positive(): NumberValidator;
  port(): NumberValidator;
}

/**
 * Boolean validator
 */
export interface BooleanValidator extends Validator<boolean> {}

/**
 * Enum validator
 */
export interface EnumValidator<T extends string> extends Validator<T> {}

/**
 * Array validator with additional methods
 */
export interface ArrayValidator extends Validator<string[]> {
  separator(sep: string): ArrayValidator;
  min(length: number): ArrayValidator;
  max(length: number): ArrayValidator;
}

/**
 * Schema definition type - maps keys to validators
 */
export type EnvSchema = Record<string, Validator<unknown>>;

/**
 * Infer the output type from a schema
 */
export type InferEnv<T extends EnvSchema> = {
  [K in keyof T]: T[K]['_optional'] extends true
    ? T[K]['_type'] | undefined
    : T[K]['_type'];
};
