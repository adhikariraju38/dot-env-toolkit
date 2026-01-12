import { describe, it, expect } from 'vitest';
import { parseEnvContent } from '../src/env/parser.js';

describe('parseEnvContent', () => {
  it('should parse simple key-value pairs', () => {
    const content = `
KEY1=value1
KEY2=value2
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should ignore comments', () => {
    const content = `
# This is a comment
KEY1=value1
# Another comment
KEY2=value2
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should ignore empty lines', () => {
    const content = `
KEY1=value1

KEY2=value2

`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should handle double-quoted values', () => {
    const content = `
KEY1="value with spaces"
KEY2="value with = sign"
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value with spaces',
      KEY2: 'value with = sign',
    });
  });

  it('should handle single-quoted values', () => {
    const content = `
KEY1='value with spaces'
KEY2='value with = sign'
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value with spaces',
      KEY2: 'value with = sign',
    });
  });

  it('should handle escape sequences in double-quoted values', () => {
    const content = `
KEY1="line1\\nline2"
KEY2="tab\\there"
KEY3="escaped\\"quote"
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'line1\nline2',
      KEY2: 'tab\there',
      KEY3: 'escaped"quote',
    });
  });

  it('should handle inline comments for unquoted values', () => {
    const content = `
KEY1=value # this is a comment
KEY2=value2
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value',
      KEY2: 'value2',
    });
  });

  it('should preserve # in quoted values', () => {
    const content = `
KEY1="value with # hash"
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value with # hash',
    });
  });

  it('should handle empty values', () => {
    const content = `
KEY1=
KEY2=""
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: '',
      KEY2: '',
    });
  });

  it('should handle values with equals signs', () => {
    const content = `
KEY1=value=with=equals
KEY2="value=with=equals"
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value=with=equals',
      KEY2: 'value=with=equals',
    });
  });

  it('should trim whitespace around keys and values', () => {
    const content = `
  KEY1  =  value1
KEY2 = value2
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should handle Windows-style line endings', () => {
    const content = 'KEY1=value1\r\nKEY2=value2\r\n';
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });

  it('should skip lines without equals sign', () => {
    const content = `
KEY1=value1
INVALID_LINE
KEY2=value2
`;
    const result = parseEnvContent(content);
    expect(result).toEqual({
      KEY1: 'value1',
      KEY2: 'value2',
    });
  });
});
