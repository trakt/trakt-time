import { describe, expect, it } from 'vitest';
import { toPosterLanguages } from './toPosterLanguages.ts';

describe('toPosterLanguages', () => {
  it('should ask for nothing in english', () => {
    expect(toPosterLanguages('en')).toEqual([]);
    expect(toPosterLanguages('en-au')).toEqual([]);
  });

  it('should drop the region', () => {
    expect(toPosterLanguages('fr-ca')).toEqual(['fr']);
    expect(toPosterLanguages('pt-BR')).toEqual(['pt']);
  });

  it('should try both norwegian codes', () => {
    expect(toPosterLanguages('nb-no')).toEqual(['nb', 'no']);
  });
});
