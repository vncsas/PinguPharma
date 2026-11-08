# PinguPharma — App do Cidadão

App React Native (Expo) para cidadãos consultarem estoque de medicamentos em UBS, reservarem retirada e receberem notificações push.

## Stack
- Expo SDK 51 (managed)
- Expo Router (file-based routing, tipado)
- expo-secure-store (JWT do cidadão)
- expo-notifications (push via Expo)
- expo-location (buscar UBS próximas)
- @tanstack/react-query (cache de rede)
- zod (validação)

## Setup

```bash
cd app
npm install
npm run start
```

Pressione `a` (Android), `i` (iOS) ou `w` (web).

## Backend / configuração do IP

1. Rode o backend: `cd back && npm run dev`
2. O backend imprime algo como:
   ```
   Network:  http://192.168.0.10:3333/api/v1   <- use este no app/.env
   App .env  -> EXPO_PUBLIC_API_BASE_URL=http://192.168.0.10:3333/api/v1
   ```
3. Copie `app/.env.example` para `app/.env` e cole o valor.
4. Reinicie o Expo (`npm run start -c` para limpar cache) para carregar o `.env`.

Em emulador Android, use `http://10.0.2.2:3333/api/v1`.
Em iOS simulator, `http://localhost:3333/api/v1` funciona.

Lembre também de adicionar o IP em `CORS_ORIGIN` no `.env` do backend.

## Fluxos cobertos

- `/portal/register` → cadastro
- `/portal/login` → login
- `/portal/me` → perfil
- `/portal/medications` → busca de medicamentos
- `/portal/ubs/nearby` → UBS próximas (lat/lon)
- `/portal/ubs/:id` → detalhe + estoque
- `/portal/reservations` → criar / listar / cancelar / recibo PDF
- `/portal/push/subscribe` → registra token Expo
- `/portal/watchlist` → inscrever-se para avisos de reposição

## Estrutura

```
app/
  app/                     # rotas (expo-router)
    _layout.tsx            # provider raiz + auth gate
    index.tsx              # redireciona por auth
    (auth)/
      _layout.tsx
      login.tsx
      register.tsx
    (tabs)/
      _layout.tsx
      home.tsx             # busca medicamentos
      ubs.tsx              # UBS próximas
      reservations.tsx     # minhas reservas
      profile.tsx          # perfil + logout
    reservations/[id].tsx  # detalhe + QR + cancelar
    ubs/[id].tsx           # detalhe + reservar
  src/
    lib/
      api.ts               # fetch wrapper + token
      auth.ts              # SecureStore
      push.ts              # registro de token Expo
      env.ts               # apiBaseUrl de Constants
    features/portal/
      types.ts
      api.ts               # funções por endpoint
    components/
```
