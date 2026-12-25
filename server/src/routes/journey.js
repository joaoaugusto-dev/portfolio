const crudRouter = require("../lib/crudRouter");
const JourneyItem = require("../models/JourneyItem");

// Subitens somem junto com o item principal.
JourneyItem.addHook("beforeDestroy", (item, { transaction }) =>
  JourneyItem.destroy({ where: { parentId: item.id }, transaction }),
);

module.exports = crudRouter(JourneyItem);
