const types = new Set(["single","multiple","truefalse","short"]);
const normalize = text => String(text ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
export function quizOptions(q) { return q?.type === "truefalse" ? ["Vrai","Faux"] : Array.isArray(q?.options) ? q.options : []; }
export function questionPoints(q) { return typeof q?.points === "number" && Number.isFinite(q.points) && q.points >= 0 ? q.points : 1; }
export function questionIssues(q) {
 if (!q || !types.has(q.type) || typeof q.prompt !== "string" || !q.prompt.trim()) return ["prompt"];
 const issues=[];
 if (q.points != null && (!Number.isFinite(q.points) || q.points < 0)) issues.push("points");
 if (q.type==="short") {
  if(typeof q.answer!=="string" || !q.answer.split("|").some(s=>s.trim())) issues.push("answer");
 } else {
  const options=quizOptions(q);
  if(options.length<2 || options.some(o=>typeof o!=="string"||!o.trim())) issues.push("options");
  const correct=q.correct;
  if(!Array.isArray(correct)||!correct.length||new Set(correct).size!==correct.length||correct.some(i=>!Number.isInteger(i)||i<0||i>=options.length)||(q.type!=="multiple"&&correct.length!==1)) issues.push("answer");
 }
 return issues;
}
export function isAnswerCorrect(q,answer) {
 if(questionIssues(q).length) return false;
 if(q.type==="short") {
  const value=Array.isArray(answer)?(answer.length===1?answer[0]:""):answer;
  return q.answer.split("|").map(normalize).filter(Boolean).includes(normalize(value));
 }
 const chosen=Array.isArray(answer)?answer:[];
 return chosen.length===q.correct.length && new Set(chosen).size===chosen.length && q.correct.every(i=>chosen.includes(i));
}
export function quizResult(questions,answers,checked) {
 const total=questions.reduce((sum,q)=>sum+questionPoints(q),0);
 const score=questions.reduce((sum,q)=>sum+(checked[q.id]&&isAnswerCorrect(q,answers[q.id])?questionPoints(q):0),0);
 const allCorrect=questions.length>0&&questions.every(q=>checked[q.id]&&isAnswerCorrect(q,answers[q.id]));
 return {total,score,allCorrect};
}
export function quizDestination(quiz,allCorrect) { return allCorrect ? quiz?.gotoCorrect : quiz?.gotoWrong; }
