const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Servico = sequelize.define(
  'servico',
  {
    id_servico: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nome_servico: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    vlr_servico: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 100.0,
      get() {
        const valor = this.getDataValue('vlr_servico');
        return valor === null || valor === undefined ? null : Number(valor);
      },
    },
    codigo_prestador: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    timestamps: false,
    freezeTableName: true,
  }
);

module.exports = Servico;
