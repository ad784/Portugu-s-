const base = [
  ["Atendimento ao enunciado", "Responde ao comando e aos itens solicitados."],
  [
    "Conteúdo e precisão",
    "Apresenta conceitos pertinentes e compatíveis com a referência disponível.",
  ],
  [
    "Análise e fundamentação",
    "Explica relações, justifica escolhas e desenvolve o raciocínio.",
  ],
  [
    "Organização e coesão",
    "Articula as ideias e organiza a resposta com clareza.",
  ],
  ["Linguagem", "Utiliza vocabulário adequado, clareza e escrita formal."],
];
const profiles = [
  {
    id: "concurso-redacao",
    label: "Concurso: redação argumentativa",
    mode: "concurso",
    taskType: "redacao",
    weights: [20, 25, 25, 15, 15],
  },
  {
    id: "concurso-questao",
    label: "Concurso: questão técnica",
    mode: "concurso",
    taskType: "questao",
    weights: [25, 35, 20, 10, 10],
  },
].map(({ weights, ...profile }) => ({
  ...profile,
  criteria: base.map(([label, description], index) => ({
    id: `c${index + 1}`,
    label,
    description,
    maxPoints: weights[index],
  })),
}));

const examples = [
  {
    id: "concurso-redacao",
    title: "Concurso: serviços públicos digitais",
    mode: "concurso",
    taskType: "redacao",
    area: "Área administrativa",
    prompt:
      "Redija um texto dissertativo-argumentativo sobre os desafios da ampliação dos serviços públicos digitais. Defenda um ponto de vista e desenvolva argumentos sobre acesso, qualidade do atendimento e necessidades de usuários com diferentes condições de uso. Evite apenas listar vantagens e desvantagens.",
    reference:
      "Roteiro de estudo criado para a plataforma, não oficial: discutir ao menos duas dimensões do problema, relacionar condições de acesso ao atendimento e justificar a posição defendida. Não há exigência de proposta de intervenção no formato ENEM. Avaliar a pertinência e o desenvolvimento dos argumentos, além da organização e da linguagem.",
  },
  {
    id: "concurso-questao",
    title: "Concurso: melhoria de processos",
    mode: "concurso",
    taskType: "questao",
    area: "Gestão pública",
    prompt:
      "Um setor de atendimento recebe reclamações sobre demora e retrabalho. Não há registros sistemáticos das etapas ou dos prazos. Em uma resposta técnica: a) explique a utilidade de mapear o processo; b) proponha dois indicadores para acompanhar o atendimento; c) justifique como os dados podem orientar uma melhoria.",
    reference:
      "Roteiro de estudo criado para a plataforma, não oficial: o mapeamento identifica etapas, responsáveis, entradas, saídas e possíveis gargalos. Indicadores pertinentes incluem tempo de atendimento, tempo de espera, taxa de retrabalho ou percentual de solicitações concluídas no prazo, com definição do que medem. A melhoria deve decorrer do diagnóstico e ser acompanhada por resultados, sem tratar a simples coleta de dados como solução suficiente.",
  },
];

module.exports = {
  profiles,
  examples,
};
