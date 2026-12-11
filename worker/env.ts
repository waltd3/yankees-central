export type Env = {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  SITE_URL: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  /** Local development only: skip the Cloudflare Access check. */
  DEV_ADMIN?: string;
};

export type AppEnv = { Bindings: Env; Variables: { adminEmail: string } };
