// Shared subject metadata for home and catalog.
export const LEARNING_SUBJECTS = {
 physics:{fr:"Physique",en:"Physics",icon:"atom",color:"#2563eb"},
 geography:{fr:"Géographie et géologie",en:"Geography and geology",icon:"globe",color:"#15803d"},
 math:{fr:"Mathématiques",en:"Mathematics",icon:"calculator",color:"#7c3aed"},
 astronomy:{fr:"Astronomie",en:"Astronomy",icon:"orbit",color:"#4338ca"},
 biology:{fr:"SVT et biologie",en:"Biology",icon:"dna",color:"#0f766e"},
 history:{fr:"Histoire",en:"History",icon:"landmark",color:"#b45309"},
 technology:{fr:"Technologie",en:"Technology",icon:"network",color:"#0369a1"},
 economics:{fr:"Économie et marketing",en:"Economics and marketing",icon:"chart",color:"#be185d"},
 design:{fr:"Design et création visuelle",en:"Design and visual creation",icon:"palette",color:"#9333ea"},
 other:{fr:"Autres matières",en:"Other subjects",icon:"book",color:"#64748b"}
};
export const subjectOf=g=>Object.hasOwn(LEARNING_SUBJECTS,g.subject)?g.subject:(["lens","dispersion","fall"].includes(g.lesson)?"physics":"other");
export function groupLessons(guides){
 return Object.entries(LEARNING_SUBJECTS).map(([id,meta])=>({id,...meta,lessons:guides.filter(g=>g.lesson&&subjectOf(g)===id)})).filter(g=>g.lessons.length);
}
