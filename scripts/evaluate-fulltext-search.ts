import fs from "node:fs";
import path from "node:path";
import { retrieveArabicPassages, type SearchablePassage } from "../functions/api/arabic-search";

type Bank = { pairs: Array<{id:string;chapter:string;fusha:string;tunisian:string;topicAnchor:string}> };
type Passage = SearchablePassage & { source: SearchablePassage["source"] & { digitalLocator?:string; section?:string|null; volume?:number|null }; kind?:string };
const root = process.cwd();
const dir = path.join(root, "public/fiqh-library");
const manifest = JSON.parse(fs.readFileSync(path.join(dir,"search-index.json"),"utf8"));
const bank:Bank = JSON.parse(fs.readFileSync(path.join(root,"data/fiqh-library/evaluation-questions.json"),"utf8"));
const sources = manifest.chunksBySource as Record<string,string[]>;
const all = new Map<string,Passage[]>();
for (const [work, files] of Object.entries(sources)) {
  const rows:Passage[] = [];
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(dir,file),"utf8"));
    rows.push(...(Array.isArray(data.passages)?data.passages:[]).filter((p:Passage)=>p.source?.work===work && typeof p.text==="string"));
  }
  all.set(work,rows);
}
const results:any[]=[];
for (const pair of bank.pairs) {
  for (const language of ["fusha","tunisian"] as const) {
    const question=pair[language];
    const bySource:any={};
    for (const [work,passages] of all) {
      const hits=retrieveArabicPassages(question,passages,2,5,true);
      bySource[work]=hits.map(h=>({
        id:h.passage.id, score:h.score, matchedTerms:h.matchedTerms, proximity:h.proximity,
        locator:h.passage.source.digitalLocator??null, section:h.passage.source.section??null,
        volume:h.passage.source.volume??null, reviewStatus:h.passage.reviewStatus,
        scholarlyReviewStatus:h.passage.scholarlyReviewStatus, snippet:h.passage.text.slice(0,520)
      }));
    }
    results.push({id:pair.id,chapter:pair.chapter,language,question,topicAnchor:pair.topicAnchor,bySource});
  }
}
const summary:any={totalQuestions:results.length,pairedTopics:bank.pairs.length,byLanguage:{},bySource:{},zeroHitQuestions:[],manualReviewRequired:true,generatedAt:new Date().toISOString()};
for (const lang of ["fusha","tunisian"]) summary.byLanguage[lang]={total:0,withAnyHit:0};
for (const work of Object.keys(sources)) summary.bySource[work]={questionsWithHits:0,totalHits:0};
for (const row of results) {
  const hits=Object.values(row.bySource).flat() as any[];
  summary.byLanguage[row.language].total++;
  if(hits.length) summary.byLanguage[row.language].withAnyHit++;
  else summary.zeroHitQuestions.push({id:row.id,language:row.language,question:row.question});
  for(const work of Object.keys(sources)) {
    const n=row.bySource[work].length;
    if(n) summary.bySource[work].questionsWithHits++;
    summary.bySource[work].totalHits+=n;
  }
}
const report={summary,results,notice:"هذه نتائج استرجاع نصي فقط. وجود نتيجة لا يثبت صحة الحكم أو كفاية السياق، وكل الشواهد ما زالت pending وتحتاج مقابلة ومراجعة علمية."};
const outDir=path.join(root,"artifacts"); fs.mkdirSync(outDir,{recursive:true});
const out=path.join(outDir,"fiqh-search-evaluation-latest.json");
fs.writeFileSync(out,JSON.stringify(report,null,2));
console.log(JSON.stringify(summary,null,2));
console.log("Full evidence report: "+out);
