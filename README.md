# PinguPharma

Ecossistema de gestão farmacêutica + portal público de medicamentos em UBS.

Sistema completo com API Fastify e painel administrativo React que atende dois públicos distintos:

1. **Funcionários da farmácia** — controle operacional interno (produtos, estoque, PDV, vendas, relatórios).
2. **Gestão da rede pública de UBS** — cadastro de unidades, controle de estoque por UBS e liberação de reservas retiradas pelo cidadão.
3. **Cidadãos** — consumidores da API pública (`/api/v1/portal/*`) que buscam medicamentos gratuitos, reservam retirada em UBS próxima e recebem notificações.

## Monorepo

| Diretório | Stack | Papel |
|-----------|-------|-------|
| `back/` | Fastify 4 + Prisma 5 + Zod + JWT + Expo Push + PDFKit (TypeScript, SQLite dev) | API única que serve painel admin e clientes cidadão |
| `front/` | Vite + React 18 + TanStack Query + React Router + Tailwind + design system glass | Painel administrativo (farmácia + gestão UBS/reservas/cidadãos) |

> O portal do cidadão vive como conjunto de rotas públicas/autenticadas na API (`/api/v1/portal/*`). Qualquer cliente (React Native / web / integração externa) pode consumi-lo.

## Rodar em dev

```powershell
# 1. API (porta 3333)
cd back
Copy-Item .env.example .env
npm install
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev

# 2. Painel admin (porta 5173) — em outro terminal
cd front
Copy-Item .env.example .env
npm install
npm run dev
```

Credenciais padrão do seed:

- Admin: `admin@pingupharma.dev` / `Admin@123`
- Cidadão de teste: `cidadao@teste.dev` / `Teste@123`

Health check: `GET http://localhost:3333/health`.

---

## O que o sistema faz

### Autenticação e segurança (funcionários)
- Login com email + senha e emissão de par **access token / refresh token** (JWT).
- **2FA por TOTP** opcional (Google Authenticator, Authy, etc.) — fluxo de habilitação, verificação e QR code.
- Recuperação de senha por email com token de uso único (em dev o "email" cai no console via `console mailer`).
- Alteração de senha logado e atualização de perfil.
- **RBAC** com papéis `ADMIN`, `MANAGER`, `SELLER` — cada rota administrativa exige papel mínimo.
- **Log de auditoria** com IP e metadata para toda ação sensível (login, criação/edição/remoção de entidades, ajustes de estoque).

### Cadastros e catálogo
- **Produtos**: nome comercial, nome genérico/DCB (princípio ativo), SKU único, preço, estoque mínimo para alerta, ativo/inativo.
- **Lotes** por produto: número do lote, quantidade, custo unitário, validade e data de recebimento. Estoque é sempre calculado somando lotes.
- **Clientes** da farmácia: nome, documento, telefone, email.
- **Usuários funcionários**: CRUD completo, reset de senha administrativo, bloqueio/inativação.

### PDV e vendas
- Fluxo completo de **ponto de venda**: seleção de produto, uso de estoque por FIFO (lote mais próximo do vencimento sai primeiro), múltiplos itens, formas de pagamento (`CASH`, `CREDIT`, `DEBIT`, `PIX`, `OTHER`).
- Registro do vendedor, cliente associado (ou "Consumidor Final") e status (`COMPLETED`, `CANCELED`).
- **Cupom não fiscal** — impressão em HTML / geração em PDF.
- Cancelamento de venda com devolução aos lotes de origem.
- Listagem, busca e detalhamento de vendas anteriores.

### Estoque e alertas
- Entrada de mercadoria (criação de lotes).
- Cálculo de estoque agregado por produto.
- **Alertas de validade**: produtos com lotes vencendo em janela configurável.
- **Alertas de estoque mínimo**: produtos abaixo do `minStockAlert`.

### Relatórios financeiros e dashboard
- **Dashboard** com métricas do dia: vendas realizadas, ticket médio, faturamento, produtos com estoque baixo, itens vencendo.
- **Relatórios financeiros** com filtro por período: faturamento por dia, mix de formas de pagamento, top produtos.

### Portal público do cidadão (rotas `/api/v1/portal/*`)
- **Registro e login** de cidadão por email/CPF + senha, com JWT próprio.
- **Busca de medicamentos** por nome comercial ou princípio ativo.
- **UBS próximas por geolocalização** (lat/lng do cidadão + raio) mostrando quantidade disponível de cada medicamento.
- Detalhamento de uma UBS específica e seu estoque completo.
- **Reservas** de medicamento:
  - criação com validação de estoque na UBS,
  - código curto único para retirar presencialmente,
  - expiração automática em **24 h** (job que roda a cada 10 min),
  - cancelamento pelo cidadão,
  - listagem do histórico.
- **Comprovante de retirada em PDF** (`GET /portal/reservations/:id/receipt.pdf`).
- **Watchlist** — cidadão marca um medicamento e recebe push quando qualquer UBS reabastece.
- **Push notifications** via Expo Push Service — cadastro/remoção de tokens (`IOS`, `ANDROID`, `WEB`), disparo automático ao repor estoque em UBS.

