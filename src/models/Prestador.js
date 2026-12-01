const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Prestador = sequelize.define(
  'prestador',
  {
    codigo_prestador: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nome_prestador: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    tempo_experiencia: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    id_categoria: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    timestamps: false,
    freezeTableName: true,
  }
);

module.exports = Prestador;
