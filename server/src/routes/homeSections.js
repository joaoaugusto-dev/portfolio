const express = require("express");
const sequelize = require("../db");
const HomeSection = require("../models/HomeSection");
const requireAuth = require("../middleware/requireAuth");
const asyncRoute = require("../middleware/asyncRoute");

// Sem criar nem excluir: cada chave é um componente real da home.
const router = express.Router();
const list = () => HomeSection.findAll({ order: [["order", "ASC"]] });

router.get("/", asyncRoute(async (req, res) => res.json(await list())));

router.put("/reorder", requireAuth, asyncRoute(async (req, res) => {
  const { keys } = req.body;
  if (!Array.isArray(keys)) return res.status(400).json({ error: "keys deve ser um array" });
  await sequelize.transaction((transaction) =>
    Promise.all(keys.map((key, order) => HomeSection.update({ order }, { where: { key }, transaction }))),
  );
  res.json(await list());
}));

router.put("/:key/visible", requireAuth, asyncRoute(async (req, res) => {
  const item = await HomeSection.findOne({ where: { key: req.params.key } });
  if (!item) return res.status(404).json({ error: "Not found" });
  await item.update({ visible: !!req.body.visible });
  res.json(item);
}));

router.list = list;
module.exports = router;
