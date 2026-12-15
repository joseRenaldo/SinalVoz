# SinalVoz API
Entidades: Usuario 1:N Conversa 1:N Mensagem.

Rotas: POST /auth/cadastro, /auth/login; PUT/DELETE /perfil; CRUD /conversas; POST /conversas/:id/mensagens; PUT/DELETE /mensagens/:id; GET /favoritos.
Rotas protegidas usam `Authorization: Bearer <token>`. O reconhecimento de Libras é simulado por enquanto.
