import PageFrame from "../components/layout/PageFrame.jsx";
import "../assets/styles/result.css";

export default function ResultPage() {
  return (
    <PageFrame
      name="resultado"
      title="Resultado da redação | Português+"
      lang="pt-br"
      bodyClass="result-page"
    >
      {" "}
      <header className="site-header">
        {" "}
        <a
          className="brand"
          href="/nova"
          aria-label="Página inicial do Português+"
        >
          {" "}
          <img
            className="brand-icon"
            src="/images/logo-portugues-mais.png"
            alt="Logo Português+"
          />{" "}
          <span>
            {"Português"}
            <span>{"+"}</span>
          </span>{" "}
        </a>{" "}
        <nav className="site-nav" aria-label="Navegação principal">
          {" "}
          <a href="/nova">{"Nova redação"}</a>{" "}
          <a href="/historico">{"Minhas redações"}</a>{" "}
          <a href="/" data-action="signout" className="nav-cta">
            {"Sair"}
          </a>{" "}
        </nav>{" "}
      </header>{" "}
      <main className="result-main">
        {" "}
        <div className="result-title">
          {" "}
          <span className="eyebrow">{"CORREÇÃO CONCLUÍDA"}</span>{" "}
          <h1>{"Seu resultado chegou!"}</h1>{" "}
          <p>
            {
              "Veja sua nota e use os comentários para deixar a próxima redação ainda melhor."
            }
          </p>{" "}
          <p className="ai-notice">
            {
              "Estimativa pedagógica baseada na matriz ENEM; não substitui a correção oficial."
            }
          </p>{" "}
          <p
            id="resultado-aviso"
            className="ai-notice"
            role="status"
            hidden
          ></p>{" "}
        </div>{" "}
        <section className="score-card" aria-labelledby="score-heading">
          {" "}
          <div className="score-icon">{"🏆"}</div>{" "}
          <div>
            {" "}
            <p id="score-heading">{"Sua nota"}</p>{" "}
            <div className="nota" id="nota">
              {"---"}
            </div>{" "}
            <span className="score-scale">{"de 1000 pontos"}</span>{" "}
          </div>{" "}
          <div className="score-message">
            {"Continue praticando."}
            <br />
            <strong>{"Cada texto conta."}</strong>
          </div>{" "}
        </section>{" "}
        <section
          id="competency-breakdown"
          className="competency-breakdown"
          aria-labelledby="competency-breakdown-title"
          hidden
        >
          {" "}
          <div className="report-heading">
            <div>
              <h2 id="competency-breakdown-title">
                {"Sua nota em cada competência"}
              </h2>
              <p>
                {
                  "Clique em Ver comentário para abrir as observações e orientações de cada competência."
                }
              </p>
            </div>
          </div>{" "}
          <div id="competency-cards" className="competency-cards"></div>{" "}
        </section>{" "}
        <section
          id="learning-summary"
          className="learning-summary"
          hidden
          aria-live="polite"
        >
          <div>
            <span className="learning-label">PRÓXIMO PASSO</span>
            <p id="learning-next-step"></p>
          </div>
          <div>
            <span className="learning-label">SEU MELHOR RESULTADO</span>
            <p id="learning-strength"></p>
          </div>
        </section>
        <section
          id="personalized-feedback"
          className="report-card personalized-feedback"
          aria-labelledby="personalized-heading"
          hidden
        >
          <div className="report-heading">
            <div>
              <span className="eyebrow">DA AVALIAÇÃO PARA A PRÁTICA</span>
              <h2 id="personalized-heading">
                Um caminho para melhorar seu texto
              </h2>
              <p id="personalized-description"></p>
            </div>
          </div>
          <details className="result-feedback-notes">
            <summary>Erros e sugestões registrados na avaliação</summary>
            <h3>Erros apontados</h3>
            <ul id="personalized-errors"></ul>
            <h3>Sugestões para revisar</h3>
            <ul id="personalized-suggestions"></ul>
          </details>
          <details
            id="revision-example-panel"
            className="revision-example-panel"
          >
            <summary>
              <span>Veja um exemplo de redação melhorada</span>
              <small>A partir do seu texto e dos comentários recebidos</small>
            </summary>
            <div className="revision-example-body">
              <p>
                Um exemplo de reescrita para entender como aplicar as sugestões.
                Sua redação original e sua nota continuam preservadas.
              </p>
              <button
                id="generate-revision-example"
                className="primary-action"
                type="button"
              >
                Preparar exemplo personalizado
              </button>
              <p
                id="revision-example-status"
                className="result-example-status"
                role="status"
                aria-live="polite"
              ></p>
              <div id="revision-example-result" hidden>
                <h3>O que mudou nesta versão</h3>
                <ul id="revision-example-changes"></ul>
                <div className="revision-example-heading">
                  <h3>Exemplo de versão melhorada</h3>
                  <button
                    id="copy-revision-example"
                    className="secondary-action"
                    type="button"
                  >
                    Copiar exemplo
                  </button>
                </div>
                <div
                  id="revision-example-text"
                  className="revision-example-text"
                ></div>
                <p className="result-example-note">
                  Exemplo gerado por IA para estudo, sem nova avaliação ou
                  garantia de nota. Confira as referências e use sua própria voz
                  na revisão.
                </p>
              </div>
            </div>
          </details>
        </section>
        <section
          id="handwriting-card"
          className="report-card"
          aria-labelledby="handwriting-heading"
          hidden
        >
          <div className="report-heading">
            <div>
              <h2 id="handwriting-heading">Escrita e caligrafia</h2>
              <p>Nota separada, sem efeito na nota da redação.</p>
            </div>
          </div>
          <strong id="handwriting-score" className="competency-score"></strong>
          <p id="handwriting-comment"></p>
        </section>
        <details
          id="revision-workspace"
          className="report-card revision-workspace"
          aria-labelledby="revision-heading"
          hidden
        >
          <summary id="revision-heading">
            Quero escrever minha própria revisão
          </summary>
          <div className="report-heading">
            <div>
              <p>
                Escolha um foco, leia a pergunta e faça uma nova versão com suas
                palavras. A revisão não altera a nota da correção.
              </p>
            </div>
          </div>
          <label className="revision-focus-label" htmlFor="revision-focus">
            O que você quer melhorar?
          </label>
          <select id="revision-focus"></select>
          <p id="revision-question" className="revision-question"></p>
          <label className="revision-focus-label" htmlFor="revision-text">
            Sua nova versão
          </label>
          <textarea
            id="revision-text"
            rows="12"
            maxLength="20000"
            placeholder="Reescreva sua redação aplicando o foco escolhido."
          ></textarea>
          <div className="revision-actions">
            <span id="revision-status" role="status">
              Rascunho salvo neste dispositivo.
            </span>
            <button
              id="compare-revision"
              className="secondary-action"
              type="button"
            >
              Comparar versões
            </button>
          </div>
          <div id="revision-comparison" className="revision-comparison" hidden>
            <article>
              <h3>Primeira versão</h3>
              <p id="revision-original"></p>
            </article>
            <article>
              <h3>Sua revisão</h3>
              <p id="revision-updated"></p>
            </article>
          </div>
        </details>
        <details
          className="report-card full-report"
          aria-labelledby="report-heading"
        >
          <summary>
            <span id="report-heading">Ver devolutiva completa</span>
            <small>Consulte as observações detalhadas da avaliação</small>
          </summary>{" "}
          <div className="report-heading">
            {" "}
            <div>
              {" "}
              <h2>{"Análise da sua redação"}</h2>{" "}
              <p>
                {
                  "Leia a devolutiva completa e use as sugestões para revisar sua próxima versão."
                }
              </p>{" "}
            </div>{" "}
            <span>{"✦ Feedback personalizado"}</span>{" "}
          </div>{" "}
          <pre id="resultado"></pre>{" "}
        </details>{" "}
        <div className="result-actions">
          <a
            id="start-revision"
            className="secondary-action"
            href="/nova?revisar=1"
          >
            Continuar revisão no editor
          </a>{" "}
          <button id="write-new-essay" className="primary-action" type="button">
            {"Escrever nova redação "}
            <span>{"→"}</span>
          </button>{" "}
        </div>{" "}
      </main>{" "}
      <footer className="site-footer">
        {"© 2026 Português+ · Sua prática, seu progresso."}
      </footer>{" "}
    </PageFrame>
  );
}
