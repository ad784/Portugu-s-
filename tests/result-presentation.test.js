const test = require("node:test");
const assert = require("node:assert/strict");
test("result presentation preserves scores, comments and literal evidence across all five criteria", async () => {
  const { parseResultReport, organizeComment } =
    await import("../frontend/frontend-src/services/result-presentation.mjs");
  const report =
    "Nota: 800\nCompetências:\n1: 160 - A escrita é clara, mas falta revisar a concordância.\nTrecho observado: “As pessoas encontra” — Verifique o verbo.\n2: 160 - O repertório é pertinente.\n3: 120 - Falta explicar a causa.\n4: 160 - Os conectivos são adequados.\n5: 200 - A proposta é completa.\nErros:\n- Concordância no primeiro parágrafo.\nSugestões:\n- Revise os verbos.\nRedação:\nTexto do aluno com 999 números: 5: 40 - Não é outra competência.";
  const parsed = parseResultReport(report);
  assert.deepEqual(
    parsed.competencies.map((item) => item.score),
    [160, 160, 120, 160, 200],
  );
  assert.equal(
    parsed.competencies[0].comment,
    "A escrita é clara, mas falta revisar a concordância.",
  );
  assert.match(parsed.competencies[0].evidence[0], /As pessoas encontra/);
  assert.deepEqual(parsed.errors, ["Concordância no primeiro parágrafo."]);
  assert.deepEqual(parsed.suggestions, ["Revise os verbos."]);
  const grouped = organizeComment(parsed.competencies[0].comment);
  assert.deepEqual(grouped.adjustments, ["mas falta revisar a concordância."]);
  assert.deepEqual(grouped.strengths, ["A escrita é clara,"]);
});
test("presentation does not turn missing observations into invented strengths or errors", async () => {
  const { parseResultReport, organizeComment } =
    await import("../frontend/frontend-src/services/result-presentation.mjs");
  assert.deepEqual(organizeComment(""), {
    adjustments: [],
    strengths: [],
    observations: [],
  });
  assert.deepEqual(organizeComment("Sem erros de ortografia.").adjustments, []);
  assert.deepEqual(
    parseResultReport(
      "Nota: 600\nErros:\nNenhum erro específico foi identificado.\nRedação:\n1: 200 - trecho do aluno",
    ).competencies,
    [],
  );
});
