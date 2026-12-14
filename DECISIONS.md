# Decisões

Registo das decisões de arquitetura e dos compromissos assumidos. Formato: contexto → decisão → alternativas consideradas → o que fica por fazer.

---

## 1. Um único modelo de erro, com um parser por formato do backend

**Contexto.** Os dois endpoints devolvem erros em formatos diferentes (`422 { errors: [...] }` e `400 { message, fieldErrors }`), e o backend não vai ser corrigido. Os ecrãs mostravam sempre "Error saving…".

**Decisão.** Os componentes só conhecem `SubmitError` (`validation` | `conflict` | `unexpected`), em `src/api/errors/`. Há um parser por formato (`errors-array`, `field-errors-map`), escolhido pelo `errorFormat` da definição do form. O status HTTP decide o tipo de erro e o corpo só fornece as mensagens, por isso um corpo vazio ou inválido continua a dar o tipo certo com uma mensagem genérica. Falhas de rede são tratadas no cliente HTTP, não nos parsers, porque não há status. Mensagens de 404/500 do servidor nunca são mostradas.

**Alternativas.** Detetar o formato pelo corpo da resposta (frágil, e mistura as responsabilidades); um componente de erros por endpoint (não escala para centenas de ecrãs).

**Por fazer.** O `code` dos erros não é usado (seria útil para traduções ou para tratar um erro em particular). Um formato novo de backend precisa de um parser novo, ou seja, de um deploy do frontend.

---

## 2. Formulários descritos por dados (`FormDefinition`)

**Contexto.** O produto vai ter centenas de ecrãs semelhantes.

**Decisão.** Um ecrã é uma `FormDefinition` (`id`, `title`, `fields`, `submit`) renderizada por `SchemaForm`. `FieldDefinition` é uma união por tipo (`text`, `number`, `date`, `select`), para que cada tipo só aceite as propriedades que fazem sentido (por ex. `min` num `select` é erro de compilação). As definições são JSON simples: "hoje" é o token `"$today"`.

**Alternativas.** Um componente por ecrã com componentes partilhados (continua a exigir código e deploy por ecrã); uma biblioteca de forms por JSON Schema (mais pesada do que o necessário, e menos fácil de explicar).

**Por fazer.** Campos condicionais, campos que dependem de outros e layouts com várias colunas ficam de fora de propósito.

---

## 3. Valores como texto até ao envio

**Contexto.** Os inputs dão sempre texto, mas o backend espera números (`quantity`).

**Decisão.** O form guarda os valores como `Record<string, string>`. A conversão acontece num único sítio, `toPayload`: números como números, e qualquer campo vazio como `null` (para que `Number('')`, que dá `0`, nunca chegue ao backend como quantidade).

**Alternativas.** Converter em cada componente de campo (conversões espalhadas e difíceis de testar).

---

## 4. Validação no browser só como ajuda; os limites de negócio ficam no backend

**Contexto.** Validar no browser dá feedback mais rápido, mas duplica regras do backend.

**Decisão.** `validate` faz verificações simples (`required`, `min`, `max`, `integer`, datas válidas, opções estáticas) e devolve erros com a mesma forma dos do servidor, para serem mostrados da mesma maneira. As definições atuais não declaram os limites de negócio (capacidade de 5000, datas no passado ou no futuro): o backend é o dono dessas regras.

**Alternativas.** Declarar os limites nas definições. Agora que as definições vêm do backend, isso já não cria duas fontes de verdade, se o backend gerar o `max` a partir da mesma constante que usa para validar.

**Por fazer.** Declarar os limites nas definições do backend (uma linha por campo), atualizando as quatro asserções dos testes dos ecrãs que esperam hoje as mensagens do servidor.

---

## 5. Definições servidas pelo backend

**Contexto.** Algumas alterações têm de ser possíveis sem novo deploy do frontend.

**Decisão.** `GET /api/forms` (navegação) e `GET /api/forms/:id` (definição). Mudar um título, um label, um default, a ordem ou acrescentar um campo de um tipo existente é uma mudança de dados no backend. As abas de `App.tsx` são construídas a partir da lista, e cada ecrã tem estados de carregamento e de erro.

**Alternativas.** Definições num ficheiro estático servido por CDN (também evita deploy, mas não permite diferenças por cliente sem lógica no frontend).

**Por fazer.** Um tipo de campo novo continua a precisar de deploy, porque precisa de um componente (passo 4 do plano). Não há botão para tentar de novo quando o carregamento falha; não há cache das definições.

---

## 6. Diferenças por cliente resolvidas no backend

**Contexto.** Clientes diferentes precisam de campos diferentes.

**Decisão.** O cliente vai no header `X-Tenant`. O backend junta a definição base com as alterações do cliente (`add` para acrescentar campos, `change` para alterar propriedades, nunca `name` nem `type`) numa função pura, `applyOverride`, e devolve uma definição final. O frontend não sabe que existem clientes. Para o exercício, a página lê o cliente de `?tenant=` (por ex. `?tenant=acme`), num único ficheiro, `src/api/tenant.ts`.

**Alternativas.** Mandar a base e as alterações para o frontend e juntá-las lá (cada frontend teria de repetir a lógica, e os clientes veriam as configurações uns dos outros); uma definição completa por cliente (duplicação, e uma correção na base teria de ser repetida em todos).

**Por fazer.** Em produção o cliente viria da sessão (token de autenticação), não de um header controlado pela página. Esconder ou reordenar campos base ainda não é suportado: acrescenta-se quando houver um caso real. O campo `batchNumber` do cliente `acme` foi acrescentado ao contrato de `POST /api/production-orders` para que o exemplo seja guardado de verdade.

---

## 7. Verificação das definições em runtime, sem bibliotecas

**Contexto.** As definições vêm da rede; os tipos TypeScript não verificam nada em runtime.

**Decisão.** `src/forms/parse.ts` verifica cada definição e devolve um objeto só com as propriedades conhecidas, ou lança um erro que indica onde está o problema (por ex. `fields[1].min: expected a number`). Uma definição inválida mostra "This form could not be loaded" em vez de um ecrã partido. Um teste verifica que as definições reais do mock server passam a verificação sem alterações (teste de contrato entre frontend e backend).

**Alternativas.** zod: menos código e tipos derivados do esquema, mas é uma dependência nova e os tipos passariam a viver em dois formatos. Com quatro tipos de campo, o código à mão (cerca de 150 linhas) ainda compensa.

**Por fazer.** Tipos de campo desconhecidos são hoje rejeitados (o form inteiro não carrega). O passo 4 decide se passam a mostrar um fallback.

---

## 8. Um hook genérico para carregar dados (`useResource`)

**Contexto.** Opções de selects, lista de forms e definições precisam da mesma lógica de carregamento.

**Decisão.** `useResource(url, parse, key)` carrega, verifica com `parse`, cancela pedidos antigos (`AbortController`) e guarda cada resultado com a chave para que foi carregado, para nunca mostrar dados de um pedido anterior. Só foi extraído quando havia três usos reais; `useOptions` passou a usá-lo sem mudar os seus testes.

**Alternativas.** TanStack Query (cache, retries e deduplicação de pedidos, mas é uma dependência nova para três usos simples).

**Por fazer.** Não há cache: dois selects com a mesma origem fazem dois pedidos. Se for preciso, a cache entra dentro de `useResource` sem mudar quem o usa.
