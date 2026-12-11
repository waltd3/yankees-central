import { Hono } from "hono";
import type { AppEnv } from "./env";
import { requireAdmin } from "./auth";
import { publicRoutes } from "./routes/public";
import { adminRoutes } from "./routes/admin";

const app = new Hono<AppEnv>();

app.use("/api/admin/*", requireAdmin);
app.route("/api/admin", adminRoutes);
app.route("/api", publicRoutes);
app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));

// Photos uploaded from the admin live in R2.
app.get("/media/*", async (c) => {
  const key = c.req.path.replace(/^\/media\//, "");
  if (!key || key.includes("..")) return c.notFound();
  const obj = await c.env.MEDIA.get(key);
  if (!obj) return c.notFound();
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(obj.body, { headers });
});

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Something went wrong. Please try again." }, 500);
});

export default app;
