# Guia passo a passo — EduConecta (PostgreSQL + Docker + Deploy)

Este guia leva você de **zero até o projeto rodando e publicado na internet**. Siga na ordem.

| Parte | O que você faz | Tempo |
|---|---|---|
| 1 | Rodar na sua máquina com o **PostgreSQL já instalado** | ~10 min |
| 2 | Rodar tudo com **Docker Compose** (igual produção) | ~10 min |
| 3 | Publicar no **GitHub** com testes automáticos (CI) | ~10 min |
| 4 | **Deploy na internet** (Render) | ~20 min |
| 5 | Alternativa: servidor próprio (VPS) | opcional |
| 6 | Checklist e solução de problemas | consulta |

---

## Parte 1 — Rodar na sua máquina (PostgreSQL local)

### 1.1 Pré-requisitos
- **Node.js 18+** (`node -v` para conferir) — https://nodejs.org
- **PostgreSQL** instalado e em execução (você já tem)
- **Git** — https://git-scm.com

### 1.2 Criar o banco e o usuário
Abra o **SQL Shell (psql)** (Windows: menu Iniciar) ou, no terminal, `psql -U postgres`. Informe a senha que definiu na instalação do PostgreSQL e execute:

```sql
CREATE USER educonecta WITH PASSWORD 'educonecta';
CREATE DATABASE educonecta OWNER educonecta;
CREATE DATABASE educonecta_test OWNER educonecta;
\q
```
> `educonecta_test` é usado só pelos testes automatizados (eles apagam os dados desse banco, nunca do principal).
> Preferiu o pgAdmin? Rode os mesmos comandos na janela *Query Tool*.

### 1.3 Configurar e iniciar o back-end
Na pasta do projeto:

```bash
npm install
cp .env.example .env          # Windows (cmd): copy .env.example .env
```
O `.env` já vem com `DATABASE_URL=postgres://educonecta:educonecta@localhost:5432/educonecta`. Se sua porta ou senha forem diferentes, edite essa linha. (Caracteres especiais na senha precisam de *URL-encode*, ex.: `@` vira `%40`.)

```bash
npm run migrate    # cria as tabelas
npm run seed       # (opcional) dados de exemplo para demonstração
npm start
```
Você verá: `EduConecta API [development] em http://localhost:3000`.

**Confira:**
- http://localhost:3000/health → `{"status":"ok"}`
- http://localhost:3000/docs → documentação Swagger

### 1.4 Iniciar o front-end (outro terminal)
```bash
cd frontend
npm install
cp .env.example .env          # Windows (cmd): copy .env.example .env
npm run dev
```
Abra **http://localhost:5173**.

### 1.5 Testar o fluxo na prática
Contas criadas pelo `npm run seed` (senha `123456`):

| Perfil | E-mail |
|---|---|
| Aluno | joao@educonecta.org |
| Voluntário | ana@educonecta.org |
| Admin | admin@educonecta.org (senha `admin123`) |

1. Entre como **aluno** → clique em *Inscrever-se* numa aula → veja em *Minhas inscrições*.
2. Entre como **voluntário** → *Minhas aulas* → crie uma aula → marque como *Concluir*.
3. Volte como **aluno** → *Minhas inscrições* → avalie a aula concluída.
4. Abra **Impacto** e veja os números atualizando.

### 1.6 Rodar os testes automatizados
```bash
npm test
```
Devem passar 3 testes (fluxo completo, concorrência de vagas, permissões).

---

## Parte 2 — Rodar com Docker Compose (ambiente igual ao de produção)

Sobe **PostgreSQL + API + front-end (nginx)** com um comando. Instale o **Docker Desktop** — https://www.docker.com/products/docker-desktop

> Se o Compose usar a porta 5432 e seu PostgreSQL local estiver rodando, não há conflito: o banco do Docker **não** expõe porta para fora.

