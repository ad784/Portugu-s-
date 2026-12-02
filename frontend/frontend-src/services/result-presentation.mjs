const fold = (value) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
export const competencyGuides = [
  {
    name: "Domínio da escrita formal",
    description:
      "Observa a construção das frases e o uso de ortografia, pontuação, concordância e registro formal.",
    action:
      "Releia um parágrafo por vez: confira os verbos, as concordâncias e as pausas antes de mudar as ideias.",
  },
  {
    name: "Compreensão do tema e repertório",
    description:
      "Observa se o texto responde ao recorte do tema e se as referências ajudam a desenvolver o ponto de vista.",
    action:
      "Sublinhe as palavras centrais do tema e verifique como cada argumento e referência se relaciona com elas.",
  },
  {
    name: "Seleção e organização dos argumentos",
    description:
      "Observa como as ideias, exemplos e explicações sustentam a tese ao longo do texto.",
    action:
      "Em cada argumento, confira: o que você afirma, por que isso ocorre e como a explicação sustenta sua tese.",
  },
  {
    name: "Coesão e articulação das ideias",
    description:
      "Observa as conexões entre frases e parágrafos, as retomadas e a progressão do raciocínio.",
    action:
      "Leia a passagem entre dois parágrafos e confira se o conectivo expressa a relação que você quer construir.",
  },
  {
    name: "Proposta de intervenção",
    description:
      "Observa a proposta relacionada ao problema: ação, responsável, execução, finalidade e detalhamento, respeitando os direitos humanos.",
    action:
      "Confira quem fará a ação, como ela será executada, com qual finalidade e que detalhe a torna mais concreta.",
  },
];

export function organizeComment(comment = "") {
  const adjustments = [],
    strengths = [],
    observations = [];
  // Reorder only literal fragments of the recorded feedback; never infer an error from a score.
  const fragments = comment
    .split(/(?<=[.!?])\s+|\s+(?=(?:mas|porém|contudo|entretanto)\b)/iu)
    .map((item) => item.trim())
    .filter(Boolean);
  for (const fragment of fragments) {
    const value = fold(fragment);
    const noIssue =
      /(?:nao (?:ha|apresenta|foram identificados)|sem) (?:erros|desvios|falhas|problemas)/.test(
        value,
      );
    const concern =
      /\b(?:falta|faltam|ausencia|ausente|vag[oa]s?|superficia\w*|limitad[oa]s?|erro\w*|desvio\w*|confus[oa]s?|repete|repetic\w*|fragil\w*|lacuna\w*|imprecis\w*|precisa|necessita|nao|pouco|pouca|insuficiente\w*)\b/.test(
        value,
      );
    const positive =
      /\b(?:clar[oa]s?|clareza|adequad[oa]s?|pertinente\w*|coerente\w*|consistente\w*|bem|bom|boa|corret[oa]s?|produtiv[oa]s?|sustenta|articula|explica|desenvolve|apresenta|atende|respeita)\b/.test(
        value,
      );
    if (noIssue && !/\b(?:mas|porem|contudo)\b/.test(value))
      strengths.push(fragment);
    else if (concern) adjustments.push(fragment);
    else if (positive) strengths.push(fragment);
    else observations.push(fragment);
  }
  return { adjustments, strengths, observations };
}

export function parseResultReport(report = "") {
  const competencies = [],
    errors = [],
    suggestions = [];
  let section = "",
    current;
  for (const line of report.split(/\r?\n/)) {
    const heading = fold(line.trim());
    if (
      /^(?:competencias|erros|sugestoes|redacao|redacao transcrita|caligrafia|justificativa da nota)\s*:/.test(
        heading,
      )
    ) {
      section = heading.split(":")[0];
      current = null;
      continue;
    }
    if (section === "competencias") {
      const match = line.match(
        /^\s*C?([1-5])\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(.*))?$/i,
      );
      if (match) {
        current = {
          number: Number(match[1]),
          score: Number(match[2]),
          comment: match[3] || "",
          evidence: [],
        };
        competencies.push(current);
      } else if (current && line.trim()) {
        if (/^trecho observado:/i.test(line.trim()))
          current.evidence.push(
            line.trim().replace(/^trecho observado:\s*/i, ""),
          );
        else current.comment += ` ${line.trim()}`;
      }
    } else if (
      (section === "erros" || section === "sugestoes") &&
      line.trim()
    ) {
      (section === "erros" ? errors : suggestions).push(
        line.trim().replace(/^[-*•]\s*/, ""),
      );
    }
  }
  return {
    competencies: competencies.filter(
      (item, index, all) =>
        item.score >= 0 &&
        item.score <= 200 &&
        all.findIndex((other) => other.number === item.number) === index,
    ),
    errors,
    suggestions,
  };
}

export function renderCompetencyCards(container, competencies) {
  const node = (tag, className, content) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.textContent = content;
    return element;
  };
  container.replaceChildren();
  for (const item of competencies) {
    const guide = competencyGuides[item.number - 1];
    const card = node("article", "competency-card result-criterion");
    const top = node("div", "result-criterion-top");
    top.append(
      node("h3", "", `Competência ${item.number}`),
      node("strong", "competency-score", `${item.score} / 200`),
    );
    card.append(top, node("p", "competency-name", guide.name));
    const track = node("div", "competency-track");
    const fill = node("span");
    fill.style.width = `${item.score / 2}%`;
    track.append(fill);
    card.append(track);
    const details = node("details", "competency-detail");
    details.append(node("summary", "", "Ver comentário"));
    details.append(
      node("p", "result-criterion-description", guide.description),
    );
    if (item.comment) {
      details.append(
        node("h4", "", "Comentário completo da avaliação"),
        node("p", "", item.comment),
      );
    }
    details.append(node("h4", "", "Como revisar"), node("p", "", guide.action));
    for (const text of item.evidence)
      details.append(node("blockquote", "result-evidence", text));
    card.append(details);
    container.append(card);
  }
}
