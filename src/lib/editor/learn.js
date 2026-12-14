export function parseStudyPairs(text) {
 if(typeof text!=="string"||text.length>16000)throw new Error("size");
 const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!lines.length||lines.length>30)throw new Error("count");
 return lines.map((line,i)=>{
  // Prefer an explicit pipe, then a colon or slash surrounded by spaces.
  // A colon without spaces is also accepted; a bare slash is the fallback.
  // This preserves fractions in questions and punctuation in answers.
  const pipe=line.indexOf("|");
  const spaced=line.match(/\s([:/])\s/);
  const colon=line.indexOf(":");
  const at=pipe>=0?pipe:spaced?spaced.index+1:colon>=0?colon:line.indexOf("/");
  const question=line.slice(0,at).trim(),answer=line.slice(at+1).trim();
  if(at<1||!question||!answer||question.length>200||answer.length>500||answer.includes("|"))throw new Error("line:"+String(i+1));
  return {question,answer};
 });
}
export function studyTable(pairs,lang="fr") {
 return {header:true,rows:[[lang==="en"?"Question":"Question",lang==="en"?"Answer":"Réponse"],...pairs.map(p=>[p.question,p.answer])]};
}
export function studyQuiz(pairs,uid,lang="fr") {
 return {title:lang==="en"?"Revision quiz":"Quiz de révision",oneByOne:true,showScore:true,gotoCorrect:null,gotoWrong:null,questions:pairs.map(p=>({id:uid(),type:"short",prompt:p.question,answer:p.answer,options:[],correct:[],points:1,explanation:""}))};
}
