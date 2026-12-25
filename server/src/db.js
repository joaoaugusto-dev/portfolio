const { Sequelize } = require("sequelize");

// No mesmo servidor, sem SSL. DB_SSL=true para um banco remoto que exija.
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  dialectOptions: process.env.DB_SSL === "true" ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  logging: false,
});

module.exports = sequelize;
