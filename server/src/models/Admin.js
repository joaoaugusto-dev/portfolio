const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// Login do painel. Criado e alterado por scripts/set-admin.js.
const Admin = sequelize.define("Admin", {
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
});

module.exports = Admin;
