const express = require("express");
const Experience = require("../models/Experience");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

router.get("/", async (req, res) => {
  res.json(await Experience.findAll({ order: [["start", "DESC"]] }));
});

router.post("/", requireAuth, async (req, res) => {
  res.status(201).json(await Experience.create(req.body));
});

router.put("/:id", requireAuth, async (req, res) => {
  const item = await Experience.findByPk(req.params.id);
  if (!item) return res.status(404).json({ error: "Not found" });
  await item.update(req.body);
  res.json(item);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const item = await Experience.findByPk(req.params.id);
  if (!item) return res.status(404).json({ error: "Not found" });
  await item.destroy();
  res.status(204).end();
});

module.exports = router;
