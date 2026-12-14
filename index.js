const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Usuario, Conversa, Mensagem } = require('./models');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*' }));
app.use(express.json({ limit: '2mb' }));

const erro = (status, message) => Object.assign(new Error(message), { status });
const sessao = (u) => ({
  token: jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  usuario: { id: u.id, nome: u.nome, email: u.email },
});
const hash = (s) => {
  if (typeof s !== 'string' || s.length < 6) throw erro(400, 'A senha precisa de ao menos 6 caracteres.');
  return bcrypt.hash(s, 10);
};

app.get('/', (req, res) => res.json({ api: 'SinalVoz', status: 'ok' }));

app.post('/auth/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body;
  const u = await Usuario.create({ nome, email: email?.toLowerCase(), senha: await hash(senha) });
  res.status(201).json(sessao(u));
});
app.post('/auth/login', async (req, res) => {
  const { email, senha } = req.body;
  const u = await Usuario.findOne({ where: { email: String(email).toLowerCase() } });
  if (!u || !(await bcrypt.compare(String(senha), u.senha))) throw erro(401, 'E-mail ou senha inválidos.');
  res.json(sessao(u));
});

app.use(async (req, res, next) => {
  try {
    const { id } = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    req.usuario = await Usuario.findByPk(id);
  } catch {}
  if (!req.usuario) throw erro(401, 'Faça login novamente.');
  next();
});

app.put('/perfil', async (req, res) => {
  const { nome, senha } = req.body;
  if (senha) req.usuario.senha = await hash(senha);
  if (nome) req.usuario.nome = nome;
  await req.usuario.save();
  res.json(sessao(req.usuario).usuario);
});
app.delete('/perfil', async (req, res) => { await req.usuario.destroy(); res.status(204).end(); });

// Cada busca filtra pelo dono, para um usuário não acessar dados de outro
const minhaConversa = async (req, id) =>
  (await Conversa.findOne({ where: { id: Number(id) || 0, usuarioId: req.usuario.id } })) ||
  Promise.reject(erro(404, 'Conversa não encontrada.'));
const minhaMensagem = async (req) =>
  (await Mensagem.findOne({
    where: { id: Number(req.params.id) || 0 },
    include: { model: Conversa, where: { usuarioId: req.usuario.id }, attributes: [] },
  })) || Promise.reject(erro(404, 'Mensagem não encontrada.'));

app.get('/conversas', async (req, res) =>
  res.json(await Conversa.findAll({ where: { usuarioId: req.usuario.id }, order: [['updatedAt', 'DESC']] })));
app.post('/conversas', async (req, res) =>
  res.status(201).json(await Conversa.create({ titulo: req.body.titulo, usuarioId: req.usuario.id })));
app.get('/conversas/:id', async (req, res) => {
  const c = await minhaConversa(req, req.params.id);
  const mensagens = await c.getMensagems({ order: [['id', 'ASC']] });
  res.json({ ...c.toJSON(), mensagens });
});
app.put('/conversas/:id', async (req, res) => {
  const c = await minhaConversa(req, req.params.id);
  res.json(await c.update({ titulo: req.body.titulo }));
});
app.delete('/conversas/:id', async (req, res) => {
  await (await minhaConversa(req, req.params.id)).destroy();
  res.status(204).end();
});

// Reconhecimento SIMULADO: trocar por um modelo real de Libras depois
const FRASES = ['Olá, tudo bem?', 'Preciso de ajuda, por favor.', 'Obrigado(a)!', 'Onde fica o banheiro?', 'Pode repetir, por favor?', 'Bom dia!'];
app.post('/conversas/:id/mensagens', async (req, res) => {
  const c = await minhaConversa(req, req.params.id);
  let { texto, tipo, frame } = req.body;
  if (tipo === 'LIBRAS') {
    if (!frame || frame.length < 2000) throw erro(422, 'Não reconhecemos o sinal. Tente novamente.');
    texto = FRASES[Math.floor(Math.random() * FRASES.length)];
  }
  const m = await Mensagem.create({ texto, tipo, conversaId: c.id });
  c.changed('updatedAt', true); await c.save();
  res.status(201).json(m);
});
app.get('/favoritos', async (req, res) =>
  res.json(await Mensagem.findAll({
    where: { favorita: true }, order: [['id', 'DESC']],
    include: { model: Conversa, where: { usuarioId: req.usuario.id }, attributes: [] },
  })));
app.put('/mensagens/:id', async (req, res) => {
  const m = await minhaMensagem(req);
  const { texto, favorita } = req.body;
  res.json(await m.update({ texto, favorita }));
});
app.delete('/mensagens/:id', async (req, res) => { await (await minhaMensagem(req)).destroy(); res.status(204).end(); });

app.use((e, req, res, next) => {
  if (e.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ erro: 'E-mail já cadastrado.' });
  if (e.name === 'SequelizeValidationError') return res.status(400).json({ erro: 'Dados inválidos. Confira os campos.' });
  if (!e.status) console.error(e);
  res.status(e.status || 500).json({ erro: e.status ? e.message : 'Erro interno.' });
});

if (require.main === module) app.listen(3000, () => console.log('http://localhost:3000'));
module.exports = app;
