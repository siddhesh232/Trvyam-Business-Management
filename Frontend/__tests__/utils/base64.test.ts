import { bytesToBase64 } from '../../src/utils/base64';

declare const Buffer: { from(data: Uint8Array): { toString(encoding: string): string } };
const enc = (text: string) => bytesToBase64(new Uint8Array(Array.from(text).map(c => c.charCodeAt(0))));

describe('bytesToBase64', () => {
  it('matches the standard encoding for every padding length', () => {
    expect(enc('')).toBe('');
    expect(enc('f')).toBe('Zg==');
    expect(enc('fo')).toBe('Zm8=');
    expect(enc('foo')).toBe('Zm9v');
    expect(enc('foobar')).toBe('Zm9vYmFy');
  });

  it('agrees with Buffer on arbitrary bytes, including 0x00 and 0xff', () => {
    const bytes = new Uint8Array(1000).map((_, i) => (i * 37 + 11) % 256);
    bytes[0] = 0;
    bytes[1] = 255;
    expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
  });
});
