import type {
  Validator,
  StringValidator,
  NumberValidator,
  BooleanValidator,
  EnumValidator,
  ArrayValidator,
} from './types.js';
import { EnvParseError } from '../utils/errors.js';

/**
 * Base validator class with common functionality
 */
abstract class BaseValidator<T> implements Validator<T> {
  _type!: T;
  _optional = false;
  _default?: T;

  abstract parse(value: string | undefined, key: string): T;

  optional(): Validator<T | undefined> {
    const clone = this.clone();
    clone._optional = true;
    return clone as Validator<T | undefined>;
  }

  default(value: T): Validator<T> {
    const clone = this.clone();
    clone._default = value;
    return clone;
  }

  protected abstract clone(): BaseValidator<T>;

  protected getRequired(value: string | undefined, key: string): string {
    if (value === undefined || value === '') {
      if (this._default !== undefined) {
        throw new DefaultValueUsed(this._default);
      }
      if (this._optional) {
        throw new OptionalValueMissing();
      }
      throw new EnvParseError(key, 'Required environment variable is missing');
    }
    return value;
  }
}

// Sentinel classes for control flow
class DefaultValueUsed<T> {
  constructor(public value: T) {}
}

class OptionalValueMissing {}

/**
 * String validator implementation
 */
class StringValidatorImpl extends BaseValidator<string> implements StringValidator {
  private constraints: Array<(value: string, key: string) => void> = [];

  parse(value: string | undefined, key: string): string {
    try {
      const str = this.getRequired(value, key);

      for (const constraint of this.constraints) {
        constraint(str, key);
      }

      return str;
    } catch (e) {
      if (e instanceof DefaultValueUsed) return e.value as string;
      if (e instanceof OptionalValueMissing) return undefined as unknown as string;
      throw e;
    }
  }

  min(length: number): StringValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value.length < length) {
        throw new EnvParseError(
          key,
          `String must be at least ${length} characters`,
          value
        );
      }
    });
    return clone;
  }

  max(length: number): StringValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value.length > length) {
        throw new EnvParseError(
          key,
          `String must be at most ${length} characters`,
          value
        );
      }
    });
    return clone;
  }

  url(): StringValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      try {
        new URL(value);
      } catch {
        throw new EnvParseError(key, 'Invalid URL format', value);
      }
    });
    return clone;
  }

  email(): StringValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        throw new EnvParseError(key, 'Invalid email format', value);
      }
    });
    return clone;
  }

  regex(pattern: RegExp): StringValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (!pattern.test(value)) {
        throw new EnvParseError(
          key,
          `String does not match pattern ${pattern}`,
          value
        );
      }
    });
    return clone;
  }

  protected clone(): StringValidatorImpl {
    const clone = new StringValidatorImpl();
    clone._optional = this._optional;
    clone._default = this._default;
    clone.constraints = [...this.constraints];
    return clone;
  }
}

/**
 * Number validator implementation
 */
class NumberValidatorImpl extends BaseValidator<number> implements NumberValidator {
  private constraints: Array<(value: number, key: string) => void> = [];

  parse(value: string | undefined, key: string): number {
    try {
      const str = this.getRequired(value, key);
      const num = Number(str);

      if (isNaN(num)) {
        throw new EnvParseError(key, 'Invalid number format', str);
      }

      for (const constraint of this.constraints) {
        constraint(num, key);
      }

      return num;
    } catch (e) {
      if (e instanceof DefaultValueUsed) return e.value as number;
      if (e instanceof OptionalValueMissing) return undefined as unknown as number;
      throw e;
    }
  }

  min(minValue: number): NumberValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value < minValue) {
        throw new EnvParseError(
          key,
          `Number must be at least ${minValue}`,
          String(value)
        );
      }
    });
    return clone;
  }

  max(maxValue: number): NumberValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value > maxValue) {
        throw new EnvParseError(
          key,
          `Number must be at most ${maxValue}`,
          String(value)
        );
      }
    });
    return clone;
  }

  int(): NumberValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (!Number.isInteger(value)) {
        throw new EnvParseError(key, 'Number must be an integer', String(value));
      }
    });
    return clone;
  }

  positive(): NumberValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value <= 0) {
        throw new EnvParseError(key, 'Number must be positive', String(value));
      }
    });
    return clone;
  }

  port(): NumberValidator {
    return this.int().min(1).max(65535);
  }

  protected clone(): NumberValidatorImpl {
    const clone = new NumberValidatorImpl();
    clone._optional = this._optional;
    clone._default = this._default;
    clone.constraints = [...this.constraints];
    return clone;
  }
}

