const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// Experiência profissional. Datas em "AAAA-MM"; sem `end`, é a atual. Sem coluna
// de ordem: o site ordena pelas datas.
const month = { is: /^\d{4}-(0[1-9]|1[0-2])$/ };

const Experience = sequelize.define("Experience", {
  rolePt: { type: DataTypes.STRING, allowNull: false },
  roleEn: { type: DataTypes.STRING, allowNull: false },
  company: { type: DataTypes.STRING, allowNull: false },
  logo: { type: DataTypes.STRING(1000) },
  start: { type: DataTypes.STRING(7), allowNull: false, validate: month },
  end: { type: DataTypes.STRING(7), validate: month },
  placePt: { type: DataTypes.STRING },
  placeEn: { type: DataTypes.STRING },
  descPt: { type: DataTypes.TEXT },
  descEn: { type: DataTypes.TEXT },
  skills: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  linkUrl: { type: DataTypes.STRING(1000) },
  linkLabel: { type: DataTypes.STRING },
  photos: { type: DataTypes.ARRAY(DataTypes.TEXT), defaultValue: [] },
});

module.exports = Experience;
