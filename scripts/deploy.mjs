// Release: apply any new database migrations, then deploy the site.
// Workers Builds runs this on every push to main (deploy command: npm run deploy).
//   node scripts/deploy.mjs            -> migrate remote D1, then cf deploy
//   node scripts/deploy.mjs --local    -> migrate the local dev database only
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const local = process.argv.includes("--local");
const config = readFileSync(new URL("../cloudflare.config.ts", import.meta.url), "utf8");
const id = config.match(/DATABASE_ID\s*=\s*"([^"]+)"/)?.[1];

if (!local && (!id || id.startsWith("aaaaaaaa-"))) {
  console.error("Set DATABASE_ID in cloudflare.config.ts first (see README: Cloudflare setup).");
  process.exit(1);
}

const run = (...args) => execFileSync("npx", ["cf", ...args], { stdio: "inherit" });

run("d1", "migrations", "apply", id, "--dir", "migrations", ...(local ? ["--local"] : []));
if (!local) run("deploy");
