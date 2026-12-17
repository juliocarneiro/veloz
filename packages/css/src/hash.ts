const PREFIX = 'v-';

/**
 * 53-bit string hash (cyrb53) for class names. The old 32-bit djb2 could be
 * brute-forced: a style value chosen by a user could get the same class name
 * as another component and replace its CSS.
 */
export function hash(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return PREFIX + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
