import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";
import { normalizeArabic } from "./arabic-search";

const origin = "https://example.test";
const khalilOne = {
  id:"khalil-test-1", kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending",
  text:"لا بمس دبر أو أنثيين أو فرج صغيرة وقيء وأكل لحم جزور وذبح وحجامة وفصد وقهقهة بصلاة.",
  searchTokens:["مس","دبر","انثيين","فرج","صغيرة","قيء","اكل","لحم","جزور","ذبح","حجامه","فصد","قهقهه","صلاه"],
  source:{work:"مختصر خليل",author:"خليل بن إسحاق",volume:1,digitalLocator:"PageV01P025",edition:"تحقيق أحمد جاد"}
};
const khalilTwo = {
  id:"khalil-test-2", kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending",
  text:"باب في أحكام الطهارة وما يناسبها، وفيه الكلام على الوضوء وأسبابه.",
  searchTokens:["باب","احكام","الطهارة","وضوء","الوضوء","اسباب"],
  source:{work:"مختصر خليل",author:"خليل بن إسحاق",volume:1,digitalLocator:"PageV01P012",edition:"تحقيق أحمد جاد"}
};
const minahOne = {
  id:"minah-test-1", kind:"commentary", reviewStatus:"pending", scholarlyReviewStatus:"pending",
  text:"ولا ب قيء أو قلس وأكل لحم جزور بفتح الجيم وضم الزاي آخره راء أي إبل وذبح وحجامة وفصد، وبيان المراد من ألفاظ المختصر في هذا الباب.",
  searchTokens:["قيء","قلس","اكل","لحم","جزور","فتح","الجيم","ضم","الزاي","اخره","راء","ابل","ذبح","حجامه","فصد","المراد","الفاظ","المختصر","الباب"],
  source:{work:"منح الجليل شرح مختصر خليل",author:"محمد عليش",volume:1,digitalLocator:"PageV01P025",edition:"دار الفكر 1409هـ"}
};
const corpus = [khalilOne,khalilTwo,minahOne];
const manifest = {counts:{khalil:2,minah:1,total:3},chunks:["search-index-01.json","search-index-02.json"]};
function request(question = "ما حكم الوضوء من أكل لحم الإبل؟") {
  return new Request(origin + "/api/library-search", {
    method:"POST",
    headers:{"content-type":"application/json",Origin:origin,"CF-Connecting-IP":"192.0.2.15"},
    body:JSON.stringify({question})
  });
}
function env(ai?:any, broken=false) {
  return {
    AI:ai || {run:async()=>({response:"جواب تجريبي من المقاطع."})},
    ASK_RATE_LIMIT:{get:async()=>null,put:async()=>undefined},
    ASSETS:{fetch:async(req:Request)=>{
      if(broken)return new Response("missing",{status:404});
      const path=new URL(req.url).pathname;
      if(path==="/fiqh-library/search-index.json")return Response.json(manifest);
      if(path==="/fiqh-library/search-index-01.json")return Response.json({passages:corpus.slice(0,2)});
      if(path==="/fiqh-library/search-index-02.json")return Response.json({passages:corpus.slice(2)});
      return new Response("not found",{status:404});
    }}
  } as any;
}
test("Arabic normalization removes tashkeel and unifies common letter forms",()=>{
  assert.equal(normalizeArabic("أَكْلُ لَحْمِ الإِبِل"),"اكل لحم الابل");
});
test("GET reports the internal Maliki library, not open-web search",async()=>{
  const response=await onRequestGet({request:new Request(origin+"/api/library-search"),env:env()});
  const data=await response.json() as any;
  assert.equal(data.searchMode,"internal-maliki-library");
  assert.equal(data.searchAvailable,true);
  assert.equal(data.counts.total,3);
});
test("retrieves Khalil and Minah passages and answers without any web request",async()=>{
  let calls=0;
  const ai={run:async(_model:string,input:any)=>{
    calls++;
    if(calls===1)return {response:JSON.stringify({queries:["أكل لحم الجزور","أكل لحم الإبل"]})};
    if(calls===2)return {response:"الحكم في المسألة يُفهم من موضع مختصر خليل في باب الطهارة، ويشرح منح الجليل عبارته."};
    throw Error("Unexpected AI call");
  }};
  const originalFetch=globalThis.fetch;
  globalThis.fetch=(async()=>{throw Error("The internal library search must not call global fetch or web search.");}) as any;
  try{
    const response=await onRequestPost({request:request(),env:env(ai)});
    const data=await response.json() as any;
    assert.equal(data.status,"answered_unreviewed");
    assert.equal(data.searchMode,"internal-maliki-library");
    assert.ok(data.sources.some((s:any)=>s.work==="مختصر خليل"&&s.kind==="matn"));
    assert.ok(data.sources.some((s:any)=>s.work==="منح الجليل شرح مختصر خليل"&&s.kind==="commentary"));
    assert.match(data.answer,/الحكم في المسألة/);
    assert.equal(calls,2);
  }finally{globalThis.fetch=originalFetch;}
});
test("does not claim the ruling is absent when internal retrieval has no match",async()=>{
  const ai={run:async()=>({response:JSON.stringify({queries:["مصطلحات لا صلة لها بالمسألة"]})})};
  const response=await onRequestPost({request:request("سؤال بعيد لا توجد له كلمات في الشواهد"),env:env(ai)});
  const data=await response.json() as any;
  assert.equal(data.status,"retrieval_low_confidence");
  assert.match(data.answer,/لا يعني أن المسألة غير موجودة/);
});
test("reports a technical library failure separately from low retrieval confidence",async()=>{
  const response=await onRequestPost({request:request(),env:env(undefined,true)});
  const data=await response.json() as any;
  assert.equal(data.status,"technical_failure");
  assert.match(data.detail,/LIBRARY_ASSET_HTTP_404/);
});
test("deduplicates repeated sentences in generated answers",async()=>{
  let calls=0;
  const ai={run:async()=>{
    calls++;
    return calls===1
      ? {response:JSON.stringify({queries:["أكل لحم الإبل والوضوء","نواقض الوضوء"]})}
      : {response:"الحكم واضح في المسألة. الحكم واضح في المسألة."};
  }};
  const response=await onRequestPost({request:request(),env:env(ai)});
  const data=await response.json() as any;
  assert.equal(data.status,"answered_unreviewed");
  assert.equal(data.answer,"الحكم واضح في المسألة.");
});

