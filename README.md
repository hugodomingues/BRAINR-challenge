# Engineering Evolution Challenge — Frontend

> Este enunciado também está disponível numa versão formatada: abre [`ENUNCIADO.html`](ENUNCIADO.html) no browser.

## A solução

Os ecrãs passaram a ser **dados**: o backend serve a definição de cada form (campos, tipos, valores por omissão, para onde submeter), e um único componente, `SchemaForm`, desenha qualquer form a partir dela. As decisões, as alternativas e o que ficou por fazer estão em [`DECISIONS.md`](DECISIONS.md). O plano que guiou o trabalho está em [`plan_work.md`](plan_work.md).

| Requisito | Como foi resolvido |
| --------- | ------------------ |
| 1. Centenas de interfaces semelhantes | Um ecrã é uma definição JSON (`FormDefinition`) desenhada por `SchemaForm`. Não há componentes por ecrã: a pasta `src/features/` desapareceu. |
| 2. Campos diferentes por cliente | O cliente vai no header `X-Tenant`. O backend junta a definição base com as alterações desse cliente e devolve uma definição final: o frontend não sabe que existem clientes. |
| 3. Alterações sem novo deploy do frontend | As definições e a lista de forms (`GET /api/forms`, `GET /api/forms/:id`) vêm do backend, e as abas são construídas a partir dela. A aba "Quality Inspection (radio)" foi acrescentada só com dados do backend. |
| 4. Novos tipos de componentes | Registo de tipos de campo (`src/forms/registry.ts`): um tipo novo é um ficheiro em `src/forms/fields/` mais uma linha no registo. Um tipo que esta versão não conhece mostra um aviso nesse campo, em vez de partir o ecrã. |
| 5. Erros de validação e conflitos | Os dois formatos de erro do backend são convertidos num único tipo (`SubmitError`). Erros de campo aparecem junto ao campo; conflitos e erros gerais, num banner. |

### Como experimentar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 230 testes
```

- **Erros de validação:** em Production Order, põe a quantidade a 9999, ou uma data no passado, e guarda.
- **Conflitos:** guarda o mesmo Production Order duas vezes.
- **Campos por cliente:** abre http://localhost:5173/?tenant=acme. O Production Order deste cliente tem um campo obrigatório "Batch number" e a quantidade começa em 500.
- **Tipo de campo novo:** a aba "Quality Inspection (radio)" é a mesma inspeção, com Result como radio buttons.

### Onde está cada coisa

```
src/
  app/                  App, navegação (abas a partir de GET /api/forms) e FormScreen
  api/                  cliente HTTP, header X-Tenant, useResource, conversão dos erros do backend
  forms/                SchemaForm, registo de tipos, valores, validação, verificação das definições
    fields/             um ficheiro por tipo de campo (componente + lógica)
  shared/               funções pequenas e puras (datas)
  mock-server/          backend simulado: rotas, definições dos forms e alterações por cliente
docs/api.md             contrato da API, incluindo o formato das definições
DECISIONS.md            decisões, alternativas e o que ficou por fazer
plan_work.md            plano do trabalho
```

---

O enunciado original segue abaixo, sem alterações.

Obrigado por participares nesta etapa. Este exercício não é um teste de "fazer funcionar": a aplicação já funciona. Interessa-nos perceber **como pensas a evolução de uma base de código** e **como defendes as decisões que tomas**.

## Contexto

Este repositório contém uma pequena aplicação React + TypeScript usada no chão de fábrica, com dois ecrãs de negócio:

| Ecrã                   | Campos                             |
| ---------------------- | ---------------------------------- |
| **Production Order**   | Product, Quantity, Production date |
| **Quality Inspection** | Product, Result, Inspection date   |

A implementação é **intencionalmente simples**: cada ecrã foi escrito de forma isolada, como é comum nas primeiras versões de um produto.

O backend é simulado dentro do browser, na pasta [`src/mock-server`](src/mock-server). O contrato da API está descrito em [`docs/api.md`](docs/api.md) e é validado pelos testes em [`src/mock-server/routes.test.ts`](src/mock-server/routes.test.ts).

## O desafio

O produto vai evoluir da seguinte forma:

1. O produto passará a ter **centenas de interfaces semelhantes**.
2. **Diferentes clientes** poderão necessitar de **diferentes campos**.
3. Algumas alterações deverão ser possíveis **sem um novo deployment do frontend**.
4. Deverá ser possível **acrescentar novos tipos de componentes**.
5. O backend poderá devolver **erros de validação ou conflitos** durante a submissão.

Evolui esta base de código para responder a estes requisitos.

**Decides tu até onde faz sentido abstrair.** Não existe uma única solução certa, e uma solução maior não é necessariamente melhor. Os dois ecrãs existentes devem continuar a funcionar no fim.

Não esperamos que resolvas tudo. **Preferimos uma solução parcial, coerente e bem justificada** a uma solução extensa que não consegues explicar. Na sessão depois da entrega vamos pedir-te que expliques as tuas decisões e o que ficou por fazer.

## Regras

- **Prazo:** fazes o exercício quando te der jeito, até à data de entrega que combinarmos contigo. Não há limite de horas de trabalho e mais trabalho não é necessariamente melhor.
- **IA:** podes usar qualquer ferramenta de IA, ou nenhuma. Usar IA não penaliza nem beneficia. O que conta é a qualidade do resultado e o domínio que mostras sobre aquilo que entregas.
- **Liberdade total sobre o código:** podes alterar, apagar ou reorganizar qualquer ficheiro.
- **Backend:** a pasta `src/mock-server` representa o backend. Se a tua solução precisar de algo do backend que ainda não existe, podes simulá-lo aí. Nesse caso, documenta o contrato em `docs/api.md`. O código do frontend deve falar com o backend apenas por HTTP (`fetch`), nunca importando diretamente do `mock-server`.
- **Dependências:** podes acrescentar bibliotecas. Prepara-te para explicar porquê.
- **Aspeto visual:** não é avaliado. Mantém-no simples. Se acrescentares UI, usa as variáveis CSS de [`src/styles.css`](src/styles.css), que seguem o design system da BRAINR.

## O que entregas

**O código**, num repositório git. Faz commits à medida que avanças: ajuda-nos a perceber o teu processo (não avaliamos a quantidade de commits).

## Como correr

Requisitos: Node.js 20 ou superior.

```bash
npm install
npm run dev        # aplicação em http://localhost:5173
npm test           # testes (Vitest + Testing Library)
npm run build      # verificação de tipos + build de produção
```

## Estrutura inicial

```
src/
  app/                  App e navegação
  features/
    production-order/   ecrã Production Order
    quality-inspection/ ecrã Quality Inspection
  mock-server/          backend simulado (rotas, dados em memória)
  test/                 configuração dos testes
  styles.css            estilos e variáveis CSS
public/                 logótipo
docs/api.md             contrato da API
README.md               este enunciado, em texto
ENUNCIADO.html          este enunciado, formatado (abre no browser)
```

Bom trabalho!
