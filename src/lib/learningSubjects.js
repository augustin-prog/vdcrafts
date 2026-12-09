// Six broad categories, shared by the homepage and catalog.
// Original subject metadata remains available on each lesson.
export const LEARNING_SUBJECTS = {
 physics:{fr:"Physique et astronomie",en:"Physics and astronomy",icon:"atom",color:"#2563eb"},
 math:{fr:"Mathématiques",en:"Mathematics",icon:"calculator",color:"#7c3aed"},
 biology:{fr:"SVT",en:"Life and earth sciences",icon:"dna",color:"#0f766e"},
 geography:{fr:"Histoire et géographie",en:"History and geography",icon:"globe",color:"#15803d"},
 economics:{fr:"Économie et marketing",en:"Economics and marketing",icon:"chart",color:"#be185d"},
 design:{fr:"Technologie et création",en:"Technology and design",icon:"palette",color:"#9333ea"},
};
const CATEGORY_BY_SUBJECT = {
 physics:"physics", astronomy:"physics", math:"math", biology:"biology",
 geography:"geography", history:"geography", economics:"economics",
 design:"design", technology:"design",
};
export const subjectOf=g=>["lens","dispersion","fall"].includes(g.lesson)?"physics":(Object.hasOwn(CATEGORY_BY_SUBJECT,g.subject)?CATEGORY_BY_SUBJECT[g.subject]:"design");
export function groupLessons(guides){
 return Object.entries(LEARNING_SUBJECTS).map(([id,meta])=>({id,...meta,lessons:guides.filter(g=>g.lesson&&subjectOf(g)===id)})).filter(g=>g.lessons.length);
}
