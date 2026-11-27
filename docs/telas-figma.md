
# PinguPharma — Catálogo de Telas (para Figma)

Dois produtos:
- **Web Admin** (`front/`) — React + Tailwind, Sidebar fixa + Topbar
- **App Cidadão** (`app/`) — Expo React Native, 4 tabs + stacks

Tema web: superfícies claras (`surface-canvas`, `surface-alt`), marca `brand-500/600`, acento `accent-rose`, cantos arredondados, `GlassCard`, `StatCard`, `Badge`, `Topbar` com tabs.
Tema mobile: dark (`colors.card`, `colors.text`, `colors.textMuted`, `colors.danger`, `colors.success`, `colors.warning`), radius `md`, spacing escalonado.

---

## 1) Web Admin — layout global

- **Sidebar esquerda** (ícones lucide + label; esconde por role):
  Dashboard, PDV, Produtos, Estoque, Vendas, Clientes, Relatórios, UBS, Reservas, Cidadãos, Usuários (ADMIN), Auditoria (ADMIN).
  Rodapé: Perfil, Sair, avatar com iniciais.
- **Topbar** por página: título + tabs opcionais + ações à direita.

### 1.1 Login (`/login`)
Card centralizado. Eyebrow "Entrar" → H2 "Acesse sua conta" → subtítulo. Form: E-mail (icon Mail), Senha (icon Lock). Botão primário "Entrar" (icon ArrowRight). Link "Esqueci a senha". Mensagem de erro em bloco rosa.

### 1.2 Verify 2FA (`/verificar-2fa?token=...`)
Mesmo chrome do login. Eyebrow "Verificação em duas etapas" → "Insira o código do app". Input numérico 6–8 dígitos (icon ShieldCheck, placeholder `000000`). Submit "Verificar".

### 1.3 Esqueci / Redefinir senha (`/esqueci-senha`, `/redefinir-senha`)
Dois estados em card: 1) e-mail → "Enviar link" (sucesso: confirmação + dev token em DEV); 2) com token na URL → nova senha + confirmação → "Redefinir".

### 1.4 Dashboard (`/`)
Topbar com tabs **Geral · Vendas · Estoque · Compliance · Financeiro** (role-based).
Grid:
- Fileira de **StatCards**: faturamento 7d, nº vendas 7d, ticket médio, alertas de estoque.
- **AreaChart** faturamento 7 dias.
- **BarChart** vendas por dia.
- Card "Alertas" (badges `success/warn/danger`): estoque baixo, próximos ao vencimento.
- Atalhos: Nova venda, Lançar entrada.

### 1.5 PDV (`/pdv`)
Duas colunas:
- Esquerda: busca de produto (debounce) → lista cards com preço/estoque; cliente opcional (search).
- Direita: carrinho (linha por item: nome, qty +/-, preço, remover), subtotal, desconto, total destacado, seletor forma de pagamento (CASH/CREDIT/DEBIT/PIX/OTHER), botão **Finalizar venda**. Pós-venda: modal com recibo + botão imprimir.

### 1.6 Vendas (`/vendas`)
Topbar tabs **Todas · Concluídas · Canceladas**. Filtros de data (de/até). Tabela: data, nº, cliente, itens, total, forma pagto, status (badge). Ações: ver detalhe (drawer com linhas da venda), cancelar (ADMIN/MANAGER). Paginação.

### 1.7 Produtos — lista (`/produtos`)
Topbar tabs **Todos · Ativos · Inativos · Baixo estoque**. Linha de StatCards: estoque total, baixo, vencendo (<30d). Busca. Tabela: nome, SKU, preço, estoque, min alerta, próxima validade (badge warn se <30d), status, ações (editar). Botão "Novo produto".

### 1.8 Produto — form (`/produtos/novo`, `/produtos/:id`)
Topbar "Novo produto" / "Editar produto" + "Voltar". Grid 2 colunas:
- Esquerda: Nome, SKU, Descrição (textarea), Preço, Min estoque alerta, toggle Ativo. Botões Salvar / Excluir.
- Direita: card lateral "Resumo" (estoque, última entrada).

### 1.9 Estoque — entrada (`/estoque`)
Dois painéis:
- Form: buscar produto → selecionar → lote, quantidade, custo, validade → "Lançar entrada".
- Tabela de lotes: produto, lote, qtd, custo, validade (badge se vencendo), filtros "vencendo em X dias". Remover lote.

### 1.10 Clientes (`/clientes`)
Topbar + "Novo cliente". Busca por nome/CPF/telefone. Tabela: Nome, Documento, Contato (mail/phone), Ações (editar/excluir). Modal cadastro/edição: nome, CPF, e-mail, telefone, endereço.

### 1.11 Relatórios (`/relatorios`)
Range de datas (de/até). StatCards: receita, nº vendas, ticket médio, canceladas. **BarChart** diário. **PieChart** por forma de pagamento (legenda lateral). Tabela top produtos. Botão **Baixar** (PDF/CSV).

