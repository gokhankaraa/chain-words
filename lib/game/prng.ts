/**
 * Deterministik, seed'li rastgele sayı üretici (seedrandom benzeri).
 * Aynı seed metni her ortamda (Node, tarayıcı, Vercel) aynı sayı dizisini üretir.
 *
 * - cyrb128: metni 128 bitlik bir seed'e çevirir.
 * - sfc32:   küçük, hızlı ve iyi dağılımlı bir PRNG.
 */

export type Rng = () => number;

function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

function sfc32(a: number, b: number, c: number, d: number): Rng {
  return () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

/** Seed metninden [0, 1) aralığında sayı üreten bir fonksiyon döner. */
export function createRng(seed: string): Rng {
  const rng = sfc32(...cyrb128(seed));
  // İlk çıktılar seed'e fazla bağlı olabilir; birkaç tur ısıt.
  for (let i = 0; i < 15; i++) rng();
  return rng;
}

/** [0, max) aralığında tam sayı. */
export function randomInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

/** Fisher–Yates ile karıştırılmış yeni bir dizi döner. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Ağırlıklara göre bir öğe seçer. */
export function weightedPick<T>(entries: readonly (readonly [T, number])[], rng: Rng): T {
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = rng() * total;
  for (const [item, weight] of entries) {
    r -= weight;
    if (r < 0) return item;
  }
  return entries[entries.length - 1][0];
}