### 2.1 Criar o `.env` com segredos de verdade
```bash
cp .env.example .env          # Windows (cmd): copy .env.example .env
```
Gere um segredo forte para o JWT:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Edite o `.env`:
```env
JWT_SECRET=<cole o valor gerado acima>
ADMIN_EMAIL=seu@email.com
ADMIN_PASSWORD=UmaSenhaForte123
POSTGRES_PASSWORD=outra-senha-forte-sem-simbolos
```
> Em modo produção a API **se recusa a iniciar** com `JWT_SECRET` curto ou senha de admin padrão. Isso é proposital.
> Use apenas letras e números em `POSTGRES_PASSWORD` para evitar problemas na URL de conexão.

### 2.2 Subir
```bash
docker compose up -d --build
docker compose ps             # os 3 serviços devem estar "running/healthy"
```
Acesse **http://localhost:8080** (o front fala com a API em `/api`, no mesmo endereço, sem CORS).
- Swagger: http://localhost:8080/docs/
- Health: http://localhost:8080/api/health

### 2.3 Dados de exemplo (opcional)
```bash
docker compose exec api node src/seed.js
```

### 2.4 Comandos úteis
```bash
docker compose logs -f api            # logs da API
docker compose restart api
docker compose down                   # para tudo (mantém os dados)
docker compose down -v                # para tudo E APAGA o banco

# Backup do banco
docker compose exec db pg_dump -U educonecta educonecta > backup.sql
# Restaurar
cat backup.sql | docker compose exec -T db psql -U educonecta educonecta
```

---

## Parte 3 — GitHub + CI (testes automáticos)

### 3.1 Antes do primeiro commit
Confirme que o `.env` **não** será enviado: `git status` não deve listar `.env`. (O `.gitignore` já o ignora.) **Nunca** suba senhas ou segredos.

### 3.2 Publicar
Crie um repositório vazio no GitHub e execute:
```bash
git init
git add .
git commit -m "EduConecta: API Node + PostgreSQL + front React + Docker"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/educonecta.git
git push -u origin main
```

### 3.3 Ver o CI funcionando
No GitHub → aba **Actions**. O arquivo `.github/workflows/ci.yml` roda a cada push:
1. sobe um PostgreSQL de teste e executa `npm test`;
2. compila o front-end;
3. faz o build das duas imagens Docker.

Um ✅ verde no repositório é um bom sinal para quem avaliar o projeto.

---

## Parte 4 — Deploy na internet (Render)

O arquivo `render.yaml` descreve tudo (banco, API e site). O Render tem plano gratuito, ideal para entrega acadêmica.

> ⚠️ Limitações do plano gratuito (confira os valores atuais no site): a API "dorme" após alguns minutos sem uso (a primeira requisição demora ~1 min) e o banco gratuito expira após um período. Para algo duradouro, use um plano pago.

### 4.1 Passo a passo
1. Crie conta em https://render.com e conecte seu GitHub.
2. **New → Blueprint** → escolha o repositório `educonecta` → *Connect*.
3. O Render lê o `render.yaml` e pede 4 valores:
   | Variável | O que colocar |
   |---|---|
   | `ADMIN_EMAIL` | seu e-mail de administrador |
   | `ADMIN_PASSWORD` | senha forte (mín. 8 caracteres) |
   | `CORS_ORIGIN` | `https://educonecta-web.onrender.com` |
   | `VITE_API_URL` | `https://educonecta-api.onrender.com` |
4. Clique em **Apply**. Aguarde os 3 recursos ficarem *Live* (3 a 8 min). O `JWT_SECRET` é gerado automaticamente.
5. **Confirme as URLs reais** no painel. Se o Render tiver acrescentado um sufixo ao nome (nome já em uso), ajuste:
   - na API: `CORS_ORIGIN` = URL real do site;
   - no site: `VITE_API_URL` = URL real da API, depois **Manual Deploy → Clear build cache & deploy** (essa variável é lida na hora do build).

### 4.2 Verificar
- `https://SUA-API.onrender.com/health` → `{"status":"ok"}`
- `https://SUA-API.onrender.com/docs` → Swagger
- `https://SEU-SITE.onrender.com` → aplicação. Cadastre uma conta e teste.

### 4.3 Dados de exemplo no banco do Render (opcional)
O plano gratuito não tem terminal. Rode o seed da sua máquina usando a **External Database URL** (painel do banco → *Connections*):