### 1.12 UBS (`/ubs`)  *(gestão)*
Topbar "Nova UBS". Tabela: Nome, Endereço, Cidade/UF, Coord. (lat/lon), Status (ativo), Ações (editar, gerir estoque, excluir).
Modal "Gerir estoque da UBS": tabela de produtos com quantidade por UBS (editar inline).

### 1.13 Reservas (`/reservas`)  *(backoffice)*
Topbar tabs **Pendentes · Retiradas · Expiradas · Canceladas · Todas**. Input "Validar código" + botão "Marcar como retirada". Tabela: código, cidadão (nome/CPF), produto, UBS, criada em, expira em, status (chip colorido). Ações: ver detalhe, cancelar.

### 1.14 Cidadãos (`/cidadaos`)
Topbar "Cidadãos cadastrados". Busca. Tabela read-only: Nome, CPF (formatado), E-mail, Telefone, Criado em.

### 1.15 Usuários (`/usuarios`)  *(ADMIN)*
Topbar "Novo usuário". Filtros: busca, role (ADMIN/MANAGER/SELLER). Tabela: Nome, E-mail, Role (badge), Status (ACTIVE/INACTIVE/BLOCKED), Criado, Ações (editar, reset senha, excluir). Modal cadastro: nome, e-mail, role, senha inicial.

### 1.16 Auditoria (`/auditoria`)  *(ADMIN)*
Filtros: entidade, ação, de/até. Tabela: data, usuário, ação (badge por tom), entidade, id-alvo, metadata. Botão sininho **Alertas**: lista de alertas ativos marcáveis como lidos.

### 1.17 Perfil (`/perfil`)
Card com dados: nome, e-mail, role (badge). Form: alterar nome/e-mail. Seção **Segurança**: trocar senha, ativar/desativar 2FA (fluxo QR + código).

---

## 2) App Cidadão (mobile)

Chrome: tela dark, StatusBar clara, container `Screen`. Tab bar inferior com 4 destinos.

### 2.1 Login (`/(auth)/login`)
Logo + "Entrar". Campos: CPF/e-mail, senha. Botão "Entrar". Link "Criar conta".

### 2.2 Cadastro (`/(auth)/register`)
Form: Nome, CPF, E-mail (opcional), Telefone (opcional), Senha. Botão "Cadastrar". Validação: nome/CPF/senha obrigatórios.

### 2.3 Tab **Home — Buscar medicamento** (`/(tabs)/home`)
Título "Buscar medicamento". Input (ícone busca). Lista de cards: nome (bold), princípio ativo (muted), SKU. Toque → navega para tab UBS filtrada por produto.

### 2.4 Tab **UBS próximas** (`/(tabs)/ubs`)
Título "UBS próximas". Pede permissão de localização. Lista de cards por distância: nome, endereço "cidade/UF", distância (km), chevron. Toque abre detalhe.

### 2.5 Detalhe UBS (`/ubs/[id]`)
Header: nome, endereço, cidade/UF. Seção **Estoque disponível**: lista de produtos com quantidade; item selecionado destacado. Botão fixo inferior: "Reservar <produto>" (brand). Fallback: "Sem itens disponíveis".

### 2.6 Tab **Minhas reservas** (`/(tabs)/reservations`)
Título "Minhas reservas". Lista de cards: produto, UBS, data, chip de status (**Pendente** warn / **Retirada** success / **Expirada** muted / **Cancelada** danger). Vazio: "Você ainda não tem reservas".

### 2.7 Detalhe da reserva (`/reservations/[id]`)
Topo: **QR Code** grande + código textual + "Apresente este código na UBS". Card com linhas: Produto, Quantidade, UBS, Endereço, Status, Expira em. Botão secundário "Baixar recibo (PDF)". Se PENDING: botão **Cancelar reserva** (danger).

### 2.8 Watchlist (`/watchlist`)
Título "Avisos de reposição". Subtítulo explicativo (push ao voltar estoque). Lista: produto + "Remover" (danger). Vazio: "Vazio".

### 2.9 Tab **Perfil** (`/(tabs)/profile`)
Dados do usuário (nome, CPF, e-mail). Links: Watchlist, Notificações push (habilitar/desabilitar). Botão **Sair** (confirm alert).

---

## 3) Sugestão de organização no Figma

- **Páginas**: `01 • Design System`, `02 • Web Admin`, `03 • App Cidadão`, `04 • Fluxos`.
- **Frames web**: 1440×900.
- **Frames mobile**: 390×844 (iPhone 14).
- **Componentes compartilhados**: Button, Input (`Field`+`Label`+`leadingIcon`), Badge (success/warn/danger/brand), Card (Glass), StatCard, Table row, Topbar, Sidebar, TabBar mobile, Chip de status (reservation), QR card.
- **Tokens**: cores de marca, ink/muted/line, radius md/lg, spacing xs/sm/md/lg/xl.
