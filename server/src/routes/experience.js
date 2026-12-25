const crudRouter = require("../lib/crudRouter");
const Experience = require("../models/Experience");

module.exports = crudRouter(Experience, { order: [["start", "DESC"]], sortable: false });
