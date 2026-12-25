const crudRouter = require("../lib/crudRouter");
const SiteText = require("../models/SiteText");

module.exports = crudRouter(SiteText, {
  order: [["group", "ASC"], ["order", "ASC"], ["id", "ASC"]],
  sortable: false,
});
