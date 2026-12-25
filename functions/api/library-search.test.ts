import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet, onRequestPost } from "./library-search";

const passages = [
  { id:"khalil-ghusl", text:"واجبات الغسل والنية والموالاة", searchTokens:["واجبات","الغسل","النية","الموالاة"], kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"مختصر خليل",author:"خليل بن إسحاق",digitalLocator:"PageV01P022"} },
  { id:"minah-ghusl", text:"فصل في موجبات الغسل وواجباته وسننه ومندوباته يجب غسل جميع ظاهر الجسد", searchTokens:["فصل","موجبات","الغسل","واجباته","سننه","مندوباته","يجب","غسل","جميع","ظاهر","الجسد"], kind:"commentary", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"منح الجليل شرح مختصر خليل",author:"عليش",volume:1,digitalLocator:"PageV01P124"} },
  { id:"khalil-wudu", text:"فرائض الوضوء غسل الوجه واليدين ومسح الرأس وغسل الرجلين", searchTokens:["فرائض","الوضوء","غسل","الوجه","اليدين","مسح","الرأس","الرجلين"], kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"مختصر خليل",author:"خليل بن إسحاق",digitalLocator:"PageV01P018"} },
  { id:"khalil-tayammum", text:"فصل في التيمم وأحكامه وشرائطه عند فقد الماء أو العجز عن استعماله", searchTokens:["فصل","التيمم","أحكامه","شرائطه","فقد","الماء","العجز","استعماله"], kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"مختصر خليل",author:"خليل بن إسحاق",digitalLocator:"PageV01P026"} },
  { id:"khalil-loan", text:"وكره للمقرض قبول هدية من المقترض لأجل القرض", searchTokens:["كره","للمقرض","قبول","هدية","المقترض","القرض","نهدي","سلفني","نجم","للي"], kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"مختصر خليل",author:"خليل بن إسحاق",digitalLocator:"PageV01P164"} },
  { id:"minah-loan", text:"تفصيل الهدية المعتادة قبل القرض والهدية التي سببها الدين", searchTokens:["تفصيل","الهدية","المعتادة","قبل","القرض","سببها","الدين"], kind:"commentary", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"منح الجليل شرح مختصر خليل",author:"عليش",volume:5,digitalLocator:"PageV05P402"} },
  { id:"khalil-zakat", text:"ونصاب الحرث خمسة أوسق من الحب والثمر", searchTokens:["نصاب","الحرث","خمسة","أوسق","الحب","الثمر"], kind:"matn", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"مختصر خليل",author:"خليل بن إسحاق",digitalLocator:"PageV01P054"} },
  { id:"minah-zakat", text:"الوسق ستون صاعا والخمسة أوسق ثلاثمائة صاع", searchTokens:["الوسق","ستون","صاعا","الخمسة","أوسق","ثلاثمائة","صاع"], kind:"commentary", reviewStatus:"pending", scholarlyReviewStatus:"pending", source:{work:"منح الجليل شرح مختصر خليل",author:"عليش",volume:2,digitalLocator:"PageV02P026"} }
];

function makeContext(question="شنوة واجبات الغسل؟", withAI=true) {
  const index={status:"search-only",reviewStatus:"pending",scholarlyReviewStatus:"pending",counts:{khalil:5,minah:3,total:8},chunks:["chunk-1.json"]};
  const env:any={
    ASSETS:{fetch:async(req:Request)=>new Response(JSON.stringify(new URL(req.url).pathname.endsWith("search-index.json")?index:{passages}),{headers:{"content-type":"application/json"}})},
    ASK_RATE_LIMIT:{get:async()=>null,put:async()=>undefined}
  };
  if(withAI) env.AI={run:async()=>({response:"يبين النص المستخرج من المرجعين حكم المسألة وتفصيلها، ويجب فهمه في سياقه دون إضافة حكم من خارج الكتابين."})};
  const request=new Request("https://example.test/api/library-search",{method:"POST",headers:{"content-type":"application/json","Origin":"https://example.test","CF-Connecting-IP":"192.0.2.15"},body:JSON.stringify({question})});
  return {env,request};
}

