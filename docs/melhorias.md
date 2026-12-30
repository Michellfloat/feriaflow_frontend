# Registro de Melhorias — Front-End

## P1 — Integridade, Auditoria e Performance do Quórum/Rodízio (28/12/2026)

- **`src/services/ferias.ts`:** envia `justificativaQuorum` opcional junto de `forcarQuorum=true` em `PATCH /api/ferias/{id}/aprovar`.
- **`src/pages/GestorAprovacoesPage.tsx`:** exige justificativa mínima de 10 caracteres (máx. 500) no modal de exceção de quórum e exibe erros retornados pela API dentro do próprio modal.
- **`src/pages/EscalaRodizioPage.tsx`:** alerta no modal de configuração quando o quórum mínimo digitado supera o total de colaboradores ativos da classe no setor.
- **Testes:** `src/test/QuorumRodizio.test.tsx` atualizado para validar o bloqueio do botão com justificativa curta e o envio completo ao backend.

## P2 — Concorrência de Solicitações PENDENTE (29/12/2026)

- **`src/types/index.ts`:** adicionado `alertaConcorrencia?: string | null` em `Ferias` e `Disponibilidade`.
- **`src/pages/SolicitarFeriasPage.tsx`:** exibe aviso de concorrência pendente na mesma classe quando não há violação rígida de quórum.
- **`src/pages/GestorAprovacoesPage.tsx`:** exibe aviso de concorrência pendente no card sem bloquear a aprovação direta (exceção continua restrita ao `alertaQuorum`).
- **Testes:** `src/test/QuorumRodizio.test.tsx` ampliado com teste de concorrência pendente e `vi.restoreAllMocks()` em `afterEach`.

## P3 — Quórum Visível no Calendário do Setor (29/12/2026)

- **`src/types/index.ts` e `src/services/ferias.ts`:** contratos de quórum no calendário e método `feriasService.calendarioQuorum`.
- **`src/components/QuorumCalendarioPainel.tsx`:** resumo por classe, filtro por cargo, indicador diário (crítico/risco/coberto) e detalhe com nomes dos ausentes.
- **`src/pages/GestorCalendarioPage.tsx`:** painel integrado ao setor e mês selecionados.
- **Testes:** novo `src/test/QuorumCalendario.test.tsx`.

## P4 — Painel de Risco de Férias / Período Concessivo (29/12/2026)

- **`src/types/index.ts` e `src/services/riscoFerias.ts`:** contratos e chamada para `GET /api/ferias/risco-vencimento`.
- **`src/pages/RiscoFeriasPage.tsx`:** KPIs de severidade, filtros (setor, janela, nível, busca, apenas sem cobertura pendente) e exportação CSV UTF-8 BOM com `;` e proteção contra injeção de fórmula.
- **`src/App.tsx` e `src/components/NavBar.tsx`:** rota protegida `/gestor/risco-ferias` e link no menu de gestão.
- **Testes:** novo `src/test/RiscoFeriasPage.test.tsx`.

## P5 — Exibição de Cancelamento pela Gestão para o Titular (30/12/2026)

- **`src/types/index.ts`:** campos opcionais `motivoCancelamento`, `canceladoPorNome` e `canceladoEm` em `Ferias`.
- **`src/pages/MeusPedidosPage.tsx`:** exibe motivo e responsável ao titular apenas quando a solicitação foi cancelada pela gestão.