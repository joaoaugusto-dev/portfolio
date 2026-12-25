const crudRouter = require("../lib/crudRouter");
const GalleryItem = require("../models/GalleryItem");
const { releaseCoverLater } = require("../lib/covers");

// `order` é só a posição dentro do evento; a ordem entre eventos é por data, no site
// (client/lib/gallerySort.js). Foto trocada ou excluída libera a imagem antiga.
module.exports = crudRouter(GalleryItem, {
  order: [["order", "ASC"], ["createdAt", "ASC"]],
  onUpdated: (item, before) => item.image !== before.image && releaseCoverLater(before.image),
  onDeleted: (item) => releaseCoverLater(item.image),
});
