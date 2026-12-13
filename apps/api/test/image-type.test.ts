import { expect, test } from 'bun:test';
import { detectImageType } from '../src/utils/image-type.ts';

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));

test('detects JPEG, PNG and WebP from their magic bytes', () => {
  expect(detectImageType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  expect(detectImageType(bytes([0x89], 'PNG', [0x0d, 0x0a]))).toBe('image/png');
  expect(detectImageType(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 '))).toBe('image/webp');
});

test('rejects anything else, whatever its name or declared type', () => {
  expect(detectImageType(bytes('<html><script>'))).toBeNull();
  expect(detectImageType(bytes('GIF89a'))).toBeNull();
  expect(detectImageType(new Uint8Array())).toBeNull();
});
