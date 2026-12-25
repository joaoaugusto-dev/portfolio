const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// Matéria na imprensa. Ordenada por data, sem coluna de ordem.
const NewsItem = sequelize.define("NewsItem", {
  titlePt: { type: DataTypes.STRING, allowNull: false },
  titleEn: { type: DataTypes.STRING },
  outlet: { type: DataTypes.STRING, allowNull: false }, // veículo: jornal, site, TV...
  url: { type: DataTypes.STRING, allowNull: false },
  image: { type: DataTypes.STRING },
  date: { type: DataTypes.DATEONLY },
});

module.exports = NewsItem;
