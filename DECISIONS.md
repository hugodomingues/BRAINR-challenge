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

**Decisão.** Um ecrã é uma `FormDefinition` (`id`, `title`, `fields`, `submit`) renderizada por `SchemaForm`. Cada tipo de campo tem a sua própria definição precisa (por ex. `NumberField` com `min`, `max` e `integer`), no ficheiro desse tipo. `FieldDefinition` é o tipo genérico, aberto, porque a lista de tipos passou a ser conhecida só em runtime (ver decisão 9). As definições são JSON simples: "hoje" é o token `"$today"`.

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

**Por fazer.** Cada tipo verifica as suas próprias propriedades no seu `parse` (ver decisão 9). Um tipo desconhecido já não faz falhar o form inteiro: só esse campo é substituído por um aviso.

---

## 8. Um hook genérico para carregar dados (`useResource`)

**Contexto.** Opções de selects, lista de forms e definições precisam da mesma lógica de carregamento.

**Decisão.** `useResource(url, parse, key)` carrega, verifica com `parse`, cancela pedidos antigos (`AbortController`) e guarda cada resultado com a chave para que foi carregado, para nunca mostrar dados de um pedido anterior. Só foi extraído quando havia três usos reais; `useOptions` passou a usá-lo sem mudar os seus testes.

**Alternativas.** TanStack Query (cache, retries e deduplicação de pedidos, mas é uma dependência nova para três usos simples).

**Por fazer.** Não há cache: dois selects com a mesma origem fazem dois pedidos. Se for preciso, a cache entra dentro de `useResource` sem mudar quem o usa.

---

## 9. Registo de tipos de campo

**Contexto.** Tem de ser possível acrescentar tipos de componentes. Antes deste passo, um tipo novo obrigava a mudar cinco sítios: a união de tipos e os `switch` de `parse.ts`, `values.ts`, `validation.ts` e `SchemaField`.

**Decisão.** Cada tipo é um objeto `FieldType` num único ficheiro de `src/forms/fields/`, com o componente e a lógica desse tipo: `parse` (verificação da definição em runtime), e opcionalmente `initialValue`, `validate` e `toPayload`. O registo (`registry.ts`) guarda-os por nome. O renderizador e as funções genéricas só perguntam ao registo, por isso um tipo novo é um ficheiro novo mais uma chamada a `registerFieldType`, sem mudar `SchemaForm`, `SchemaField`, `values.ts`, `validation.ts` nem `parse.ts`. Um teste prova-o: define um tipo "rating" dentro do próprio teste e usa-o num form. Todos os componentes recebem as mesmas props: `{ field, value, error, onChange }`. Acrescentou-se o tipo `radio` como primeiro caso real.

O preço é a segurança de tipos: `FieldDefinition` passou de uma união fechada a um tipo aberto. A precisão mantém-se dentro de cada tipo (o `NumberInput` recebe um `NumberField`), à custa de um único cast no registo, seguro porque um campo só chega ao tipo registado com o seu próprio `type`, e foi esse tipo que o verificou.

**Tipos desconhecidos.** Mostram um aviso visível em vez de partir o ecrã. O valor não é enviado (o utilizador não o pôde preencher) e, se o campo for obrigatório, o form não pode ser submetido, com a razão nesse campo. Assim o backend pode começar a usar um tipo novo antes de toda a gente ter o frontend que o suporta.

**Alternativas.** Registar só o componente e manter os `switch` para o resto (um tipo novo continuaria a mudar quatro ficheiros); omitir em silêncio os campos desconhecidos (o utilizador não saberia que falta algo, e um campo obrigatório falharia no backend com uma mensagem confusa); recusar o form inteiro (um campo novo partiria ecrãs que já funcionavam).

**Por fazer.** O plano previa um tipo `checkbox`: ficou de fora porque nenhum ecrã o usa, e o `radio` chegou para provar o registo com um caso real. Acrescentá-lo é um ficheiro novo mais uma linha no registo. Os tipos têm de estar no bundle: carregar tipos a pedido, ou plugins por cliente, seria o passo seguinte se o número de tipos crescer muito. O ecrã Quality Inspection original continua com `select` para Result. Para mostrar o tipo `radio` sem mudar esse ecrã, o backend serve um terceiro form, `quality-inspection-radio` ("Quality Inspection (radio)"), derivado do original e com o mesmo endpoint de submissão. Apareceu como uma aba nova só com uma mudança nos dados do backend, sem alterar o frontend: é a demonstração do requisito 3.
