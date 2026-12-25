const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const GalleryItem = sequelize.define("GalleryItem", {
  image: { type: DataTypes.STRING, allowNull: false },
  captionPt: { type: DataTypes.STRING },
  captionEn: { type: DataTypes.STRING },
  // Fotos com o mesmo eventName e data formam um evento na home.
  // eventNameEn é só o texto em inglês; vazio, cai no PT.
  eventName: { type: DataTypes.STRING },
  eventNameEn: { type: DataTypes.STRING },
  eventDate: { type: DataTypes.DATEONLY },
  // Dimensões da imagem, para o site reservar o espaço antes de carregar.
  width: { type: DataTypes.INTEGER },
  height: { type: DataTypes.INTEGER },
  order: { type: DataTypes.INTEGER, defaultValue: 0 },
});

module.exports = GalleryItem;
