# K-TEAM

Kanban pessoal para organizar estudo, vendas e trabalho. Cada projeto tem um quadro, e cada tarefa vira um card que anda de coluna em coluna até ser publicada.

**Site:** [k-team-lake.vercel.app](https://k-team-lake.vercel.app)

![Quadro Loja de cursos no K-TEAM, com as tarefas separadas em colunas](public/landing/quadro-1280.webp)

A página inicial é pública e apresenta o projeto. O app em si tem uma única conta, a do dono, e não aceita cadastro.

## O que já funciona

- **Quadros** separados por contexto: estudo, venda ou empresa.
- **Colunas** que podem ser criadas, renomeadas, reordenadas e excluídas.
- **Cards** com título, descrição, prioridade, prazo e conclusão. O texto é salvo sozinho.
- **Mover cards** arrastando com o mouse, pelo teclado ou pelo menu "Mover para".
- **Checklists** com progresso, vários itens de uma vez e cópia entre cards.
- **Imagens** PNG, JPG ou WEBP de até 10 MB, guardadas em um bucket privado e abertas por link temporário.
- **Comentários** com data e hora.
- **Arquivo** para restaurar quadros e cards. Só o que está arquivado pode ser apagado de vez.
- **Celular:** as colunas viram uma galeria que desliza, e o card abre em um painel.

**Próximo passo:** revisão final de celular, acessibilidade, testes e publicação.

## Tecnologias

| Item | Versão | Para quê |
|---|---|---|
| Next.js (App Router) | 16.5 | Telas e servidor no mesmo projeto |
| React | 19.3 | Interface |
| JavaScript e CSS Modules | | Código e estilos, com tokens em variáveis CSS |
| Supabase | gerenciado | Postgres, login e imagens |
| Zod | 4.6 | Validação das entradas |
| dnd-kit | 6.3 | Arrastar com mouse e teclado |
| Radix UI | 1.9 | Base acessível de menus, janelas e abas |
| Motion | 15.0 | Animações do app |
| Vitest e React Testing Library | 5.1 / 16.3 | Testes |

## Arquitetura

```mermaid
flowchart TD
    N[Navegador] --> L["Página inicial (/)<br>estática, sem banco"]
    N --> P["proxy.js<br>confere e renova a sessão"]
    P --> R["Server Components<br>leitura"]
    P --> A["Server Actions<br>gravação"]
    R --> S["Supabase<br>Auth e Postgres com RLS"]
    A --> S
```

- **Leitura** nos Server Components, com as consultas em `src/data/`. As partes do card aberto são carregadas por uma rota interna, que também exige sessão.
- **Gravação** por Server Actions, em `src/actions/`. As que mexem em dados conferem a sessão e validam a entrada com Zod.
- **Operações com várias etapas**, como mover um card, são funções SQL. Elas rodam em uma transação, então a ordem dos cards não fica pela metade.
- **Resposta imediata:** ao mover um card, a tela muda na hora. Se o servidor recusar, o card volta e mostra o erro.

### Modelo de dados

```mermaid
erDiagram
    boards ||--o{ board_columns : tem
    board_columns ||--o{ cards : tem
    cards ||--o{ comments : tem
    cards ||--o{ checklists : tem
    checklists ||--o{ checklist_items : tem
    cards ||--o{ attachments : tem
```

O status de um card é a coluna em que ele está; não existe um campo separado para isso.

### Segurança

- **RLS em todas as tabelas:** o próprio banco só entrega e altera registros do dono da sessão.
- **Chaves estrangeiras compostas** com o `user_id` impedem ligar um registro a outro de outra pessoa.
- **Sem chave secreta no app.** Ele usa só a chave pública do Supabase, e quem protege os dados é o RLS.
- **Sessão conferida duas vezes:** no `proxy.js` e de novo em cada página e action que lê ou grava dados.
- **Fora dos buscadores:** só a página inicial pode ser indexada.

### Pastas

```text
src/
  app/
    (site)/        página inicial, pública
    (auth)/login/  entrada
    (app)/         quadros e arquivo, com sessão
  actions/         gravação (Server Actions)
  data/            consultas de leitura
  components/      cada componente com seu CSS Module
  hooks/           lógica de tela reutilizável
  lib/             funções sem interface e clientes do Supabase
  validators/      schemas do Zod
  styles/          tokens e estilos globais
  proxy.js         sessão e proteção de rotas
supabase/
  migrations/      estrutura do banco, em SQL
  tests/           testes do banco (pgTAP)
```

## Como rodar

Você precisa do **Node.js 24** ou mais novo e de um projeto seu no [Supabase](https://supabase.com).

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/Snolera/project-k-team.git
   cd project-k-team
   npm install
   ```

2. Copie `.env.example` para `.env.local` e preencha com os dados do seu projeto:

   | Variável | O que é |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública. Nunca use a chave secreta aqui |

3. Ligue a pasta ao seu projeto, confira o que será criado e aplique as migrations:

   ```bash
   npx supabase login
   npx supabase link
   npm run db:push:dry
   npx supabase db push --remote
   ```

4. No painel do Supabase, em **Authentication**, desligue o cadastro de novos usuários e crie a sua conta.

5. Inicie o app e abra [localhost:3000](http://localhost:3000):

   ```bash
   npm run dev
   ```

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Inicia em modo de desenvolvimento |
| `npm run build` | Gera a versão de produção |
| `npm start` | Roda a versão gerada pelo build |
| `npm test` | Roda os testes do app |
| `npm run lint` | Confere o padrão do código |
| `npm run db:push:dry` | Mostra as migrations pendentes, sem aplicar |

## Testes

- **App:** validações, Server Actions, proteção de rotas e telas, com o Supabase simulado. `npm test` não usa banco de verdade.
- **Banco:** os testes em pgTAP cobrem o RLS, as regras de negócio, a ordem dos cards e o acesso aos arquivos. Rodam com `npx supabase test db --remote`, que exige Docker. Use um projeto de desenvolvimento, nunca o de produção.

## Acessibilidade

A meta é a WCAG 2.2, nível AA:

- Tudo pode ser feito pelo teclado, inclusive mover cards.
- Prioridade e atraso aparecem com ícone e texto, não só com cor.
- As animações respeitam a opção de reduzir movimento do aparelho.
- As telas funcionam a partir de 360px de largura.

## Autor

Projeto pessoal de **Yuri Santana** ([@Snolera](https://github.com/Snolera)).

Requisitos, regras de negócio e decisões do projeto estão na [documentação técnica](Documentacao-Tecnica-v2.md).
