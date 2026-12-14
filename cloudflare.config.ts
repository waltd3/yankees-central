import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

// The D1 database's id, printed by `npx cf d1 create yankees-central` (see
// README). scripts/deploy.mjs reads it from here to apply migrations.
export const DATABASE_ID = "7e257d97-d0f7-4cfd-bf4d-fb6f968c995b";

// Cloudflare Access (protects /admin): your Zero Trust team domain, e.g.
// "yourteam.cloudflareaccess.com", and the Application Audience (AUD) tag of
// the Access application. Neither is secret.
const ACCESS_TEAM_DOMAIN = "fragrant-sky-ef7a.cloudflareaccess.com";
const ACCESS_AUD = "f97d0513e8408f07f03c505dfdd4a85211890703b6a50fd4c5d9e4fde3ca19a1";

export default defineConfig({
  worker: {
    name: "yankees-central",
    entrypoint,
    compatibilityDate: "2026-12-08",
    observability: { enabled: true },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*", "/media/*"],
    },
    // The Access application protects yankeescentral.com/admin and /api/admin,
    // so the admin works only on this hostname. (www is best handled with a
    // redirect rule to the bare domain.)
    domains: ["yankeescentral.com"],
    env: {
      DB: bindings.d1({ id: DATABASE_ID, name: "yankees-central" }),
      MEDIA: bindings.r2({ name: "yankees-central-media" }),
      SITE_URL: bindings.text(process.env.YC_SITE_URL ?? "https://yankeescentral.com"),
      ACCESS_TEAM_DOMAIN: bindings.text(ACCESS_TEAM_DOMAIN),
      ACCESS_AUD: bindings.text(ACCESS_AUD),
      // Only `npm run dev` sets YC_DEV_ADMIN, to skip the Access check on
      // localhost. Production builds always get "0".
      DEV_ADMIN: bindings.text(process.env.YC_DEV_ADMIN === "1" ? "1" : "0"),
    },
  },
});
