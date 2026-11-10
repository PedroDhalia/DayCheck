# DayCheck

App simples de rotina diária: tasks separadas em **Manhã, Tarde e Noite**, calendário com a % de conclusão de cada dia e um dashboard com análises. Visual inspirado no app Notas do iPhone, em bege e marrom.

Funciona no celular (instalável como PWA, offline) e no desktop. Os dados ficam salvos no próprio dispositivo (localStorage), sem login nem servidor.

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

`N` nova task · `←` `→` trocar de dia (ou de mês, no calendário) · `T` voltar para hoje · `Enter` salva o formulário · `Esc` fecha.

## Estrutura

```
src/
  components/
    ui/          # design system: Button, Checkbox, Chip, Sheet, Toast...
    tasks/       # TaskItem, PeriodSection, TaskFormSheet, DayHeader
    calendar/    # DayCell, HeatLegend
    dashboard/   # StatTile, DailyBarChart, MeterList
    settings/    # TypeFormSheet, ColorSwatches
    layout/      # AppShell, TabBar, Sidebar, Page
  pages/         # Today, Calendar, Dashboard, Settings
  store/         # Zustand (persistido) + hooks/ações públicas
  lib/           # funções puras: datas, períodos, %, streaks, backup (com testes)
  hooks/         # useHotkeys, useSwipeToDelete, useToday, useKeyboardInset
  styles/        # tokens do design system (cores, tipografia) e base
  types/
```

- **Dados:** os componentes só leem/escrevem por `src/store` (hooks + `dataActions`). Para trocar o localStorage por um backend, basta mudar essa camada.
- **Design tokens:** `src/styles/tokens.css`. Para criar um modo escuro, basta redefinir as mesmas variáveis CSS (`--color-*`).

## Regras de cálculo

- **% do dia** = concluídas ÷ total do dia. Dia sem tasks não tem % (não é 0%).
- **Média do período** = média das % diárias dos dias com tasks.
- **Sequência:** dias seguidos com 100%. Dias sem tasks não contam nem quebram; hoje, enquanto incompleto, não quebra.
- **Período sugerido pelo horário:** Manhã 05:00–11:59 · Tarde 12:00–17:59 · Noite 18:00–04:59.

## Backup

Ajustes → Exportar dados gera um JSON (no iPhone abre o menu de compartilhar, com "Salvar em Arquivos"). Importar substitui todos os dados, com confirmação.
