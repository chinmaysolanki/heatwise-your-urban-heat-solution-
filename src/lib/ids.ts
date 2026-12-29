import { randomBytes } from "node:crypto";

const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"; // 31 chars, no 0/o/1/l/i
const LIMIT = 256 - (256 % ALPHABET.length); // reject bytes ≥ 248 to avoid modulo bias

/** URL-safe random id without lookalike characters. 16 chars ≈ 79 bits. */
export function newId(length = 16): string {
  let out = "";
  while (out.length < length) {
    for (const b of randomBytes(length * 2)) {
      if (b < LIMIT) out += ALPHABET[b % ALPHABET.length];
      if (out.length === length) break;
    }
  }
  return out;
}
