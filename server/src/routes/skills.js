const crudRouter = require("../lib/crudRouter");
const Skill = require("../models/Skill");

module.exports = crudRouter(Skill);
