# DayCheck

App simples de rotina diária: tasks separadas em **Manhã, Tarde e Noite**, tasks recorrentes que entram sozinhas na lista, calendário com a % de conclusão de cada dia e um dashboard com análises. Visual inspirado no app Notas do iPhone, em bege e marrom.

Funciona no celular (instalável como PWA, offline) e no desktop. Os dados ficam salvos no próprio dispositivo (localStorage), sem login. O único servidor é opcional e serve para as notificações (veja abaixo).

## Rodar localmente

Requer Node 22+.

```bash
npm install
npm run dev            # http://localhost:5173
npm run dev -- --host  # para abrir no celular na mesma rede Wi-Fi
```

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checa tipos e gera a versão de produção em `dist/` (com PWA) |
| `npm run preview` | Serve o `dist/` (testar PWA/offline em http://localhost:4173) |
| `npm run check` | Tipos + lint + testes |
| `npm test` | Testes (Vitest) das regras em `src/lib` e do store |

Em desenvolvimento, `/ui` mostra todos os componentes do design system.

## Instalar no iPhone

Para instalar e funcionar offline, o iPhone exige o app publicado em **HTTPS**. Qualquer hospedagem estática gratuita serve:

- **Netlify:** `npm run build` e arraste a pasta `dist/` em <https://app.netlify.com/drop>. O arquivo `public/_redirects` já cuida das rotas.
- **Vercel:** importe o repositório. O `vercel.json` já cuida das rotas.

Depois, no Safari do iPhone: abrir o link → Compartilhar → **Adicionar à Tela de Início**.

Pelo `npm run dev -- --host` (http na rede local) dá para usar e testar a interface no celular, mas sem instalação offline.

## Atalhos (desktop)

`N` nova task (ou nova recorrente, na tela de recorrentes) · `←` `→` trocar de dia (ou de mês, no calendário) · `T` voltar para hoje · `Enter` salva o formulário · `Esc` fecha.

## Estrutura

```
src/
  components/
    ui/          # design system: Button, Checkbox, Chip, Sheet, Toast...
    tasks/       # TaskItem, PeriodSection, TaskFormSheet, DayHeader, campos do formulário
    recurring/   # RecurringFormSheet, RecurringRow, campo "Repetir"
    calendar/    # DayCell, HeatLegend
    dashboard/   # StatTile, DailyBarChart, MeterList
    settings/    # TypeFormSheet, ColorSwatches
    layout/      # AppShell, TabBar, Sidebar, Page
  pages/         # Today, Calendar, Dashboard, Settings, Recurring
  services/      # push.ts: permissão, inscrição e sincronização das notificações
  store/         # Zustand (persistido) + hooks/ações públicas
  lib/           # funções puras: datas, períodos, %, streaks, backup (com testes)
  hooks/         # useHotkeys, useSwipeToDelete, useToday, useKeyboardInset, useRecurringSync, useNotificationSync
  styles/        # tokens do design system (cores, tipografia) e base
  types/
api/             # funções da Vercel para as notificações (Web Push)
  push/          # schedule (salva os avisos), test (notificação de teste), tick (relógio)
  _lib/          # lógica, Redis (Upstash) e envio, com testes
public/push-sw.js  # recebe o push e abre o dia ao tocar (importado pelo service worker)
```

- **Dados:** os componentes só leem/escrevem por `src/store` (hooks + `dataActions`). Para trocar o localStorage por um backend, basta mudar essa camada.
- **Design tokens:** `src/styles/tokens.css`. Para criar um modo escuro, basta redefinir as mesmas variáveis CSS (`--color-*`).

## Regras de cálculo

- **% do dia** = concluídas ÷ total do dia. Dia sem tasks não tem % (não é 0%).
- **Média do período** = média das % diárias dos dias com tasks.
- **Sequência:** dias seguidos com 100%. Dias sem tasks não contam nem quebram; hoje, enquanto incompleto, não quebra.
- **Período sugerido pelo horário:** Manhã 05:00–11:59 · Tarde 12:00–17:59 · Noite 18:00–04:59.

## Tasks recorrentes

Para o que se repete todo dia ou em alguns dias da semana (com ou sem horário). Dá para criar pelo campo **Repetir** do formulário de task ou em **Ajustes → Tasks recorrentes**, onde ficam todas para editar, pausar ou excluir.

- Cada dia em que ela acontece ganha uma task normal na lista (com o ícone ↻), que conta na % do dia como qualquer outra.
- As tasks são criadas até **hoje**, inclusive nos dias em que o app não foi aberto, que contam como não feitas. Dias futuros só mostram uma prévia, salva quando você mexe nela.
- **Excluir na lista do dia** tira só daquele dia. Mudar a data de uma delas a transforma numa task avulsa.
- **Editar** vale de hoje em diante: os dias anteriores ficam como estão, e trocar os dias da semana nunca preenche o passado.
- **Pausar** tira as pendentes de hoje em diante. **Excluir** a recorrente faz o mesmo e mantém o histórico (dias anteriores e as já concluídas) como tasks avulsas.

## Notificações

Ajustes → Notificações → **Ativar** avisa na hora de cada task, mesmo com o app fechado, com um aviso extra opcional antes (5 min a 1 h). Tasks sem horário avisam uma vez, no turno: Manhã 07:00 · Tarde 12:00 · Noite 19:00 (sem o aviso antes). No iPhone exige o app instalado na Tela de Início (iOS 16.4+).

Como o iPhone não deixa um PWA agendar notificações sozinho, o app envia ao servidor os avisos das próximas 3 semanas (título, horário e link do dia) sempre que algo muda e quando é aberto. Um relógio externo chama o servidor a cada minuto, e ele envia por Web Push o que venceu. Tasks concluídas ou removidas do dia não notificam. Horários antes das 05:00 contam como a madrugada seguinte, como na lista.

Configuração do servidor (Vercel):

| Variável | O que é |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Banco Upstash Redis (criado em Storage → Upstash for Redis, que preenche as duas sozinho) |
| `VAPID_PRIVATE_KEY` | Chave privada do Web Push (a pública está em `src/lib/pushConfig.ts` e `api/_lib/config.ts`) |
| `CRON_SECRET` | Segredo do relógio |

O relógio é um job a cada minuto (ex.: cron-job.org) chamando `GET /api/push/tick` com o cabeçalho `Authorization: Bearer <CRON_SECRET>` ou `?key=<CRON_SECRET>`.

## Backup

Ajustes → Exportar dados gera um JSON (no iPhone abre o menu de compartilhar, com "Salvar em Arquivos"). Importar substitui todos os dados, com confirmação.