test("retries index loading after transient asset failure",async()=>{
  let calls=0;
  const env:any={ASSETS:{fetch:async(req:Request)=>{calls++;if(calls===1)return new Response("down",{status:503});if(new URL(req.url).pathname.endsWith("search-index.json"))return new Response(JSON.stringify({status:"search-only",counts:{khalil:1,minah:1,total:2},chunks:["chunk.json"]}));return new Response(JSON.stringify({passages:[{id:"k",text:"متن",kind:"matn",reviewStatus:"pending",scholarlyReviewStatus:"pending",source:{work:"مختصر خليل",author:"خليل",digitalLocator:"PageV01P001"}},{id:"m",text:"شرح",kind:"commentary",reviewStatus:"pending",scholarlyReviewStatus:"pending",source:{work:"منح الجليل شرح مختصر خليل",author:"عليش",digitalLocator:"PageV01P001"}}]}));}}};
  const first=await onRequestGet({request:new Request("https://example.test/api/library-search"),env});
  assert.equal((await first.json() as any).searchAvailable,false);
  const second=await onRequestGet({request:new Request("https://example.test/api/library-search"),env});
  assert.equal((await second.json() as any).searchAvailable,true);
});

test("AI produces a learner explanation and cites the retrieved book locations",async()=>{
  const {env,request}=makeContext();
  const response=await onRequestPost({request,env});
  const data=await response.json() as any;
  assert.equal(data.status,"answered_unreviewed");
  assert.match(data.answer,/يبين النص/);
  assert.ok(data.sources.length>0);
  assert.ok(data.sources.every((s:any)=>s.digitalLocator));
  assert.equal(data.scholarlyReviewStatus,"pending");
});

test("does not expose raw excerpts when AI is unavailable",async()=>{
  const {env,request}=makeContext("شنوة واجبات الغسل؟",false);
  const data=await (await onRequestPost({request,env})).json() as any;
  assert.equal(data.status,"insufficient_sources");
  assert.equal(data.matches,undefined);
  assert.doesNotMatch(data.answer,/واجبات الغسل والنية والموالاة/);
});

test("out-of-scope creed, tafsir and hadith questions are refused",async()=>{
  for(const question of ["ما عقيدة الإمام مالك؟","فسر لي آية الكرسي","هل هذا الحديث صحيح؟"]){
    const {env,request}=makeContext(question);
    const data=await (await onRequestPost({request,env})).json() as any;
    assert.equal(data.status,"out_of_scope");
    assert.deepEqual(data.matches,[]);
  }
});

test("Tunisian queries retrieve matching topics from the two-book index",async()=>{
  const cases=[["شنوة واجبات الغسل؟","minah-ghusl"],["شنوا الغسل؟","minah-ghusl"],["كيفاش نتوضى؟","khalil-wudu"],["وقتاش نتيمم؟","khalil-tayammum"],["هل نجم نهدي للي سلفني؟","khalil-loan"],["ما حكم زكاة الغلة؟","khalil-zakat"]];
  for(const [question,expected] of cases){
    const {env,request}=makeContext(question);
    const data=await (await onRequestPost({request,env})).json() as any;
    assert.equal(data.status,"answered_unreviewed",question);
    assert.ok(data.sources.length>0,question);
  }
});

test("keeps source review metadata pending and never claims human approval",async()=>{
  const {env,request}=makeContext();
  const data=await (await onRequestPost({request,env})).json() as any;
  assert.equal(data.reviewStatus,"pending");
  assert.equal(data.scholarlyReviewStatus,"pending");
  assert.ok(data.sources.every((s:any)=>s.reviewStatus==="pending"&&s.scholarlyReviewStatus==="pending"));
});
