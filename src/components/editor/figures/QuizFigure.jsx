const LETTERS = "ABCDEFGH";

/**
 * Aperçu statique d'un QCM dans l'éditeur et les vignettes.
 * Les réponses justes sont signalées : elles ne le sont jamais en mode participant.
 */
export default function QuizFigure({ el }) {
  const quiz = el.quiz || {};
  const questions = quiz.questions || [];
  const w = el.w || 560;
  const h = el.h || 380;
  const ink = el.style?.textColor || "#16233b";
  const fs = Math.max(8, Math.min(18, w * 0.026));
  const pad = Math.max(10, Math.round(w * 0.035));
  const nodes = [];
  let y = pad + fs * 1.1;

  nodes.push(
    <text key="title" x={pad} y={y} fontSize={fs * 1.15} fontWeight="800" fill={ink}>
      {clip(quiz.title || "QCM", 34)}
    </text>,
    <text key="count" x={w - pad} y={y} textAnchor="end" fontSize={fs * 0.78} fontWeight="700" fill="#2475ED">
      {questions.length} question{questions.length > 1 ? "s" : ""}
    </text>,
  );
  y += fs * 1.5;

  questions.forEach((q, qi) => {
    const options = q.type === "truefalse" ? ["Vrai", "Faux"] : q.options || [];
    const shown = q.type === "short" ? [] : options.slice(0, 3);
    const blockH = fs * 1.6 + shown.length * fs * 1.45 + fs * 0.8;
    if (y + blockH > h - pad * 0.6) return;

    nodes.push(
      <text key={`p${qi}`} x={pad} y={y} fontSize={fs * 0.95} fontWeight="700" fill={ink}>
        {`${qi + 1}. ${clip(q.prompt || "", 58)}`}
      </text>,
    );
    y += fs * 1.6;

    if (q.type === "short") {
      nodes.push(
        <g key={`s${qi}`}>
          <rect x={pad} y={y - fs * 0.9} width={Math.min(w - pad * 2, 260)} height={fs * 1.5} rx={fs * 0.35} fill="#f4f7fc" stroke="#dbe3ee" />
          <text x={pad + fs * 0.5} y={y + fs * 0.15} fontSize={fs * 0.78} fill="#7f8ea6">
            Réponse attendue : {clip(q.answer || "—", 24)}
          </text>
        </g>,
      );
      y += fs * 1.9;
    }

    shown.forEach((option, oi) => {
      const ok = (q.correct || []).includes(oi);
      nodes.push(
        <g key={`o${qi}-${oi}`}>
          <circle cx={pad + fs * 0.5} cy={y - fs * 0.28} r={fs * 0.42} fill={ok ? "#28C98B" : "#ffffff"} stroke={ok ? "#28C98B" : "#c8d3e2"} />
          <text x={pad + fs * 1.35} y={y} fontSize={fs * 0.82} fill={ink}>
            {`${LETTERS[oi]}. ${clip(option, 44)}`}
          </text>
          {ok ? (
            <text x={w - pad} y={y} textAnchor="end" fontSize={fs * 0.75} fontWeight="700" fill="#28C98B">
              juste
            </text>
          ) : null}
        </g>,
      );
      y += fs * 1.45;
    });

    y += fs * 0.8;
  });

  return (
    <g>
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={Math.min(18, w * 0.02)}
        fill={el.style?.fill || "#ffffff"}
        stroke={el.style?.stroke || "#dbe3ee"}
        strokeWidth={el.style?.strokeWidth ?? 1.5}
      />
      {nodes}
    </g>
  );
}

function clip(text, max) {
  const value = String(text ?? "");
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}