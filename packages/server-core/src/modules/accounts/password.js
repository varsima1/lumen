import argon2 from 'argon2';

// OWASP-recommended argon2id parameters.
const OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };
export const MIN_PASSWORD_LENGTH = 10;

export const hashPassword = (password) => argon2.hash(password, OPTIONS);

const decoyHash = hashPassword('timing-equaliser');

/** Always performs one verification so that unknown accounts take as long as known ones. */
export async function verifyPassword(hash, password) {
  const valid = await argon2.verify(hash ?? (await decoyHash), password);
  return Boolean(hash) && valid;
}
