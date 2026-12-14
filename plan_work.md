# Plano de tarefas para o projeto

> Plano escrito antes da implementação. Os nomes foram alinhados com o código (`FieldDefinition`, `FormDefinition`). Onde a implementação se afastou do plano, a razão está em [`DECISIONS.md`](DECISIONS.md): o tipo `checkbox` e esconder campos por cliente ficaram por fazer, e o tipo novo do passo 4 foi `radio`.

## 1. Tratamento de erros da API

Ter uma camada que faz parse das respostas de erro da API (validação ou conflitos), para que um **componente único** trate da apresentação destes erros.

Os dois endpoints devolvem erros em formatos diferentes (inconsistência conhecida do backend, que não vai ser corrigida):

| Endpoint | Validação | Conflito |
| -------- | --------- | -------- |
| `POST /api/production-orders` | `422` com `{ errors: [{ field, code, message }] }` | `409` com o mesmo formato e `field: null` |
| `POST /api/quality-inspections` | `400` com `{ message, fieldErrors: { campo: mensagem } }` | `409` com `{ message }` |

- Converter os dois formatos num **tipo único**, separando:
  - erros de campo (apresentados junto a cada campo);
  - erros gerais, sem campo associado;
  - conflitos (apresentados num banner).
- Um parser por formato (`errors-array`, `field-errors-map`). Os componentes nunca leem o corpo do erro em bruto.

## 2. Form genérico

Um form genérico, tendo em conta que vai ser usado em diversas interfaces.

- Definir um componente geral de formulário.
- Definir um `FieldDefinition` (a descrição de um campo, em dados; no código, `FormField` é o componente que desenha o label, o input e o erro):

  | Propriedade | Descrição |
  | ----------- | --------- |
  | `type`      | Tipo do campo (determina também o tipo do valor enviado: por ex. `quantity` vai como número, não como texto) |
  | `label`     | Texto apresentado ao utilizador |
  | `name`      | Nome do campo no pedido enviado ao backend |
  | `required`  | Se o campo é obrigatório |
  | `options`   | Opções de um `select` ou `checkbox`: lista estática, ou carregada de um endpoint, por ex. `{ source: "/api/products", value: "code", label: "name" }` (hoje os produtos estão hardcoded, apesar de existir `GET /api/products`) |
  | `default`   | Valor inicial, incluindo valores dinâmicos como a data de hoje (por ex. o token `"$today"`) |
  | `min` / `max` | Regras simples de validação no frontend (por ex. `quantity` ≤ 5000), para feedback mais rápido. O backend continua a ser a autoridade final |

## 3. Definição do form no backend

A definição do form deve ser guardada no backend, para que uma alteração não obrigue a um novo deploy do frontend.

Estrutura da definição vinda do backend (`FormDefinition`):

| Propriedade | Descrição |
| ----------- | --------- |
| `id`        | Identificador do form |
| `title`     | Título apresentado no ecrã |
| `fields`    | Lista de `FieldDefinition` (ver ponto 2) |
| `submit`    | Como submeter o form: `{ method: "POST", url: "/api/production-orders", errorFormat: "errors-array" }`. O `errorFormat` indica qual parser do ponto 1 usar (substitui o `errorMessage`, porque os erros vêm da resposta da submissão e não da definição do form) |

### Campos diferentes por cliente

- O backend escolhe a definição a devolver conforme o cliente (header ou query param, por ex. `X-Tenant`).
- Cada cliente tem um form base mais as suas alterações (acrescentar, esconder ou alterar campos).

### Navegação

- `GET /api/forms` devolve a lista de forms disponíveis, e o menu é construído a partir dela (em vez das tabs hardcoded em `App.tsx`).
- `GET /api/forms/:id` devolve a definição de um form.

### Robustez

- Estados de carregamento e de erro, para quando o pedido da definição falha ou demora.
- Validar a definição em runtime antes de a renderizar, porque vem da rede (manualmente ou com zod).

### Contrato da API

- Documentar os novos endpoints em `docs/api.md` e cobri-los nos testes de `src/mock-server/routes.test.ts`.

## 4. Novos tipos de componentes

- Um **registo de tipos de campo**: um novo tipo = um componente novo + uma entrada no registo, sem alterar o renderizador do form.
- Todos os componentes de campo recebem as mesmas props: `{ field, value, onChange, error }`.
- Um tipo desconhecido mostra um fallback visível, em vez de partir o ecrã.
- Acrescentar um tipo novo (por ex. radio group para Approved/Rejected), para provar que a extensão funciona.
- Fora do âmbito: um editor visual de forms.

## 5. Garantias e entrega

- Os dois ecrãs existentes (Production Order e Quality Inspection) continuam a funcionar, com testes que o provam.
- Manter um ficheiro `DECISIONS.md` com as decisões tomadas, alternativas consideradas e o que ficou por fazer, para preparar a sessão de revisão.
