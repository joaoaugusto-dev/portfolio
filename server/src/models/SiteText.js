const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// Chave e valor: texto novo vira editável sem mudar a tabela.
const SiteText = sequelize.define("SiteText", {
  key: { type: DataTypes.STRING, allowNull: false, unique: true },
  group: { type: DataTypes.STRING, allowNull: false, defaultValue: "geral" },
  label: { type: DataTypes.STRING, allowNull: false },
  pt: { type: DataTypes.TEXT, allowNull: false },
  en: { type: DataTypes.TEXT, allowNull: false },
  order: { type: DataTypes.INTEGER, defaultValue: 0 },
});

module.exports = SiteText;