/**
 * Boolean validator implementation
 */
class BooleanValidatorImpl extends BaseValidator<boolean> implements BooleanValidator {
  private readonly trueValues = new Set(['true', '1', 'yes', 'on']);
  private readonly falseValues = new Set(['false', '0', 'no', 'off']);

  parse(value: string | undefined, key: string): boolean {
    try {
      const str = this.getRequired(value, key).toLowerCase();

      if (this.trueValues.has(str)) return true;
      if (this.falseValues.has(str)) return false;

      throw new EnvParseError(
        key,
        'Invalid boolean value. Expected: true, false, 1, 0, yes, no, on, off',
        str
      );
    } catch (e) {
      if (e instanceof DefaultValueUsed) return e.value as boolean;
      if (e instanceof OptionalValueMissing) return undefined as unknown as boolean;
      throw e;
    }
  }

  protected clone(): BooleanValidatorImpl {
    const clone = new BooleanValidatorImpl();
    clone._optional = this._optional;
    clone._default = this._default;
    return clone;
  }
}

/**
 * Enum validator implementation
 */
class EnumValidatorImpl<T extends string>
  extends BaseValidator<T>
  implements EnumValidator<T>
{
  constructor(private readonly values: readonly T[]) {
    super();
  }

  parse(value: string | undefined, key: string): T {
    try {
      const str = this.getRequired(value, key);

      if (!this.values.includes(str as T)) {
        throw new EnvParseError(
          key,
          `Invalid enum value. Expected one of: ${this.values.join(', ')}`,
          str
        );
      }

      return str as T;
    } catch (e) {
      if (e instanceof DefaultValueUsed) return e.value as T;
      if (e instanceof OptionalValueMissing) return undefined as unknown as T;
      throw e;
    }
  }

  protected clone(): EnumValidatorImpl<T> {
    const clone = new EnumValidatorImpl(this.values);
    clone._optional = this._optional;
    clone._default = this._default;
    return clone;
  }
}

/**
 * Array validator implementation
 */
class ArrayValidatorImpl extends BaseValidator<string[]> implements ArrayValidator {
  private sep = ',';
  private constraints: Array<(value: string[], key: string) => void> = [];

  parse(value: string | undefined, key: string): string[] {
    try {
      const str = this.getRequired(value, key);
      const arr = str
        .split(this.sep)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      for (const constraint of this.constraints) {
        constraint(arr, key);
      }

      return arr;
    } catch (e) {
      if (e instanceof DefaultValueUsed) return e.value as string[];
      if (e instanceof OptionalValueMissing) return undefined as unknown as string[];
      throw e;
    }
  }

  separator(sep: string): ArrayValidator {
    const clone = this.clone();
    clone.sep = sep;
    return clone;
  }

  min(length: number): ArrayValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value.length < length) {
        throw new EnvParseError(
          key,
          `Array must have at least ${length} items`,
          value.join(this.sep)
        );
      }
    });
    return clone;
  }

  max(length: number): ArrayValidator {
    const clone = this.clone();
    clone.constraints.push((value, key) => {
      if (value.length > length) {
        throw new EnvParseError(
          key,
          `Array must have at most ${length} items`,
          value.join(this.sep)
        );
      }
    });
    return clone;
  }

  protected clone(): ArrayValidatorImpl {
    const clone = new ArrayValidatorImpl();
    clone._optional = this._optional;
    clone._default = this._default;
    clone.sep = this.sep;
    clone.constraints = [...this.constraints];
    return clone;
  }
}

/**
 * Factory functions for creating validators
 */
export const validators = {
  string: (): StringValidator => new StringValidatorImpl(),
  number: (): NumberValidator => new NumberValidatorImpl(),
  boolean: (): BooleanValidator => new BooleanValidatorImpl(),
  enum: <T extends string>(values: readonly T[]): EnumValidator<T> =>
    new EnumValidatorImpl(values),
  array: (): ArrayValidator => new ArrayValidatorImpl(),
};