```bash
# Mac/Linux
DATABASE_URL="<External Database URL>" DB_SSL=true npm run seed
```
```powershell
# Windows PowerShell
$env:DATABASE_URL="<External Database URL>"; $env:DB_SSL="true"; npm run seed
```
> O seed cria contas de demonstração com senha `123456`. Use só para apresentação; para uso real, não rode o seed.

### 4.4 Atualizações
A cada `git push` na `main`, o Render refaz o deploy automaticamente. As migrations rodam sozinhas na inicialização da API.

---

## Parte 5 — Alternativa: servidor próprio (VPS)

Em qualquer VPS (Ubuntu) com Docker instalado:
```bash
git clone https://github.com/SEU-USUARIO/educonecta.git && cd educonecta
cp .env.example .env && nano .env        # defina os segredos (Parte 2.1)
docker compose up -d --build
```
Para **HTTPS** com domínio próprio, coloque o [Caddy](https://caddyserver.com) na frente (certificado automático). Exemplo de `Caddyfile`:
```
seudominio.com {
    reverse_proxy localhost:8080
}
```
e defina `WEB_PORT=8080` no `.env`. Aponte o DNS do domínio para o IP do servidor e libere as portas 80/443 no firewall.

---

## Parte 6 — Checklist e problemas comuns

### Checklist antes de entregar / publicar
- [ ] `npm test` passa
- [ ] `.env` **não** está no GitHub
- [ ] `JWT_SECRET` forte e `ADMIN_PASSWORD` trocada
- [ ] `/health` responde `ok` e `/docs` abre
- [ ] Fluxo testado: cadastro → criar aula → inscrever → concluir → avaliar
- [ ] README com seu nome completo e e-mail
- [ ] Link do repositório (e da aplicação publicada) enviado no Classroom

### Problemas comuns
| Sintoma | Causa provável | Solução |
|---|---|---|
| `password authentication failed for user` | Senha/usuário do `DATABASE_URL` errados | Confira o `.env` e o usuário criado no passo 1.2 |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL parado ou porta diferente | Inicie o serviço do PostgreSQL; confira a porta (padrão 5432) |
| `database "educonecta" does not exist` | Banco não criado | Refaça o passo 1.2 |
| `permission denied for schema public` | Banco criado sem `OWNER educonecta` | `ALTER DATABASE educonecta OWNER TO educonecta;` |
| API não inicia em produção: "Configuração inválida" | `JWT_SECRET` curto ou `ADMIN_PASSWORD` padrão | Ajuste o `.env` (Parte 2.1) |
| Front mostra "Não foi possível conectar à API" | API desligada ou `VITE_API_URL` errada | Suba a API; confira `frontend/.env`; reinicie o `npm run dev` |
| Erro de CORS no navegador | `CORS_ORIGIN` não bate com a URL do front | Ajuste `CORS_ORIGIN` na API (sem `/` no final) |
| `POSTGRES_PASSWORD` / `JWT_SECRET` "obrigatório" ao subir o Compose | `.env` ausente ou incompleto | Faça o passo 2.1 |
| Render: primeira requisição lenta | Plano gratuito "dormindo" | Aguarde ~1 min; é esperado |
| Porta 3000/5173/8080 em uso | Outro programa usando a porta | Mude `PORT` / `WEB_PORT` ou encerre o outro programa |
| `Too many requests` | Limite anti-abuso (30 logins/15 min por IP) | Aguarde alguns minutos |

---

## O que há de "profissional" neste projeto
- **Migrations versionadas** (`migrations/*.sql`) aplicadas automaticamente e com trava contra execução simultânea
- **Transação com lock** na inscrição: mesmo com muitos acessos simultâneos, nunca passa da lotação (coberto por teste)
- **Segurança**: senhas com bcrypt, JWT, `helmet`, rate limit, CORS restrito, validação com Zod, falha de inicialização se a configuração de produção for insegura
- **Operação**: `/health`, logs, encerramento gracioso, retry de conexão com o banco, Docker multi-stage, usuário não-root no container
- **Qualidade**: testes contra PostgreSQL real + CI no GitHub Actions
