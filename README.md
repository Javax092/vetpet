# VetPet

Plataforma SaaS premium para operacao veterinaria com agendamento inteligente, WhatsApp Cloud API, IA, Prisma, PostgreSQL, Redis e BullMQ.

## Arquitetura

- `app/`: frontend e API routes em Next.js 16.
- `components/`: shell premium, dashboard operacional, agenda e configuracoes.
- `server/ai`: regras e orquestracao da IA com guardrails de agenda.
- `server/domain`: logica de dominio, como sugestao de horarios sem conflito.
- `server/integrations`: adaptadores para WhatsApp e servicos externos.
- `server/queues`: filas BullMQ e helpers de jobs.
- `server/security`: rate limit e validacao de webhook.
- `workers/`: processos dedicados para mensagens, lembretes e IA.
- `prisma/`: schema multiempresa com entidades veterinarias e logs.

## Modulos cobertos

- Auth com senha hash, sessao persistida e cookie HTTP-only.
- Dashboard operacional com metricas, agenda, conversas e filas.
- Clientes, pets, profissionais, servicos, agenda, WhatsApp, IA, relatorios e configuracoes.
- Webhook WhatsApp, envio de mensagens, automacoes e filas.
- Guardrails para IA nao inventar disponibilidade nem confirmar sem validacao.

## Subir localmente

1. Instale dependencias: `npm install`
2. Copie `.env.example` para `.env`
3. Gere o Prisma Client: `npx prisma generate`
4. Rode a aplicacao: `npm run dev`
5. Redis e BullMQ são opcionais em desenvolvimento. Sem `REDIS_URL`, o VetPet abre normalmente e mostra "Recursos automáticos indisponíveis" para mensagens e lembretes.
6. Para ativar Redis local:
   - Docker: `docker run --name vetpet-redis -p 6379:6379 -d redis:7`
   - Depois defina `REDIS_URL=redis://localhost:6379` no `.env`
7. Em paralelo, rode workers se necessario:
   - `npm run worker:messages`
   - `npm run worker:reminders`
   - `npm run worker:ai`

## Observacoes de producao

- Defina `SESSION_SECRET` forte em producao.
- Defina `WHATSAPP_ENCRYPTION_KEY` com pelo menos 32 caracteres antes de salvar credenciais do WhatsApp.
- Relatorios exibem apenas dados reais do banco; ambientes vazios mostram estado vazio.
- Redis e workers sao necessarios para disparos automaticos de lembretes.
- Adicionar uploads de foto dos pets, anexos clinicos, billing e observabilidade antes de escalar comercialmente.
