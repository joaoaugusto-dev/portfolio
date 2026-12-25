const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// `name` e `cat` só valem para type "tech".
const Skill = sequelize.define("Skill", {
  type: { type: DataTypes.STRING, allowNull: false, defaultValue: "tech" },
  name: { type: DataTypes.STRING },
  icon: { type: DataTypes.STRING, allowNull: false, defaultValue: "fa-solid fa-code" },
  cat: { type: DataTypes.STRING },
  pt: { type: DataTypes.STRING, allowNull: false },
  en: { type: DataTypes.STRING, allowNull: false },
  order: { type: DataTypes.INTEGER, defaultValue: 0 },
});

module.exports = Skill;
