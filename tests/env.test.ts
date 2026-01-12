import { describe, it, expect, beforeEach } from 'vitest';
import { env, EnvValidationException } from '../src/index.js';

describe('env module', () => {
  describe('string validator', () => {
    it('should parse a string value', () => {
      const result = env.create(
        { NAME: env.string() },
        { env: { NAME: 'test' } }
      );
      expect(result.NAME).toBe('test');
    });

    it('should throw for missing required string', () => {
      expect(() =>
        env.create({ NAME: env.string() }, { env: {} })
      ).toThrow(EnvValidationException);
    });

    it('should use default value when missing', () => {
      const result = env.create(
        { NAME: env.string().default('default') },
        { env: {} }
      );
      expect(result.NAME).toBe('default');
    });

    it('should return undefined for optional missing string', () => {
      const result = env.create(
        { NAME: env.string().optional() },
        { env: {} }
      );
      expect(result.NAME).toBeUndefined();
    });

    it('should validate minimum length', () => {
      expect(() =>
        env.create(
          { NAME: env.string().min(5) },
          { env: { NAME: 'abc' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate maximum length', () => {
      expect(() =>
        env.create(
          { NAME: env.string().max(3) },
          { env: { NAME: 'abcdef' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate URL format', () => {
      const result = env.create(
        { URL: env.string().url() },
        { env: { URL: 'https://example.com' } }
      );
      expect(result.URL).toBe('https://example.com');

      expect(() =>
        env.create(
          { URL: env.string().url() },
          { env: { URL: 'not-a-url' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate email format', () => {
      const result = env.create(
        { EMAIL: env.string().email() },
        { env: { EMAIL: 'test@example.com' } }
      );
      expect(result.EMAIL).toBe('test@example.com');

      expect(() =>
        env.create(
          { EMAIL: env.string().email() },
          { env: { EMAIL: 'invalid-email' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate regex pattern', () => {
      const result = env.create(
        { CODE: env.string().regex(/^[A-Z]{3}$/) },
        { env: { CODE: 'ABC' } }
      );
      expect(result.CODE).toBe('ABC');

      expect(() =>
        env.create(
          { CODE: env.string().regex(/^[A-Z]{3}$/) },
          { env: { CODE: 'abc' } }
        )
      ).toThrow(EnvValidationException);
    });
  });

  describe('number validator', () => {
    it('should parse a number value', () => {
      const result = env.create(
        { PORT: env.number() },
        { env: { PORT: '3000' } }
      );
      expect(result.PORT).toBe(3000);
    });

    it('should throw for invalid number', () => {
      expect(() =>
        env.create(
          { PORT: env.number() },
          { env: { PORT: 'not-a-number' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should use default value when missing', () => {
      const result = env.create(
        { PORT: env.number().default(8080) },
        { env: {} }
      );
      expect(result.PORT).toBe(8080);
    });

    it('should validate minimum value', () => {
      expect(() =>
        env.create(
          { PORT: env.number().min(1000) },
          { env: { PORT: '500' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate maximum value', () => {
      expect(() =>
        env.create(
          { PORT: env.number().max(1000) },
          { env: { PORT: '5000' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate integer', () => {
      expect(() =>
        env.create(
          { COUNT: env.number().int() },
          { env: { COUNT: '3.14' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate positive number', () => {
      expect(() =>
        env.create(
          { COUNT: env.number().positive() },
          { env: { COUNT: '-5' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate port number', () => {
      const result = env.create(
        { PORT: env.number().port() },
        { env: { PORT: '8080' } }
      );
      expect(result.PORT).toBe(8080);

      expect(() =>
        env.create(
          { PORT: env.number().port() },
          { env: { PORT: '99999' } }
        )
      ).toThrow(EnvValidationException);
    });
  });

  describe('boolean validator', () => {
    it('should parse true values', () => {
      const trueValues = ['true', '1', 'yes', 'on', 'TRUE', 'Yes', 'ON'];
      for (const val of trueValues) {
        const result = env.create(
          { FLAG: env.boolean() },
          { env: { FLAG: val } }
        );
        expect(result.FLAG).toBe(true);
      }
    });

    it('should parse false values', () => {
      const falseValues = ['false', '0', 'no', 'off', 'FALSE', 'No', 'OFF'];
      for (const val of falseValues) {
        const result = env.create(
          { FLAG: env.boolean() },
          { env: { FLAG: val } }
        );
        expect(result.FLAG).toBe(false);
      }
    });

    it('should throw for invalid boolean', () => {
      expect(() =>
        env.create(
          { FLAG: env.boolean() },
          { env: { FLAG: 'maybe' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should use default value when missing', () => {
      const result = env.create(
        { DEBUG: env.boolean().default(false) },
        { env: {} }
      );
      expect(result.DEBUG).toBe(false);
    });
  });

  describe('enum validator', () => {
    it('should parse valid enum value', () => {
      const result = env.create(
        { NODE_ENV: env.enum(['development', 'production', 'test'] as const) },
        { env: { NODE_ENV: 'development' } }
      );
      expect(result.NODE_ENV).toBe('development');
    });

    it('should throw for invalid enum value', () => {
      expect(() =>
        env.create(
          { NODE_ENV: env.enum(['development', 'production', 'test'] as const) },
          { env: { NODE_ENV: 'invalid' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should use default value when missing', () => {
      const result = env.create(
        { NODE_ENV: env.enum(['development', 'production', 'test'] as const).default('development') },
        { env: {} }
      );
      expect(result.NODE_ENV).toBe('development');
    });
  });

  describe('array validator', () => {
    it('should parse comma-separated values', () => {
      const result = env.create(
        { HOSTS: env.array() },
        { env: { HOSTS: 'host1,host2,host3' } }
      );
      expect(result.HOSTS).toEqual(['host1', 'host2', 'host3']);
    });

    it('should trim whitespace', () => {
      const result = env.create(
        { HOSTS: env.array() },
        { env: { HOSTS: ' host1 , host2 , host3 ' } }
      );
      expect(result.HOSTS).toEqual(['host1', 'host2', 'host3']);
    });

    it('should use custom separator', () => {
      const result = env.create(
        { HOSTS: env.array().separator('|') },
        { env: { HOSTS: 'host1|host2|host3' } }
      );
      expect(result.HOSTS).toEqual(['host1', 'host2', 'host3']);
    });

    it('should validate minimum length', () => {
      expect(() =>
        env.create(
          { HOSTS: env.array().min(3) },
          { env: { HOSTS: 'host1,host2' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should validate maximum length', () => {
      expect(() =>
        env.create(
          { HOSTS: env.array().max(2) },
          { env: { HOSTS: 'host1,host2,host3' } }
        )
      ).toThrow(EnvValidationException);
    });

    it('should use default value when missing', () => {
      const result = env.create(
        { HOSTS: env.array().default(['localhost']) },
        { env: {} }
      );
      expect(result.HOSTS).toEqual(['localhost']);
    });
  });

  describe('safeParse', () => {
    it('should return success with valid data', () => {
      const result = env.safeParse(
        { PORT: env.number() },
        { env: { PORT: '3000' } }
      );
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.PORT).toBe(3000);
      }
    });

    it('should return errors without throwing', () => {
      const result = env.safeParse(
        { PORT: env.number() },
        { env: {} }
      );
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBe(1);
        expect(result.errors[0]?.key).toBe('PORT');
      }
    });
  });

  describe('complex schema', () => {
    it('should parse a complex configuration', () => {
      const result = env.create(
        {
          PORT: env.number().port().default(3000),
          DATABASE_URL: env.string().url(),
          NODE_ENV: env.enum(['development', 'production', 'test'] as const),
          DEBUG: env.boolean().default(false),
          API_KEYS: env.array().separator(','),
          OPTIONAL_VALUE: env.string().optional(),
        },
        {
          env: {
            DATABASE_URL: 'postgres://localhost:5432/db',
            NODE_ENV: 'development',
            API_KEYS: 'key1,key2,key3',
          },
        }
      );

      expect(result.PORT).toBe(3000);
      expect(result.DATABASE_URL).toBe('postgres://localhost:5432/db');
      expect(result.NODE_ENV).toBe('development');
      expect(result.DEBUG).toBe(false);
      expect(result.API_KEYS).toEqual(['key1', 'key2', 'key3']);
      expect(result.OPTIONAL_VALUE).toBeUndefined();
    });
  });
});
