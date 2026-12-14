# Contrato da API

O backend é simulado em `src/mock-server` e responde a pedidos `fetch` para caminhos que começam por `/api/`, com uma latência de ~400 ms. Os dados ficam em memória e perdem-se quando a página é recarregada.

Todas as datas usam o formato `YYYY-MM-DD`. "Hoje" é a data local do browser.

**Cliente (tenant):** os pedidos podem indicar o cliente no header `X-Tenant` (por ex. `X-Tenant: acme`). Hoje só `GET /api/forms/:id` o usa. Sem header, ou com um cliente desconhecido, o backend responde com os dados base.

> **Nota:** os dois endpoints de negócio foram desenvolvidos por equipas diferentes em alturas diferentes, por isso **os formatos de erro não são iguais**. É uma inconsistência conhecida do backend e não está prevista a sua correção.

---

## `GET /api/products`

Lista de produtos.

**200**
```json
[
  { "code": "PRD-A", "name": "Product A" },
  { "code": "PRD-B", "name": "Product B" },
  { "code": "PRD-C", "name": "Product C" }
]
```

---

## `GET /api/forms`

Lista dos forms disponíveis, para construir a navegação.

**200**
```json
[
  { "id": "production-order", "title": "Production Order" },
  { "id": "quality-inspection", "title": "Quality Inspection" },
  { "id": "quality-inspection-radio", "title": "Quality Inspection (radio)" }
]
```

`quality-inspection-radio` é a mesma inspeção com o campo `result` como `radio` em vez de `select`. Envia para o mesmo endpoint (`POST /api/quality-inspections`).

---

## `GET /api/forms/:id`

Definição de um form, já com as alterações do cliente indicado em `X-Tenant`. O frontend não conhece os clientes: recebe sempre uma definição final.

**200**
```json
{
  "id": "production-order",
  "title": "Production Order",
  "submit": { "method": "POST", "url": "/api/production-orders", "errorFormat": "errors-array" },
  "fields": [
    { "name": "productCode", "type": "select", "label": "Product", "required": true, "default": "PRD-A",
      "options": { "source": "/api/products", "value": "code", "label": "name" } },
    { "name": "quantity", "type": "number", "label": "Quantity", "required": true, "default": 100 },
    { "name": "productionDate", "type": "date", "label": "Production date", "required": true, "default": "$today" }
  ]
}
```

**404** `{ "message": "Form <id> not found" }`

**Definição de um form**

| Propriedade | Descrição |
| ----------- | --------- |
| `id`, `title` | Identificador e título do form |
| `submit` | `method` (`POST`, `PUT` ou `PATCH`), `url` e `errorFormat`: `errors-array` (formato de `/api/production-orders`) ou `field-errors-map` (formato de `/api/quality-inspections`) |
| `fields` | Lista de campos, pela ordem em que são apresentados |

Propriedades comuns a todos os campos: `name` (nome no pedido enviado e chave dos erros), `type`, `label` e `required` (opcional).

| `type` | Propriedades próprias (todas opcionais, exceto `options`) |
| ------ | --------------------------------------------------------- |
| `text` | `default` (texto) |
| `number` | `default`, `min`, `max` (números), `integer` (booleano) |
| `date` | `default`, `min`, `max`: data `YYYY-MM-DD` ou `"$today"` (o dia de hoje no browser) |
| `select` | `default` (texto); `options`: lista `[{ "value", "label" }]`, ou `{ "source", "value", "label" }` para carregar as opções de um endpoint que devolve uma lista de objetos (`value` e `label` indicam as propriedades a ler) |
| `radio` | As mesmas de `select`. Mostra todas as opções de uma vez: indicado para poucas opções |

Campos vazios são enviados como `null`. Os campos `number` são enviados como números.

**Tipos desconhecidos.** Um campo com um `type` que a versão do frontend em uso não conhece não impede o form de carregar: o campo aparece com um aviso, e o seu valor não é enviado. Se for `required`, o form não pode ser submetido, com uma mensagem nesse campo. Isto permite ao backend começar a usar um tipo novo antes de todos os utilizadores terem a versão do frontend que o suporta. As propriedades comuns (`name`, `label`, `required`) continuam a ser obrigatórias e verificadas.

**Alterações por cliente**

Cada cliente pode acrescentar campos a um form e alterar propriedades dos existentes (exceto `name` e `type`). Exemplo atual: o cliente `acme` tem o campo obrigatório `batchNumber` (texto) no Production Order, e a quantidade por omissão é 500.

---

## `POST /api/production-orders`

Cria uma ordem de produção.

**Pedido**
```json
{ "productCode": "PRD-A", "quantity": 100, "productionDate": "2026-12-11", "batchNumber": "B-42" }
```

**Regras**
- `productCode` tem de existir.
- `quantity` é um número inteiro positivo, no máximo 5000 (capacidade da fábrica).
- `productionDate` não pode ser anterior a hoje.
- Só pode existir uma ordem por produto e por data.
- `batchNumber` é opcional (usado por alguns clientes). Se vier, e não for `null`, tem de ser um texto não vazio.

**201 Created**
```json
{ "id": "PO-00001", "productCode": "PRD-A", "quantity": 100, "productionDate": "2026-12-11", "batchNumber": "B-42", "createdAt": "2026-12-11T09:30:00.000Z" }
```

**422 Unprocessable Entity**: erros de validação
```json
{
  "errors": [
    { "field": "quantity", "code": "MAX_CAPACITY", "message": "Quantity exceeds the plant capacity (5000)." },
    { "field": "productionDate", "code": "DATE_IN_PAST", "message": "Production date cannot be in the past." }
  ]
}
```

**409 Conflict**: já existe uma ordem para o produto nessa data
```json
{
  "errors": [
    { "field": null, "code": "DUPLICATE_ORDER", "message": "Production order PO-00001 already exists for this product on 2026-12-11." }
  ]
}
```

Códigos de erro possíveis: `UNKNOWN_PRODUCT`, `INVALID_QUANTITY`, `MAX_CAPACITY`, `INVALID_DATE`, `DATE_IN_PAST`, `INVALID_BATCH_NUMBER`, `DUPLICATE_ORDER`.

---

## `POST /api/quality-inspections`

Regista uma inspeção de qualidade.

**Pedido**
```json
{ "productCode": "PRD-B", "result": "APPROVED", "inspectionDate": "2026-12-11" }
```

**Regras**
- `productCode` tem de existir.
- `result` é `APPROVED` ou `REJECTED`.
- `inspectionDate` não pode ser posterior a hoje.
- Só pode existir uma inspeção por produto e por data.

**201 Created**
```json
{ "id": "QI-00001", "productCode": "PRD-B", "result": "APPROVED", "inspectionDate": "2026-12-11", "createdAt": "2026-12-11T09:30:00.000Z" }
```

**400 Bad Request**: erros de validação
```json
{
  "message": "Validation failed",
  "fieldErrors": { "inspectionDate": "Inspection date cannot be in the future." }
}
```

**409 Conflict**: já existe uma inspeção para o produto nessa data
```json
{ "message": "Product PRD-B already has an inspection (APPROVED) registered on 2026-12-11." }
```

---

## Outras respostas

- **404** `{ "message": "No route for <METHOD> <path>" }` quando o endpoint não existe.
- **500** `{ "message": "Internal server error" }` quando um handler falha.
