const crudRouter = require("../lib/crudRouter");
const SocialLink = require("../models/SocialLink");

module.exports = crudRouter(SocialLink);
