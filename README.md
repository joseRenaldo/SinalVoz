# SinalVoz API
Entidades: Usuario 1:N Conversa 1:N Mensagem.

1. Crie um projeto em neon.tech e copie a connection string.
2. `cp .env.example .env`, preencha, depois `npm install && npm run sync && npm start`.
3. Suba para o GitHub, importe na Vercel e cadastre DATABASE_URL, JWT_SECRET e CORS_ORIGIN (URL da PWA, sem barra final).

Rotas: POST /auth/cadastro, /auth/login; PUT/DELETE /perfil; CRUD /conversas; POST /conversas/:id/mensagens; PUT/DELETE /mensagens/:id; GET /favoritos.
Rotas protegidas usam `Authorization: Bearer <token>`. O reconhecimento de Libras é simulado.
