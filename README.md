# FeriaFlow · Front-end

React 19 + TypeScript + Vite · Tailwind CSS 4 · Axios · React Router.
Interface simples, em português, com tema **claro (branco) e escuro (preto)** e uma única cor de marca.

## Como rodar

```bash
npm install
cp .env.example .env.local     # ou rode ../feriaflow/scripts/configurar-ambiente.ps1 (gera o .env.local)
npm run dev                    # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run typecheck` | checagem de tipos (inclui os testes) |
| `npm test` | 134 testes (Vitest + Testing Library) |
| `npm run build` | tipos + build de produção em `dist/` |

Variável: `VITE_API_URL` (padrão `http://localhost:8080`). O back-end precisa liberar a origem do front em
`CORS_ALLOWED_ORIGINS` (o script `configurar-ambiente` faz isso e testa o preflight).

## Quem vê o quê

| Área | Telas | Quem acessa |
|---|---|---|
| Conta | Login, Cadastro, Perfil (nome, foto opcional, senha) | todos |
| Colaborador | Início, Meus pedidos, Solicitar férias | quem tem setor |
| Gestão | Calendário da equipe (timeline), Fila de aprovações, Configuração do setor | gestor titular, substituto com delegação vigente, RH |
| Administração | Setores, Colaboradores, Feriados, Relatórios, Auditoria | RH / Diretoria |

O menu é montado a partir do que o servidor diz que a pessoa gere (`/api/setores/geridos`), e as rotas são
protegidas por guardas. **A segurança de verdade está no back-end**: esconder um botão nunca substitui a checagem lá.

## Decisões de design

- **Duas paletas**: neutra (zinc: branco no tema claro, preto no escuro) e um acento azul-petróleo. Tudo é feito com
  variáveis CSS (`src/index.css`), então trocar a cor da marca é editar uma linha.
  Exceção deliberada: os selos de status (Pendente / Aprovada / Rejeitada) usam cor semântica, como pedido.
- Fonte única (Figtree, empacotada via npm, sem CDN).
- Acessível: foco visível, `aria-*` nos controles, modais com foco preso e Esc, `prefers-reduced-motion`.

## Segurança do token

- Padrão: `sessionStorage` (some ao fechar a aba). "Manter conectado" usa `localStorage`.
- Só o token e a validade são guardados; o usuário é sempre reconsultado em `/api/auth/me`.
- Sessão expirada ou `401` encerra o login automaticamente.
- Limite conhecido: qualquer token em storage do navegador fica exposto a XSS. Se o requisito de segurança for
  maior, o caminho é cookie `HttpOnly` + refresh token no back-end.

## Estrutura

```
src/
  lib/         api (Axios), datas, senha forte, erros, imagem, download
  services/    um módulo por recurso da API
  context/     Auth (sessão/token), Tema, Toast
  components/  NavBar, SeletorDeIntervalo (date range), Timeline (Gantt), CampoSenha, ui/*
  pages/       uma por tela
  routes/      guardas (autenticado, gestão, admin)
  test/        testes
```