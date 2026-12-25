const crudRouter = require("../lib/crudRouter");
const Course = require("../models/Course");

module.exports = crudRouter(Course);
