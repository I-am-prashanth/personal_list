import "server-only";

import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "personal_session";
const SESSION_DURATION = 7 * 24 * 60 * 60;

export { COOKIE_NAME, SESSION_DURATION };

function getSecret() {
  const secret = process.env.PERSONAL_SESSION_SECRET;

  if (!secret) {
    throw new Error("PERSONAL_SESSION_SECRET is missing");
  }

  return secret;
}

export function checkPassword(password: string) {
  const expected = process.env.PERSONAL_PASSWORD;

  if (!expected) {
    throw new Error("PERSONAL_PASSWORD is missing");
  }

  const inputBuffer = Buffer.from(password);
  const expectedBuffer = Buffer.from(expected);

  return (
    inputBuffer.length === expectedBuffer.length &&
    timingSafeEqual(inputBuffer, expectedBuffer)
  );
}

export function createPersonalToken() {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + SESSION_DURATION,
      nonce: randomBytes(16).toString("hex"),
    })
  ).toString("base64url");

  const signature = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifyPersonalToken(token?: string) {
  if (!token) return false;

  try {
    const [payload, signature] = token.split(".");

    if (!payload || !signature) return false;

    const expectedSignature = createHmac("sha256", getSecret())
      .update(payload)
      .digest("base64url");

    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      actualBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      return false;
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    return (
      typeof decoded.exp === "number" &&
      decoded.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}