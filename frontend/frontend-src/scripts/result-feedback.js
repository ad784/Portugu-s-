import { competencyGuides } from "../services/result-presentation.mjs";
export function setupPersonalizedFeedback(report, parsed) {
  const panel = document.getElementById("personalized-feedback");
  if (!panel) return;
  const ordered = [...parsed.competencies].sort((a, b) => a.score - b.score);
  if (!ordered.length) return;
  const target = ordered[0];
  const description = document.getElementById("personalized-description");
  description.textContent = `Para começar a revisão, concentre-se na Competência ${target.number}: ${competencyGuides[target.number - 1].name.toLocaleLowerCase("pt-BR")}. ${parsed.suggestions[0] || competencyGuides[target.number - 1].action}`;
  const list = (id, values, empty) => {
    const container = document.getElementById(id);
    container.replaceChildren(
      ...(values.length ? values : [empty]).map((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
      }),
    );
  };
  list(
    "personalized-errors",
    parsed.errors,
    "Não há erros específicos registrados neste relatório.",
  );
  list(
    "personalized-suggestions",
    parsed.suggestions,
    "Use os comentários de cada competência para orientar sua revisão.",
  );
  const reportEssay = report
    .match(/(?:^|\n)Reda[çc][ãa]o(?: transcrita)?:\s*\n([\s\S]*)$/i)?.[1]
    ?.split(/\nCaligrafia:/i)[0]
    ?.trim();
  const original =
    reportEssay || window.userStorage.getItem("resultado-texto-original") || "";
  const owner = window.portuguesSession.userId();
  const button = document.getElementById("generate-revision-example"),
    status = document.getElementById("revision-example-status");
  const fingerprint =
    [...report].reduce(
      (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619),
      2166136261,
    ) >>> 0;
  const storageKey = `exemplo-revisao-v1-${fingerprint.toString(16)}`;
  let example,
    busy = false,
    retryAt = 0;
  const valid = (value) =>
    value &&
    typeof value.description === "string" &&
    typeof value.improvedEssay === "string" &&
    Array.isArray(value.changes) &&
    value.changes.every((item) => typeof item === "string");
  const render = (value) => {
    example = value;
    description.textContent = value.description;
    list(
      "revision-example-changes",
      value.changes,
      "Confira as alterações comparando com seu texto original.",
    );
    document.getElementById("revision-example-text").textContent =
      value.improvedEssay;
    document.getElementById("revision-example-result").hidden = false;
    button.hidden = true;
  };
  try {
    const saved = JSON.parse(window.userStorage.getItem(storageKey) || "null");
    if (valid(saved) && saved.original === original) render(saved);
  } catch {
    /* An unavailable optional cache must not hide the original assessment. */
  }
  if (original.trim().split(/\s+/).length < 30) {
    button.disabled = true;
    status.textContent =
      "O texto original completo não está disponível ou é muito curto para preparar um exemplo. Você ainda pode usar as orientações para fazer sua revisão.";
  }
  button.addEventListener("click", async () => {
    if (busy || Date.now() < retryAt) return;
    busy = true;
    button.disabled = true;
    button.textContent = "Preparando seu exemplo…";
    status.textContent =
      "Aplicando os comentários ao seu texto. Isso pode levar alguns instantes.";
    try {
      const response = await window.portuguesSession.request(
        "/api/revisao-exemplo",
        {
          expectedUserId: owner,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(60000),
          body: JSON.stringify({
            original,
            report,
            theme: window.userStorage.getItem("resultado-tema-original") || "",
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        if (data.retryAfterSeconds)
          retryAt = Date.now() + data.retryAfterSeconds * 1000;
        throw new Error(data.erro || "Não foi possível preparar o exemplo.");
      }
      if (!valid(data.example))
        throw new Error(
          "O exemplo veio incompleto. Sua avaliação foi mantida.",
        );
      if (window.portuguesSession.userId() !== owner)
        throw new Error(
          "Sua conta mudou. Atualize a página antes de continuar.",
        );
      render(data.example);
      status.textContent =
        "Exemplo pronto. A nota da avaliação continua a mesma.";
      try {
        window.userStorage.setItem(
          storageKey,
          JSON.stringify({ ...data.example, original }),
        );
      } catch {
        status.textContent +=
          " Não foi possível guardar o exemplo neste dispositivo; copie o texto antes de sair.";
      }
    } catch (error) {
      status.textContent =
        error.name === "TimeoutError"
          ? "O exemplo demorou mais que o esperado. Sua avaliação foi mantida; tente novamente."
          : error.message || "Não foi possível preparar o exemplo agora.";
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = "Preparar exemplo personalizado";
    }
  });
  document
    .getElementById("copy-revision-example")
    .addEventListener("click", async () => {
      if (!example) return;
      try {
        await navigator.clipboard.writeText(example.improvedEssay);
        status.textContent = "Exemplo copiado.";
      } catch {
        status.textContent =
          "Selecione o texto do exemplo e copie manualmente.";
      }
    });
  panel.hidden = false;
}
