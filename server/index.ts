import { config } from "dotenv";
import express from "express";
import { app } from "./api";
config({ path: [".env.local", ".env"], quiet: true });
if (process.argv.includes("--production")) {
  app.use("/sw.js", (_req, res, next) => {
    res.set("Cache-Control", "no-cache");
    next();
  });
  app.use(express.static("dist"));
} else {
  const { createServer } = await import("vite");
  app.use(
    (
      await createServer({
        server: {
          middlewareMode: true,
          allowedHosts: [".preview.chatgpt.site"],
        },
        appType: "spa",
      })
    ).middlewares,
  );
}
app.listen(Number(process.env.PORT || 3000), "0.0.0.0");
