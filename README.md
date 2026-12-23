# Casa Maré | Hotel Boutique & Reservas

Aplicação full-stack de hotel boutique com vitrine de reservas voltada ao hóspede e painel operacional de recepção, desenvolvida em Next.js, TypeScript, Tailwind CSS e Prisma com SQLite.

## Fluxos principais

- **Acesso e seleção de perfil (`/entrar`)**: tela de entrada para alternar entre a Visão Hóspede e a Visão Gestor com credenciais de demonstração pré-preenchidas.
- **Vitrine do Hóspede (`/`)**: busca de disponibilidade por período e hóspedes, 6 suítes com fotografia real, filtro por categoria, calendário visual com datas ocupadas reais e checkout completo com protocolo `RES-YYYY-NNNN` e integração para WhatsApp.
- **Consulta de Reserva (`/consulta`)**: busca pública por código da reserva com status atualizado e voucher pronto para impressão.
- **Painel da Recepção (`/recepcao`)**: acesso restrito ao modo gestor, KPIs de ocupação e receita prevista, mapa interativo de governança em 1 clique, linha do tempo visual de 7 dias e ações de check-in, check-out e cancelamento.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Prisma ORM + SQLite (`prisma/schema.prisma`)
- Lucide React

## Como rodar localmente

```bash
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

A aplicação fica disponível em `http://localhost:3008` (ou via `iniciar-hotel-reservas.bat` no Windows).

## Validação

```bash
npm run typecheck
npm run lint
npm run build
```
