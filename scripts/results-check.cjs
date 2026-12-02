const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
module.exports = async ({
  call,
  setRoute,
  exceptions,
  reportDir,
  userId,
  exampleCalls,
}) => {
  const evaluate = async (expression) => {
    const result = await call("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails)
      throw new Error(
        result.exceptionDetails.exception?.description ||
          result.exceptionDetails.text,
      );
    return result.result.value;
  };
  const wait = async (expression) => {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await delay(100);
    }
    throw new Error("Timeout: " + expression);
  };
  const shot = async (name) => {
    const value = await call("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
    });
    fs.writeFileSync(
      path.join(reportDir, name),
      Buffer.from(value.data, "base64"),
    );
  };
  const original =
    "O acesso aos serviços digitais exige atenção às diferenças entre os usuários. Quando faltam equipamentos e orientação, parte da população encontra dificuldades para solicitar atendimento. Por isso, a oferta de apoio presencial pode ajudar a ampliar o acesso aos serviços.";
  const report = `Nota: 720\n\nCompetências:\n1: 160 - A escrita é clara, mas falta revisar a concordância.\nTrecho observado: “parte da população encontra dificuldades” — Observe a relação entre sujeito e verbo.\n2: 160 - O repertório é pertinente, mas falta relacionar a referência ao tema.\n3: 120 - Falta explicar como a dificuldade limita o acesso.\n4: 160 - Os conectivos são adequados.\n5: 120 - A ação é pertinente, mas falta detalhar sua execução.\n\nErros:\n- A execução da proposta não está detalhada.\n\nSugestões:\n- Explique quem oferece a orientação e como ela será organizada.\n\nRedação:\n${original}`;
  setRoute("/resultado");
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source: `localStorage.setItem(${JSON.stringify(`portugues:${userId}:resultado`)},${JSON.stringify(report)});localStorage.setItem(${JSON.stringify(`portugues:${userId}:resultado-texto-original`)},${JSON.stringify(original)});`,
  });
  await call("Emulation.setDeviceMetricsOverride", {
    width: 1366,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await call("Page.navigate", { url: "http://localhost:3000/resultado" });
  await wait(
    "document.querySelectorAll('.result-criterion').length===5 && !document.querySelector('#revision-workspace').hidden",
  );
  assert.equal(
    await evaluate("document.querySelector('#nota').innerText.trim()"),
    "720",
  );
  assert.equal(
    await evaluate(
      "document.querySelectorAll('.result-criterion-group').length",
    ),
    0,
  );
  assert.equal(
    await evaluate(
      "[...document.querySelectorAll('.competency-detail')].every(node => !node.open)",
    ),
    true,
  );
  await evaluate(
    "document.querySelector('.competency-detail summary').click()",
  );
  assert.equal(
    await evaluate("document.querySelector('.competency-detail').open"),
    true,
  );
  assert.ok(
    await evaluate(
      "document.querySelector('.competency-detail').textContent.includes('falta revisar a concordância')",
    ),
  );
  await evaluate(
    "document.querySelector('.competency-detail summary').click()",
  );
  assert.ok(
    await evaluate(
      "document.querySelector('.result-evidence').textContent.includes('parte da população')",
    ),
  );
  assert.equal(exampleCalls(), 0);
  assert.equal(
    await evaluate("document.querySelector('#revision-example-panel').open"),
    false,
  );
  await shot("results-criteria-desktop.png");
  await evaluate(
    "document.querySelector('#revision-example-panel').open=true;document.querySelector('#generate-revision-example').click()",
  );
  await wait(
    "document.querySelector('#revision-example-status').textContent.includes('Não foi possível') && !document.querySelector('#generate-revision-example').disabled",
  );
  assert.equal(
    await evaluate("document.querySelector('#nota').innerText.trim()"),
    "720",
  );
  await evaluate(
    "document.querySelector('#generate-revision-example').click()",
  );
  await wait("!document.querySelector('#revision-example-result').hidden");
  assert.equal(exampleCalls(), 2);
  assert.ok(
    await evaluate(
      "document.querySelector('#revision-example-text').textContent.includes('orientação presencial')",
    ),
  );
  await evaluate(
    "document.querySelector('#personalized-feedback').scrollIntoView({block:'start'})",
  );
  await shot("results-personalized-desktop.png");
  await call("Page.reload");
  await wait(
    "!document.querySelector('#revision-example-result')?.hidden && !!document.querySelector('#revision-example-text')?.textContent",
  );
  assert.equal(exampleCalls(), 2);
  assert.equal(
    await evaluate("window.userStorage.getItem('resultado')"),
    report,
  );
  await evaluate("document.querySelector('#revision-workspace').open=true");
  assert.equal(
    await evaluate("document.querySelector('#revision-text').value"),
    original,
  );
  await evaluate("document.querySelector('#compare-revision').click()");
  await wait("!document.querySelector('#revision-comparison').hidden");
  await call("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await delay(350);
  await evaluate(
    "document.querySelector('#competency-breakdown').scrollIntoView({block:'start'})",
  );
  assert.equal(
    await evaluate("document.documentElement.scrollWidth > innerWidth+2"),
    false,
  );
  await shot("results-criteria-mobile.png");
  assert.deepEqual(exceptions(), []);
  console.log(
    "RESULTADOS OK: comentários recolhidos, sem seção de acertos, evidências preservadas, exemplo opcional e notas inalteradas no computador e celular.",
  );
};
