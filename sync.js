require('./models').db.sync({ alter: true }).then(() => { console.log('Tabelas criadas.'); process.exit(); });
