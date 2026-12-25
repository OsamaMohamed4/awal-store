import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 15, r = 8, p = 1, KEYLEN = 64;
const scrypt = (pw: string, salt: Buffer, n = N, rr = r, pp = p) =>
  new Promise<Buffer>((res, rej) => _scrypt(pw.normalize("NFKC"), salt, KEYLEN, { N: n, r: rr, p: pp, maxmem: 128 * n * rr * 2 }, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return ["scrypt", N, r, p, salt.toString("base64url"), (await scrypt(pw, salt)).toString("base64url")].join("$");
}
export async function verifyPassword(pw: string, stored: string) {
  const [alg, n, rr, pp, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await scrypt(pw, Buffer.from(salt, "base64url"), +n, +rr, +pp);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(sha256(a)), y = Buffer.from(sha256(b));
  return timingSafeEqual(x, y);
}
/** رقم طلب قصير ومايتخمنش بسهولة، من غير حروف متشابهة */
export function orderCode(len = 6) {
  const abc = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let s = "";
  while (s.length < len) for (const b of randomBytes(len * 2)) if (b < abc.length * 8 && s.length < len) s += abc[b % abc.length];
  return s;
}
