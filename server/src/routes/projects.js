const crudRouter = require("../lib/crudRouter");
const Project = require("../models/Project");
const sanitizeHtml = require("../lib/sanitizeHtml");

// `description` é HTML do editor do painel: limpa na gravação, antes de chegar ao banco.
const clean = (body) => ("description" in body ? { ...body, description: sanitizeHtml(body.description) } : body);

module.exports = crudRouter(Project, { clean });
