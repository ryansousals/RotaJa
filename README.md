# RotaJá

Central de entregas para operação, lojas parceiras e entregadores.
React + Vite na interface; Express, Prisma (PostgreSQL), Redis e Socket.IO no servidor.

- Regras de negócio (fluxo, taxas, caixa, relatórios): [REGRAS.md](REGRAS.md)
- Publicação no Render + Neon: [PUBLICACAO.md](PUBLICACAO.md)
- Limpar o banco local e deixar 3 acessos: [LIMPEZA.md](LIMPEZA.md)

## Rodar localmente

Com o Docker Desktop aberto, dê dois cliques em **iniciar.bat** (ou `npm run local`) e abra
http://localhost:3002. Entre com `ADMIN_EMAIL` e `ADMIN_SENHA` do arquivo `.env`.

Na primeira execução o `.env` é criado a partir do `.env.example` com senhas aleatórias.
Os dados ficam nos volumes do Docker (`docker compose stop` para parar).

> Confira o `DATABASE_URL` do `.env` antes de rodar testes de integração: eles gravam dados.
> Nunca aponte para o banco de produção.

## Desenvolvimento

Requer Node.js 22+.

```powershell
npm ci
npm --prefix interface ci
npm run db:gerar
docker compose up -d --wait db cache   # banco e Redis locais
npm run dev                            # API em http://localhost:3001
npm run dev:web                        # interface em http://localhost:3002
```

| Comando | O que faz |
| --- | --- |
| `npm test` | testes unitários das regras |
| `npm run build` | confere a sintaxe do servidor |
| `npm run build:web` | compila a interface |
| `npm run test:integracao` | verificações contra o banco do `.env` (cria dados de teste) |
| `npm run test:e2e` | testes de ponta a ponta no navegador (cria dados de teste) |
| `npm run formatar` | formata o código com Prettier |

## Estrutura

```
servidor/
  servidor.js      ponto de entrada: segurança, sessão e registro das rotas
  base/            banco, regras comuns, permissões, erros e hospedagem
  autenticacao/    login, sessão e /autenticacao/eu
  pedidos/         chamadas, despacho, status, rastreamento e tempo real
  empresas/        cadastro, tarifas, controle de acesso e portal da loja
  entregadores/    cadastro e exclusão de entregadores
  bairros/         catálogo de bairros e taxas
  usuarios/        usuários do sistema
  financeiro/      painel financeiro, fechamentos e repasses
  caixa/           caixa diário, conferência e registro de caixa
  relatorios/      relatórios por período
interface/fonte/
  aplicacao/       estrutura da aplicação e sessão
  componentes/     peças reutilizáveis (modal, campo, métricas…)
  estrutura/       menu lateral e barra do celular
  paginas/         uma pasta por tela
  estilos.css      todo o visual
prisma/            schema, migrações e carga inicial
testes/            testes unitários e de integração
```
