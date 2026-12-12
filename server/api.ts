import express from "express";
import { evaluate } from "./engine";
import { answer, key } from "./gemini";
export const app = express();
app.use(express.json({ limit: "32kb" }));
app.get("/api/status", (_, res) =>
  res.json({ configured: !!key(process.env) }),
);
let active = 0;
app.post("/api/chess", async (req, res) => {
  if (active >= 4)
    return res.status(429).json({ error: "Engine busy. Try again shortly." });
  active++;
  let searching = false;
  try {
    return res.json(
      await answer(
        req.body,
        (...args) => {
          searching = true;
          return evaluate(...args);
        },
        process.env,
      ),
    );
  } catch {
    return res
      .status(searching ? 503 : 400)
      .json({
        error: searching
          ? "Analysis unavailable. Please retry."
          : "Invalid game or request.",
      });
  } finally {
    active--;
  }
});
