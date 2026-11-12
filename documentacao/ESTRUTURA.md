# Organização do código

O projeto usa JavaScript. A reorganização mantém os endereços da API, navegação,
permissões, banco, cálculos e classes visuais existentes. Não exige migração de dados.

## Interface

O ponto de entrada é `interface/fonte/inicio.jsx`.

| Pasta em `interface/fonte/` | Responsabilidade |
| --- | --- |
| `aplicacao/` | Composição das páginas, navegação e ciclo da sessão. |
| `estrutura/` | Cabeçalho, menu lateral e rodapé. |
| `componentes/` | Elementos compartilhados: modal, campos, formulário, indicadores e marca. |
| `servicos/` | Cliente HTTP, tratamento de respostas e eventos de sessão. |
| `dominio/` | Permissões e rótulos de status usados pela interface. |
| `utilitarios/` | Formatação monetária, datas e exportação CSV. |
| `paginas/` | Telas agrupadas por assunto; cada módulo possui seus formulários e modais. |

### Onde alterar cada fluxo

- **Página inicial operacional:** `paginas/pedidos/PaginaInicial.jsx`.
  A abertura e edição estão em `pedidos/formularios/`; os detalhes e a confirmação
  de etapa estão em `pedidos/modais/`.
- **Caixa:** `paginas/caixa/PaginaCaixa.jsx` coordena abas e filtros.
  `caixa/componentes/` contém tabelas e resumos; `caixa/formularios/` contém
  abertura, fechamento e lançamentos; `caixa/modais/` contém consultas e confirmações.
  Configurações de pagamento e conversões ficam junto do módulo.
- **Resumo da empresa:** `paginas/empresa/PaginaResumo.jsx`.
  Tarifas e dados da empresa possuem páginas próprias.
- **Empresas, entregadores e bairros:** `paginas/cadastros/PaginaCadastros.jsx`.
  O formulário, as tarifas por empresa e a confirmação de exclusão ficam separados.
- **Usuários:** `paginas/usuarios/PaginaUsuarios.jsx`, com formulários de criação e edição.
- **Financeiro e relatórios:** `paginas/financeiro/` e `paginas/relatorios/`.
- **Login:** `paginas/acesso/PaginaAcesso.jsx`.
- **Login persistente, logout e Socket.IO:** `aplicacao/useSessao.js`.
- **Chamadas HTTP:** `servicos/cliente-api.js`. Evite duplicar autenticação e
  tratamento de erros nas páginas.

Os componentes extraídos recebem os dados e callbacks por propriedades. Estados
compartilhados entre uma página e seus modais permanecem na página para preservar
o ciclo de abertura, envio, erro e atualização.

## Servidor

`servidor/servidor.js` monta Express, Redis, Socket.IO e registra os módulos na
mesma ordem da implementação anterior.

| Pasta em `servidor/` | Responsabilidade |
| --- | --- |
| `seguranca/` | Autenticação, permissões e tradução de erros HTTP. |
| `rotas/` | Endpoints de empresas, entregadores, bairros, pedidos, repasses e rastreamento. |
| `banco/` | Instância única do Prisma e transações com repetição em conflito. |
| `validacoes/` | Contrato de entrada de novos pedidos. |
| `pedidos/` | Criação, despacho e atualização de status em transações. |
| `caixa/` | Registro, conferência, movimentos e fechamento do caixa. |
| `empresas/` | Portal da empresa e controle de acesso global/individual. |
| `cadastros/` | Consultas do painel e cadastros integrados. |
| `usuarios/` | Gestão de usuários e invalidação de sessões. |
| `relatorios/` | Consultas e consolidações dos relatórios. |
| `comunicacao/` | Eventos Socket.IO e publicação de notificações. |
| `dominio/` | Regras puras, estados permitidos, cálculos e erros de negócio. |
| `infraestrutura/` | Entrega da interface e montagem da entrada HTTP na hospedagem. |

`servidor/servicos.js` permanece como fachada de exportação para compatibilidade
com integrações. As implementações estão nos módulos especializados acima.
O schema e as migrações continuam em `prisma/`.

## Convenções de manutenção

1. Crie a tela dentro do assunto correspondente em `paginas/`.
2. Use `componentes/` para elementos reutilizáveis. Mantenha elementos específicos
   dentro do módulo que os utiliza.
3. Valide permissões e valores no servidor, mesmo quando houver validação visual.
4. Preserve valores monetários exatos e transações nas regras financeiras.
5. Use nomes em português; nomes exigidos pelas bibliotecas e contratos existentes
   são preservados para compatibilidade.
6. Formate com `npm run formatar` antes de revisar as alterações.

## Verificações

```powershell
npm run verificar:formatacao
npm run build
npm test
npm run build:web
```

Integração e testes de tela precisam de uma instalação com dados de teste:

```powershell
npm run test:integracao
npm run test:e2e
```

`API_URL` e `WEB_URL` permitem apontar esses testes a uma instalação isolada.
`ADMIN_EMAIL` e `ADMIN_SENHA` devem pertencer à mesma instalação. Não execute
testes que cadastram pedidos e usuários contra o banco de produção.
