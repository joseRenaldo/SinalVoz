const { Sequelize, DataTypes: T } = require('sequelize');
const db = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres', dialectModule: require('pg'), logging: false,
  dialectOptions: { ssl: { require: true } },
});
const Usuario = db.define('usuario', {
  nome: { type: T.STRING, allowNull: false, validate: { notEmpty: true } },
  email: { type: T.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  senha: { type: T.STRING, allowNull: false },
});
const Conversa = db.define('conversa', {
  titulo: { type: T.STRING, allowNull: false, validate: { notEmpty: true } },
});
const Mensagem = db.define('mensagem', {
  tipo: { type: T.ENUM('LIBRAS', 'TEXTO', 'VOZ'), allowNull: false, defaultValue: 'TEXTO' },
  texto: { type: T.TEXT, allowNull: false, validate: { notEmpty: true } },
  favorita: { type: T.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: 'mensagens' });
const fk = (name) => ({ foreignKey: { name, allowNull: false }, onDelete: 'CASCADE' });
Usuario.hasMany(Conversa, fk('usuarioId')); Conversa.belongsTo(Usuario, fk('usuarioId'));
Conversa.hasMany(Mensagem, fk('conversaId')); Mensagem.belongsTo(Conversa, fk('conversaId'));
module.exports = { db, Usuario, Conversa, Mensagem };
