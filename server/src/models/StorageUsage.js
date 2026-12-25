const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// Linha única (id 1): bytes usados no bucket. Evita listar tudo a cada checagem do teto.
const StorageUsage = sequelize.define("StorageUsage", {
  id: { type: DataTypes.INTEGER, primaryKey: true, defaultValue: 1 },
  bytesUsed: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
});

module.exports = StorageUsage;
