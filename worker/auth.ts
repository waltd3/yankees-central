import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "./env";

const jwksCache = new Map<string, JWTVerifyGetKey>();

function jwks(teamDomain: string): JWTVerifyGetKey {
  let set = jwksCache.get(teamDomain);
  if (!set) {
    set = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
    jwksCache.set(teamDomain, set);
  }
  return set;
}

export function normalizeTeamDomain(d: string): string {
  return d.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

/**
 * Verify the Cloudflare Access token on every admin API call. Access already
 * blocks unsigned visitors at the edge; checking the signed token here means a
 * misconfigured Access path can't expose the admin API.
 */
export async function verifyAccessToken(
  token: string | undefined,
  teamDomain: string,
  aud: string,
  getKey?: JWTVerifyGetKey,
): Promise<string | null> {
  if (!token || !teamDomain || !aud) return null;
  try {
    const { payload } = await jwtVerify(token, getKey ?? jwks(teamDomain), { issuer: `https://${teamDomain}`, audience: aud });
    return typeof payload.email === "string" ? payload.email : "admin";
  } catch {
    return null;
  }
}

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  // Local development only: the flag is set by `npm run dev`, and is ignored
  // unless the request really is to localhost.
  const host = new URL(c.req.url).hostname;
  if (c.env.DEV_ADMIN === "1" && (host === "localhost" || host === "127.0.0.1")) {
    c.set("adminEmail", "dev@localhost");
    return next();
  }
  const team = normalizeTeamDomain(c.env.ACCESS_TEAM_DOMAIN ?? "");
  if (!team || !c.env.ACCESS_AUD) {
    return c.json({ error: "Admin sign-in is not set up yet (ACCESS_TEAM_DOMAIN / ACCESS_AUD)." }, 503);
  }
  const token = c.req.header("Cf-Access-Jwt-Assertion") ?? getCookie(c.req.header("Cookie"), "CF_Authorization");
  const email = await verifyAccessToken(token, team, c.env.ACCESS_AUD);
  if (!email) return c.json({ error: "Not signed in" }, 401);
  c.set("adminEmail", email);
  return next();
};

function getCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}
