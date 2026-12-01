const { sequelize } = require('../config/database');
const Categoria = require('./Categoria');
const Prestador = require('./Prestador');
const Servico = require('./Servico');
const Usuario = require('./Usuario');

Categoria.hasMany(Prestador, {
  foreignKey: 'id_categoria',
  as: 'prestadores',
});

Prestador.belongsTo(Categoria, {
  foreignKey: 'id_categoria',
  as: 'categoria',
});

Prestador.hasMany(Servico, {
  foreignKey: 'codigo_prestador',
  as: 'servicos',
  onDelete: 'CASCADE',
  hooks: true,
});

Servico.belongsTo(Prestador, {
  foreignKey: 'codigo_prestador',
  as: 'prestador',
});

module.exports = {
  sequelize,
  Categoria,
  Prestador,
  Servico,
  Usuario,
};

