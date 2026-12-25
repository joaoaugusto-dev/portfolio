const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// Lista fixa: uma `key` por componente da home. Só ordem e visibilidade mudam.
const HomeSection = sequelize.define("HomeSection", {
  key: { type: DataTypes.STRING, allowNull: false, unique: true },
  order: { type: DataTypes.INTEGER, defaultValue: 0 },
  visible: { type: DataTypes.BOOLEAN, defaultValue: true },
});

module.exports = HomeSection;
