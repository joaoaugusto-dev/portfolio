const crudRouter = require("../lib/crudRouter");
const NewsItem = require("../models/NewsItem");

module.exports = crudRouter(NewsItem, { order: [["date", "DESC NULLS LAST"], ["id", "DESC"]], sortable: false });
