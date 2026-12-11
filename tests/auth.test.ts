import { describe, expect, it } from "vitest";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { normalizeTeamDomain, verifyAccessToken } from "../worker/auth";

const TEAM = "yc.cloudflareaccess.com";
const AUD = "aud-tag-123";

async function setup() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
  const getKey = createLocalJWKSet({ keys: [jwk] });
  const sign = (claims: Record<string, unknown>, opts: { iss?: string; aud?: string; exp?: string } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(opts.iss ?? `https://${TEAM}`)
      .setAudience(opts.aud ?? AUD)
      .setIssuedAt()
      .setExpirationTime(opts.exp ?? "1h")
      .sign(privateKey);
  return { getKey, sign };
}

describe("Cloudflare Access token check", () => {
  it("accepts a valid token and returns the email", async () => {
    const { getKey, sign } = await setup();
    expect(await verifyAccessToken(await sign({ email: "dad@example.com" }), TEAM, AUD, getKey)).toBe("dad@example.com");
  });

  it("rejects missing, wrong-audience, wrong-issuer, expired and forged tokens", async () => {
    const { getKey, sign } = await setup();
    const other = await setup();
    expect(await verifyAccessToken(undefined, TEAM, AUD, getKey)).toBeNull();
    expect(await verifyAccessToken("garbage", TEAM, AUD, getKey)).toBeNull();
    expect(await verifyAccessToken(await sign({ email: "a@b.c" }, { aud: "other" }), TEAM, AUD, getKey)).toBeNull();
    expect(await verifyAccessToken(await sign({ email: "a@b.c" }, { iss: "https://evil.cloudflareaccess.com" }), TEAM, AUD, getKey)).toBeNull();
    expect(await verifyAccessToken(await sign({ email: "a@b.c" }, { exp: "-1m" }), TEAM, AUD, getKey)).toBeNull();
    expect(await verifyAccessToken(await other.sign({ email: "a@b.c" }), TEAM, AUD, getKey)).toBeNull();
  });

  it("refuses when Access isn't configured", async () => {
    const { getKey, sign } = await setup();
    expect(await verifyAccessToken(await sign({ email: "a@b.c" }), "", AUD, getKey)).toBeNull();
    expect(await verifyAccessToken(await sign({ email: "a@b.c" }), TEAM, "", getKey)).toBeNull();
  });

  it("normalizes the team domain", () => {
    expect(normalizeTeamDomain("https://yc.cloudflareaccess.com/")).toBe(TEAM);
  });
});
