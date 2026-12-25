const express = require("express");
const sequelize = require("../db");
const requireAuth = require("../middleware/requireAuth");
const asyncRoute = require("../middleware/asyncRoute");

// CRUD padrão do painel: leitura pública, escrita só com login.
//   order      ordenação da lista
//   sortable   liga PUT /reorder (o model precisa da coluna `order`)
//   clean      trata o corpo antes de gravar
//   onUpdated  (item, anterior), depois de responder
//   onDeleted  (item), depois de responder
function crudRouter(Model, { order = [["order", "ASC"]], sortable = true, clean = (body) => body, onUpdated, onDeleted } = {}) {
  const router = express.Router();
  const list = () => Model.findAll({ order });

  const load = asyncRoute(async (req, res, next) => {
    req.item = await Model.findByPk(req.params.id);
    if (!req.item) return res.status(404).json({ error: "Not found" });
    next();
  });

  router.get("/", asyncRoute(async (req, res) => res.json(await list())));

  router.post("/", requireAuth, asyncRoute(async (req, res) => {
    res.status(201).json(await Model.create(clean(req.body)));
  }));

  // Antes de "/:id", senão o Express casa "reorder" como um id.
  if (sortable) {
    router.put("/reorder", requireAuth, asyncRoute(async (req, res) => {
      const { ids } = req.body;
      if (!Array.isArray(ids)) return res.status(400).json({ error: "ids deve ser um array" });
      await sequelize.transaction((transaction) =>
        Promise.all(ids.map((id, i) => Model.update({ order: i }, { where: { id }, transaction }))),
      );
      res.json(await list());
    }));
  }

  router.put("/:id", requireAuth, load, asyncRoute(async (req, res) => {
    const before = req.item.toJSON();
    await req.item.update(clean(req.body));
    res.json(req.item);
    onUpdated?.(req.item, before);
  }));

  router.delete("/:id", requireAuth, load, asyncRoute(async (req, res) => {
    await req.item.destroy();
    res.status(204).end();
    onDeleted?.(req.item);
  }));

  router.list = list;
  return router;
}

module.exports = crudRouter;
