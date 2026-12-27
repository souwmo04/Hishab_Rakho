import { describe, expect, it } from 'vitest';

import { cleanName, NAME_MAX } from '@/utils/name';

describe('user name', () => {
  it('keeps one tidy line', () => {
    expect(cleanName('  Rahim \n  Uddin ')).toBe('Rahim Uddin');
    expect(cleanName(' \t ')).toBe('');
  });
  it('limits the length without splitting a Bangla letter from its sign', () => {
    expect(cleanName('a'.repeat(50))).toHaveLength(NAME_MAX);
    expect(cleanName('কি'.repeat(50))).toBe('কি'.repeat(NAME_MAX));
  });
});