test("single-word chapter question retrieves the matching chapter only",async()=>{
  const ghusl={...khalilTwo,id:"khalil-ghusl",text:"فصل في أحكام الغسل: يجب غسل ظاهر الجسد، وواجبه نية وموالاة وتخليل شعر ودلك.",searchTokens:["فصل","احكام","الغسل","غسل","ظاهر","الجسد","واجب","نية","موالاة","تخليل","شعر","دلك"],source:{...khalilTwo.source,section:"فصل في أحكام الغسل"}};
  const unrelated={...khalilTwo,id:"khalil-prayer",text:"فصل في الصلاة وأركانها وشروطها.",searchTokens:["فصل","الصلاة","اركان","شروط"],source:{...khalilTwo.source,section:"فصل في الصلاة"}};
  let call=0; let generationInput="";
  const ai={run:async(_model:string,input:any)=>{
    call++;
    if(call===1)return {response:JSON.stringify({queries:[]})};
    generationInput=input.messages?.[1]?.content||"";
    return {response:"الغسل هو غسل ظاهر الجسد بنية الطهارة، وله واجبات يذكرها المختصر."};
  }};
  const originalFetch=globalThis.fetch;
  globalThis.fetch=(async()=>{throw Error("No web search expected");}) as any;
  try{
    const customEnv=env(ai);
    customEnv.ASSETS.fetch=async(req:Request)=>{
      const path=new URL(req.url).pathname;
      if(path==="/fiqh-library/search-index.json")return Response.json({counts:{khalil:4,minah:1,total:5},chunks:["search-index-01.json","search-index-02.json"]});
      if(path==="/fiqh-library/search-index-01.json")return Response.json({passages:[khalilOne,khalilTwo,ghusl,unrelated]});
      if(path==="/fiqh-library/search-index-02.json")return Response.json({passages:[minahOne]});
      return new Response("not found",{status:404});
    };
    const response=await onRequestPost({request:request("ما هو الغسل؟"),env:customEnv});
    const data=await response.json() as any;
    assert.equal(data.status,"answered_unreviewed");
    assert.match(generationInput,/فصل في أحكام الغسل/);
    assert.doesNotMatch(generationInput,/فصل في الصلاة/);
  }finally{globalThis.fetch=originalFetch;}
});
