import express from "express";
import { getIntersection, resetIntersection } from "../core/core.js";
import type { Command } from "../../shared/types.js";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("frontend/dist"));

app.get("/api/", (_req, res) => {
  const intersection = getIntersection();

  res.json(intersection.json());
});

app.post("/api/command", (req, res) => {
  const { command } = req.body as { command: Command };

  const intersection = getIntersection();
  try {
    intersection.feed(command);
    const result = intersection.json();
    res.json(result);
  } catch (error) {
    return res.status(400).json({
      error: `Error processing command: ${
        error instanceof Error ? error.message : String(error)
      }`,
    });
  }
});

app.post("/api/reset", (_req, res) => {
  const intersection = resetIntersection();
  res.json(intersection.json());
});

app.use((req, res, next) => {
  res.status(404).json({
    error: "Not Found",
  });
});

export default function createApi() {
  app.listen(5500, () => {
    console.log("API server is running on http://localhost:5500");
  });
}