### Administração da rede pública (rotas `/api/v1/admin/*`)
- **CRUD de UBS** — nome, endereço, cidade/estado, CEP, coordenadas (lat/lng), telefone, horários de funcionamento (JSON), status ativo.
- **Estoque por UBS** — quantidade disponível de cada produto, com push automático para watchers quando quantidade passa de zero.
- **Listagem de cidadãos cadastrados** (read-only, com busca).
- **Listagem de reservas** filtrando por status ou UBS.
- **Baixa de reserva** — funcionário confere o código curto e marca como retirada (`FULFILLED`), o que desconta o estoque da UBS.

### Painel `front/` — telas
- `/login`, `/verificar-2fa`, `/esqueci-senha`, `/redefinir-senha`
- `/` **Dashboard**
- `/produtos`, `/produtos/novo`, `/produtos/:id/editar`
- `/estoque` — entrada de mercadoria / gestão de lotes
- `/pdv` — ponto de venda
- `/vendas` — histórico
- `/clientes` — clientes da farmácia
- `/usuarios` — funcionários
- `/auditoria` — log de ações
- `/relatorios` — financeiro
- `/perfil` — dados pessoais e 2FA
- `/cidadaos` — cidadãos cadastrados no portal (read-only)
- `/ubs` — CRUD de UBS + gestão de estoque por UBS
- `/reservas` — reservas do portal + baixa por código

---

## Arquitetura da API

Clean Architecture em quatro camadas — a regra de negócio nunca importa Fastify nem Prisma.

```
back/src/
  domain/                # Regras e contratos, zero I/O
    entities/            # User, Product, Batch, Sale, SaleItem, Customer,
                         # UBS, UBSStock, Citizen, Reservation, PushToken, StockWatch
    repositories/        # I*Repository
    services/            # IHasher, ITokenService, ITwoFactorService,
                         # ICitizenTokenService, IPushService
  application/
    use-cases/           # LoginUseCase, CreateSaleUseCase, CreateReservationUseCase,
                         # FulfillReservationUseCase, UpdateUBSStockUseCase, ...
  infrastructure/
    database/            # PrismaClient + PrismaXRepository (implementa I*Repository)
    security/            # BcryptHasher, JwtTokenService, OtpTwoFactorService,
                         # CitizenJwtTokenService
    push/                # Adapter Expo Push
    pdf/                 # Geração de cupom e comprovante
  interfaces/http/
    routes/              # Fastify plugins
    dtos/                # Zod schemas
    middlewares/         # error-handler, auth (staff), citizen-auth
  shared/
    container/           # DI por factory function
    errors/              # AppError hierarchy
    logger.ts            # Pino
```

**Trocar SQLite por Postgres**: mude `provider` em `schema.prisma` e `DATABASE_URL`. Nenhum use case é afetado.
**Trocar Fastify por Express**: reescreva apenas `interfaces/http/`.
**Trocar Bcrypt/JWT/Expo**: reescreva apenas o adapter em `infrastructure/`.

## Modelo de dados (Prisma)

Entidades principais: `User`, `Product`, `Batch`, `Customer`, `Sale`, `SaleItem`, `ActivityLog`.

Entidades do portal: `UBS`, `UBSStock`, `Citizen`, `Reservation`, `StockWatch`, `PushToken`.

Constantes textuais (SQLite não tem enum nativo):
- `UserRole`: `ADMIN | MANAGER | SELLER`
- `UserStatus`: `ACTIVE | INACTIVE | BLOCKED`
- `SaleStatus`: `COMPLETED | CANCELED`
- `PaymentMethod`: `CASH | CREDIT | DEBIT | PIX | OTHER`
- `ReservationStatus`: `PENDING | FULFILLED | EXPIRED | CANCELED`
- `PushPlatform`: `IOS | ANDROID | WEB`

## Jobs em background

- **Expiração de reservas**: `setInterval` a cada 10 min executa `ExpireOldReservationsUseCase`, marcando como `EXPIRED` reservas `PENDING` cuja `expiresAt` já passou.

## Design system

Visual glass azul: superfícies translúcidas com blur, hero cards em `bg-hero-blue`, títulos em `Instrument Sans` bold + acento em `Instrument Serif` italic com cor `brand-500`.

Tokens em `front/src/design-system/`. Componentes reutilizáveis (`Input`, `Sidebar`, cards, botões) seguem os mesmos tokens.

## Segurança

- Helmet, CORS restrito por `CORS_ORIGIN`, rate limit global (100 req/min).
- Senhas com bcrypt.
- JWT separado para funcionário e cidadão (chaves e prefixos distintos).
- Middleware `requireRole` protege rotas administrativas.

## O que ainda não está pronto

- **Postgres em produção** — `DATABASE_URL` aponta para SQLite local em dev.
- **Testes automatizados** — a arquitetura em camadas já suporta (troque cada repositório concreto por um `InMemory`), mas o setup ainda não está no repo.
- **Expo Push real** — em dev os tokens são apenas logados; em produção plugar credenciais Expo.
- **Cliente mobile próprio** (React Native / PWA) para o cidadão — hoje o portal existe só como API.

## Roadmap (portal cidadão)

Já entregue:
- Feature **#8** — Comparador de UBS próximas.
- Feature **#9** — Histórico de retirada + comprovante PDF.
- Feature **#2** — Push notification quando estoque é reposto.

Próximas oportunidades:
- Lembrete de dose e adesão ao tratamento.
- Leitor de QR de receita digital SUS.
- Modo cuidador (monitorar retirada de idoso à distância).
- Previsão ML de reposição de estoque por UBS.
