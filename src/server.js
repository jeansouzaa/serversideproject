require('dotenv/config');
const bcrypt = require('bcryptjs');
const app = require('./app');
const { sequelize, Usuario } = require('./models');

async function seedUsuarioPadrao() {
  const senhaHash = await bcrypt.hash('123456', 10);
  await Usuario.findOrCreate({
    where: { username: 'admin' },
    defaults: {
      username: 'admin',
      senha: senhaHash,
    },
  });
}

async function inicializarAplicacao() {
  await sequelize.authenticate();
  await seedUsuarioPadrao();
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  inicializarAplicacao()
    .then(() => {
      app.listen(port, () => {
        console.log(`Servidor executando na porta ${port}`);
      });
    })
    .catch((erro) => {
      console.error('Erro ao inicializar a aplicação:', erro);
      process.exit(1);
    });
}

module.exports = {
  inicializarAplicacao,
};
