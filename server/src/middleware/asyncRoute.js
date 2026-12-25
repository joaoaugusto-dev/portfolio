// Express 4 não captura rejeição de Promise: sem isto a requisição fica sem resposta.
function asyncRoute(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = asyncRoute;
