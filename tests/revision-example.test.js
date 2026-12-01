const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const express = require("express");
const {
  validateRevisionInput,
  normalizeRevision,
  createRevisionGenerator,
  REVISION_PROMPT,
} = require("../backend/backend-src/services/revision-example");
const {
  createRevisionHandler,
} = require("../backend/backend-src/controllers/revision-example");
const input = () => ({
  original:
    "O acesso aos serviços digitais exige atenção às diferenças entre os usuários. Quando faltam equipamentos e orientação, parte da população encontra dificuldades para solicitar atendimento. Por isso, a oferta de apoio presencial pode ajudar a ampliar o acesso aos serviços.",
  report:
    "Nota: 600\nCompetências:\n1: 120 - A escrita é clara, mas falta revisar a concordância.\nErros:\n- Explique os argumentos.\nSugestões:\n- Relacione a medida ao problema.",
  theme: "Serviços digitais",
});
const candidate = () => ({
  descricao:
    "Comece explicando a relação entre o atendimento e a dificuldade de acesso. Preserve a clareza da escrita apontada no relatório.",
  mudancas: ["Explicação da relação entre o problema e a medida."],
  redacao_melhorada:
    input().original +
    " Esse apoio permite que os moradores recebam orientação para realizar os pedidos, sem depender exclusivamente do aplicativo.",
});
test("revision examples validate material and return a separate text without grading fields", () => {
  const value = validateRevisionInput(input());
  const result = normalizeRevision(candidate(), value);
  assert.equal(result.improvedEssay, candidate().redacao_melhorada);
  assert.deepEqual(Object.keys(result).sort(), [
    "changes",
    "description",
    "improvedEssay",
  ]);
  assert.match(REVISION_PROMPT, /NAO e uma correcao/);
  assert.throws(
    () => validateRevisionInput({ ...input(), original: "Muito curto" }),
    /tamanho/,
  );
  assert.throws(
    () =>
      normalizeRevision(
        { ...candidate(), redacao_melhorada: "Uma frase." },
        value,
      ),
    /completa/,
  );
});
test("revision provider uses its own prompt and exposes quota failures without changing assessment", async () => {
  const value = validateRevisionInput(input());
  const generate = createRevisionGenerator({
    apiKey: "test",
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body);
      assert.equal(body.messages[0].content, REVISION_PROMPT);
      assert.equal(
        JSON.parse(body.messages[1].content).original,
        value.original,
      );
      return new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: "stop",
              message: { content: JSON.stringify(candidate()) },
            },
          ],
        }),
      );
    },
  });
  assert.equal((await generate(value)).description, candidate().descricao);
  const limited = createRevisionGenerator({
    apiKey: "test",
    fetchImpl: async () =>
      new Response(
        JSON.stringify({ error: { message: "Rate limit exceeded" } }),
        { status: 429, headers: { "retry-after": "30" } },
      ),
  });
  await assert.rejects(
    limited(value),
    (error) => error.status === 429 && error.retryAfterSeconds >= 30,
  );
});
test("revision API gates generation, scopes the cache by account and never replaces the report", async (t) => {
  const app = express();
  app.use(express.json());
  let calls = 0,
    releases = 0;
  const prefix = crypto.randomUUID();
  app.post(
    "/api/revisao-exemplo",
    (req, res, next) => {
      if (!req.get("x-owner")) return res.sendStatus(401);
      req.supabaseUser = { id: prefix + req.get("x-owner") };
      if (!req.get("x-consent")) return res.sendStatus(428);
      next();
    },
    createRevisionHandler({
      generate: async (value) => {
        calls++;
        return normalizeRevision(candidate(), value);
      },
      acquire: async () => async () => {
        releases++;
      },
    }),
  );
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/revisao-exemplo`;
  const send = (owner, consent = true) =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(owner ? { "x-owner": owner } : {}),
        ...(consent ? { "x-consent": "yes" } : {}),
      },
      body: JSON.stringify(input()),
    });
  assert.equal((await send(null)).status, 401);
  assert.equal((await send("a", false)).status, 428);
  const first = await (await send("a")).json();
  assert.ok(first.example.improvedEssay);
  assert.equal(first.nota, undefined);
  await send("a");
  assert.equal(calls, 1);
  await send("b");
  assert.equal(calls, 2);
  assert.equal(releases, 2);
});
