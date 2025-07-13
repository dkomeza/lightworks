import express from "express";
import { getIntersection } from "@/core/core";
import type { Direction } from "@shared/types";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/", (_req, res) => {
  const intersection = getIntersection();

  res.json(intersection.json());
});

app.post("/api/", (req, res) => {});

app.post("/api/lane", (req, res) => {
  const { road } = req.body as { road: Direction };

  getIntersection().addLane(road);
  res.json(getIntersection().json());
});

app.delete("/api/lane/:direction/:lane", (req, res) => {
  const direction = parseInt(req.params.direction, 10) as Direction;
  const lane = parseInt(req.params.lane, 10);

  getIntersection().removeLane(direction, lane);
  res.json(getIntersection().json());
});

export default function createApi() {
  app.listen(5500, () => {
    console.log("API server is running on http://localhost:5500");
  });
}
