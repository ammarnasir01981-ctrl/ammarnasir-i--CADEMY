
const $ = (id)=>document.getElementById(id);

const GRADE_KEY="chem_grade";
let grade = load(GRADE_KEY,"g6");
function gradeLabel(lang){
  if(lang==="en") return grade==="g6"?"Grade 12":(grade==="g5"?"Grade 11":"Grade 10");
  return grade==="g6"?"السادس العلمي":(grade==="g5"?"الخامس العلمي":"الرابع العلمي");
}
function dp(file){
  return grade==="g6" ? `data/${file}` : `data/${grade}/${file}`;
}
function setGrade(g){ grade=g; save(GRADE_KEY,g); syncGradeUI(); boot();
try{applyDeterrence();}catch(e){}
try{updateWatermark();}catch(e){} }
function syncGradeUI(){ try{ if($("gradeSel")) $("gradeSel").value = grade; }catch(e){} }


const I18N = {
  ar:{title:"منصة الكيمياء",sub:"نسخة ويب – جهاز واحد – سنة",
      nav:{home:"الرئيسية",guide:"دليل",lessons:"شرح",bank:"أسئلة",practice:"تمارين تفاعلية",files:"ملفات",weekly:"اختبارات أسبوعية",chat:"اسأل",ai:"ذكاء صناعي",report:"تقرير"},practice:{title:"تمارين تفاعلية",source:"المصدر",page:"صفحة",start:"ابدأ جلسة",next:"التالي",answer:"إجابتك",check:"قيّم إجابتي",model:"نموذج الإجابة (للمراجعة)"},
      install:"تثبيت",need:"التفعيل مطلوب",needDesc:"افتح رابط التفعيل الذي وصلك من المشرف.",
      activated:"مفعل",not:"غير مفعل",expires:"ينتهي",
      locked:"المنصة مقفلة: انتهت السنة أو تم تفعيلها على جهاز آخر.",
      notEnough:"لا توجد أسئلة كافية لهذا الأسبوع."},
  en:{title:"Chemistry Platform",sub:"Web – single device – 1 year",
      nav:{home:"Home",guide:"Guide",lessons:"Lessons",bank:"Bank",practice:"Practice",files:"Files",weekly:"Weekly",chat:"Ask",ai:"AI",report:"Report"},practice:{title:"Practice",source:"Source",page:"Page",start:"Start",next:"Next",answer:"Your answer",check:"Check",model:"Model answer"},
      install:"Install",need:"Activation required",needDesc:"Open the activation link from admin.",
      activated:"Activated",not:"Not activated",expires:"Expires",
      locked:"Locked: expired or activated on another device.",
      notEnough:"Not enough questions for this week."}
};
let lang = localStorage.getItem("lang") || "ar";
function setLang(l){
  lang=l; localStorage.setItem("lang",l);
  document.documentElement.lang=l; document.documentElement.dir=(l==="ar")?"rtl":"ltr";
  $("t_title").textContent=I18N[l].title;
  $("t_sub").textContent=I18N[l].sub;
  $("installBtn").textContent=I18N[l].install;
  $("t_license_title").textContent=I18N[l].need;
  $("t_license_desc").textContent=I18N[l].needDesc;
  // nav labels
  const nav = I18N[l].nav;
  const set = (id, txt)=>{ const el=document.getElementById(id); if(el && txt) el.textContent=txt; };
  set("nav_home", nav.home);
  set("nav_guide", nav.guide);
  set("nav_lessons", nav.lessons);
  set("nav_bank", nav.bank);
  set("nav_practice", nav.practice);
  set("nav_files", nav.files);
  set("nav_weekly", nav.weekly);
  set("nav_chat", nav.chat);
  set("nav_ai", nav.ai);
  set("nav_report", nav.report);
  // practice labels
  if(document.getElementById("t_practice_title")) document.getElementById("t_practice_title").textContent=I18N[l].practice.title;
  if(document.getElementById("t_practice_source")) document.getElementById("t_practice_source").textContent=I18N[l].practice.source;
  if(document.getElementById("t_practice_page")) document.getElementById("t_practice_page").textContent=I18N[l].practice.page;
  if(document.getElementById("practiceStartBtn")) document.getElementById("practiceStartBtn").textContent=I18N[l].practice.start;
  if(document.getElementById("practiceNextBtn")) document.getElementById("practiceNextBtn").textContent=I18N[l].practice.next;
  if(document.getElementById("t_practice_answer")) document.getElementById("t_practice_answer").textContent=I18N[l].practice.answer;
  if(document.getElementById("practiceCheckBtn")) document.getElementById("practiceCheckBtn").textContent=I18N[l].practice.check;
  if(document.getElementById("t_practice_model")) document.getElementById("t_practice_model").textContent=I18N[l].practice.model;

}
$("langSel").value=lang; $("langSel").onchange=e=>setLang(e.target.value); setLang(lang);

// nav
function show(view){
  document.querySelectorAll(".nav a").forEach(a=>a.classList.remove("active"));
  document.querySelectorAll("[id^='view_']").forEach(d=>d.classList.add("hidden"));
  const nav=document.querySelector(`.nav a[data-view='${view}']`); if(nav) nav.classList.add("active");
  const box=$("view_"+view); if(box){ box.classList.remove("hidden"); box.classList.remove("view-enter"); void box.offsetWidth; box.classList.add("view-enter"); }
}
window.addEventListener("hashchange",()=>{ const v=(location.hash||"#home").slice(1).split("&")[0]; show(v||"home"); });
show((location.hash||"#home").slice(1)||"home");

// SW + install
/* service worker disabled for reliability on GitHub Pages */let deferred=null;
window.addEventListener("beforeinstallprompt",(e)=>{ e.preventDefault(); deferred=e; });
$("installBtn").onclick=async()=>{ if(!deferred) return; deferred.prompt(); await deferred.userChoice; deferred=null; };

// crypto helpers
function b64ToBytes(b64){ const bin=atob(b64); const bytes=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i); return bytes; }
function b64urlToBytes(b64url){ const b64=b64url.replace(/-/g,'+').replace(/_/g,'/'); const pad="=".repeat((4-(b64.length%4))%4); return b64ToBytes(b64+pad); }
function decodePart(part){ return JSON.parse(new TextDecoder().decode(b64urlToBytes(part))); }
async function importPublicKey(){ return crypto.subtle.importKey("spki", b64ToBytes(window.__PUB_DER_B64__).buffer, {name:"ECDSA", namedCurve:"P-256"}, false, ["verify"]); }
async function verifyToken(token){
  const parts=token.split("."); if(parts.length!==3) return {ok:false};
  const header=decodePart(parts[0]); if(header.alg!=="ES256") return {ok:false};
  const payload=decodePart(parts[1]);
  const data=new TextEncoder().encode(parts[0]+"."+parts[1]);
  const sig=b64urlToBytes(parts[2]).buffer;
  const pub=await importPublicKey();
  const ok=await crypto.subtle.verify({name:"ECDSA", hash:"SHA-256"}, pub, sig, data);
  return {ok, payload};
}
function nowSec(){ return Math.floor(Date.now()/1000); }
async function deviceHash(){
  const raw=[navigator.userAgent,navigator.language,screen.width+"x"+screen.height,Intl.DateTimeFormat().resolvedOptions().timeZone||""].join("|");
  const dig=await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(dig)).slice(0,16).map(b=>b.toString(16).padStart(2,"0")).join("");
}

// license
const LIC="chem_license_v1", PROG="chem_progress_v1";
const load = (k,def)=>{ try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(def));}catch(e){return def;} };
const save = (k,v)=>localStorage.setItem(k,JSON.stringify(v));
async function activateFromUrl(){
  const m=(location.hash||"").match(/token=([^&]+)/); if(!m) return false;
  const token=decodeURIComponent(m[1]);
  const res=await verifyToken(token); if(!res.ok) return false;
  if(load(LIC,null)) return true;
  const dh=await deviceHash();
  const start=nowSec(); const expires=start+(res.payload.dur_days||365)*24*3600;
  save(LIC,{sub:res.payload.sub,start,expires,device:dh});
  history.replaceState({},document.title,location.pathname);
  return true;
}
async function enforce(){
  await activateFromUrl();
  const lic=load(LIC,null);
  if(!lic){
    $("licenseBanner").classList.remove("hidden");
    $("licenseStatus").textContent=I18N[lang].not;
    $("licenseStatus").className="badge";
    $("licenseStatus").style.color="var(--warn)";
    return false;
  }
  const dh=await deviceHash();
  if(dh!==lic.device || nowSec()>lic.expires){
    $("licenseBanner").classList.remove("hidden");
    $("licenseStatus").textContent=I18N[lang].locked;
    $("licenseStatus").className="badge";
    $("licenseStatus").style.color="var(--bad)";
    return false;
  }
  $("licenseBanner").classList.add("hidden");
  $("kpi_activation").textContent = I18N[lang].activated + " (#"+lic.sub+")";
  $("kpi_expiry").textContent = I18N[lang].expires + ": " + new Date(lic.expires*1000).toLocaleDateString();
  return true;
}

// data
let curriculum=null, bank=[], generators=[], bookIndex=null;
async function loadData(){
  // Robust loaders (GitHub Pages: missing files / wrong folder is common)
  try{
    const r = await fetch(dp("curriculum_plan_v1.json"));
    if(!r.ok) throw new Error("HTTP "+r.status+" for "+dp("curriculum_plan_v1.json"));
    curriculum = await r.json();
  }catch(e){
    curriculum = {chapters:[{title_ar:"(لم يتم تحميل المنهج)", title_en:"(curriculum not loaded)", topics:[{title_ar:"تحقق من رفع مجلد data", title_en:"Check /data folder upload"}]}]};
    throw e;
  }
  bank = await fetch(dp("question_bank_demo.json")).then(r=>r.json()).catch(()=>[]);
  generators = await fetch(dp("generators.json")).then(r=>r.json()).catch(()=>[]);
  bookIndex = await fetch(dp("book_pdf_index.json")).then(r=>r.json()).catch(()=>null);
}

function rndFromSpec(s){
  const mn=s.min, mx=s.max, st=s.step;
  const steps=Math.max(0, Math.round((mx-mn)/st));
  const k=Math.floor(Math.random()*(steps+1));
  const v=mn+k*st;
  return (typeof st==="number" && !Number.isInteger(st)) ? Math.round(v*1000)/1000 : v;
}
function fmt(x){
  if(typeof x==="number"){
    const s = (Math.round(x*10000)/10000).toString();
    return s;
  }
  return String(x);
}
function makeChoices(ans, unit){
  const base = Math.max(1, Math.abs(ans));
  const vals=[ans, ans*1.1, ans*0.9, ans + 0.2*base];
  const uniq=[];
  vals.forEach(v=>{
    v = Math.round(v*10000)/10000;
    if(!uniq.includes(v)) uniq.push(v);
  });
  while(uniq.length<4){
    uniq.push(Math.round((ans + (Math.random()-0.5)*0.6*base)*10000)/10000);
  }
  // shuffle
  for(let i=uniq.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [uniq[i],uniq[j]]=[uniq[j],uniq[i]];
  }
  const keys=["A","B","C","D"];
  const choices=keys.map((k,i)=>{
    const t = fmt(uniq[i]) + (unit?(" "+unit):"");
    return {key:k, ar:t, en:t};
  });
  const correct = keys[uniq.findIndex(v=>Math.round(v*10000)/10000===Math.round(ans*10000)/10000)];
  return {choices, correct};
}
function genOne(tpl, chapter_code, topic_code){
  const p={};
  Object.keys(tpl.params||{}).forEach(k=> p[k]=rndFromSpec(tpl.params[k]));
  let ans=0, unit="", ex_ar=[], ex_en=[];
  if(tpl.type==="molarity"){
    const mass=p.mass_g, vol=p.vol_L, mm=tpl.molar_mass;
    const n=mass/mm, M=n/vol; ans=M; unit="M";
    ex_ar=[`1) n = الكتلة/الكتلة المولية = ${fmt(mass)}/${fmt(mm)} = ${fmt(n)} mol`,
           `2) M = n/V = ${fmt(n)}/${fmt(vol)} = ${fmt(M)} M`];
    ex_en=[`1) n = mass/molar mass = ${fmt(mass)}/${fmt(mm)} = ${fmt(n)} mol`,
           `2) M = n/V = ${fmt(n)}/${fmt(vol)} = ${fmt(M)} M`];
  }else if(tpl.type==="dilution"){
    const M1=p.M1, V1=p.V1_mL, V2=p.V2_mL; const M2=M1*V1/V2; ans=M2; unit="M";
    ex_ar=[`M1V1=M2V2`, `M2 = (M1×V1)/V2 = (${fmt(M1)}×${fmt(V1)})/${fmt(V2)} = ${fmt(M2)} M`];
    ex_en=[`M1V1=M2V2`, `M2 = (M1×V1)/V2 = (${fmt(M1)}×${fmt(V1)})/${fmt(V2)} = ${fmt(M2)} M`];
  }else if(tpl.type==="boyle"){
    const P1=p.P1, V1=p.V1, P2=p.P2; const V2=P1*V1/P2; ans=V2; unit="L";
    ex_ar=[`P1V1=P2V2`, `V2 = (${fmt(P1)}×${fmt(V1)})/${fmt(P2)} = ${fmt(V2)} L`];
    ex_en=[`P1V1=P2V2`, `V2 = (${fmt(P1)}×${fmt(V1)})/${fmt(P2)} = ${fmt(V2)} L`];
  }else if(tpl.type==="ideal_gas"){
    const n=p.n, T=p.T, V=p.V; const R=0.0821; const P=n*R*T/V; ans=P; unit="atm";
    ex_ar=[`PV=nRT ⇒ P=nRT/V`, `P = ${fmt(n)}×0.0821×${fmt(T)}/${fmt(V)} = ${fmt(P)} atm`];
    ex_en=[`PV=nRT ⇒ P=nRT/V`, `P = ${fmt(n)}×0.0821×${fmt(T)}/${fmt(V)} = ${fmt(P)} atm`];
  }else if(tpl.type==="half_life"){
    const N0=p.N0, t12=p.t12, t=p.t; const k=t/t12; const N=N0*Math.pow(0.5,k); ans=N; unit="g";
    ex_ar=[`عدد أنصاف الأعمار = t/t½ = ${fmt(t)}/${fmt(t12)} = ${fmt(k)}`, `N = N0×(1/2)^(t/t½) = ${fmt(N0)}×(1/2)^${fmt(k)} = ${fmt(N)} g`];
    ex_en=[`Half-lives = t/t½ = ${fmt(t)}/${fmt(t12)} = ${fmt(k)}`, `N = N0×(1/2)^(t/t½) = ${fmt(N0)}×(1/2)^${fmt(k)} = ${fmt(N)} g`];
  }else if(tpl.type==="raoult"){
    const P0=p.P0, X=p.X; const P=P0*X; ans=P; unit="mmHg";
    ex_ar=[`قانون راوؤلت: P = X×P° = ${fmt(X)}×${fmt(P0)} = ${fmt(P)} mmHg`];
    ex_en=[`Raoult: P = X×P° = ${fmt(X)}×${fmt(P0)} = ${fmt(P)} mmHg`];
  }
  const c = makeChoices(ans, unit);
  const stem_ar = (tpl.stem_ar||"").replace(/\{(\w+)\}/g, (_,k)=> (k in p?fmt(p[k]): (k in tpl?tpl[k]:"")));
  const stem_en = (tpl.stem_en||"").replace(/\{(\w+)\}/g, (_,k)=> (k in p?fmt(p[k]): (k in tpl?tpl[k]:"")));
  const id = tpl.id + "-" + Math.random().toString(16).slice(2,10);
  return {id, chapter_code, topic_code, skill_code: tpl.skill_code||"CALCULATION", difficulty: tpl.difficulty||"medium",
          stem_ar, stem_en, choices: c.choices, correct: c.correct, explain_ar: ex_ar.join("\n"), explain_en: ex_en.join("\n"),
          source:"generated_live"};
}
function genPack(count, chapter_code, topic_code){
  if(!generators || !generators.length) return [];
  const out=[];
  for(let i=0;i<count;i++){
    const tpl=generators[Math.floor(Math.random()*generators.length)];
    out.push(genOne(tpl, chapter_code, topic_code));
  }
  return out;
}

function chaptersList(){
  return Object.entries(curriculum.chapters||{}).map(([code,obj])=>({code, topics_file: obj.topics_file||""}));
}
async function loadTopics(chCode){
  const ch=(curriculum.chapters||{})[chCode]; if(!ch) return [];
  try{
    const csv=await fetch(dp(ch.topics_file)).then(r=>r.text());
    const lines=csv.trim().split(/\r?\n/).slice(1);
    return lines.map(line=>{ const p=line.split(","); return {code:p[3], ar:(p[4]||"").replace(/^"|"$/g,""), en:(p[5]||"").replace(/^"|"$/g,"")}; });
  }catch(e){ return []; }
}
async function populateBankSelectors(){
  const chs=chaptersList();
  $("bankChapterSel").innerHTML=chs.map(c=>`<option value="${c.code}">${c.code}</option>`).join("");
  const fillTopics = async ()=>{
    const ch=$("bankChapterSel").value;
    const topics=await loadTopics(ch);
    $("bankTopicSel").innerHTML=topics.map(t=>`<option value="${t.code}">${t.code} — ${(lang==="ar")?t.ar:t.en}</option>`).join("");
  };
  $("bankChapterSel").onchange=fillTopics;
  await fillTopics();
}
$("bankSearch").onclick=()=>{
  const ch=$("bankChapterSel").value, t=$("bankTopicSel").value;
  const items=bank.filter(q=>q.chapter_code===ch && q.topic_code===t);
  $("bankResults").innerHTML = items.length ? items.slice(0,20).map(q=>`• ${(lang==="ar"?q.stem_ar:q.stem_en)}`).join("<br>") : (lang==="ar"?"لا توجد أسئلة.":"No questions.");
};
  // Generate (new questions) from templates
  if($("bankGen")){
    $("bankGen").onclick=()=>{
      const ch=$("bankChapterSel").value;
      const t=$("bankTopicSel").value;
      const gen = genPack(20, ch, t);
      $("bankResults").innerHTML = gen.length ? gen.map((q,i)=>`<div class="card" style="margin:10px 0"><b>${i+1})</b> ${(lang==="ar"?q.stem_ar:q.stem_en)}
        <div class="muted" style="margin-top:8px">${q.choices.map(c=>`<div><b>${c.key}</b> ${lang==="ar"?c.ar:c.en}</div>`).join("")}
        <div style="margin-top:8px"><span class="pill">Correct</span> <b>${q.correct}</b></div></div></div>`).join("") : (lang==="ar"?"لا توجد مولدات لهذه المرحلة.":"No generators for this grade.");
    };
  }


// weekly
function computeWeek(){
  const lic=load(LIC,null); if(!lic) return 1;
  const days=Math.floor((nowSec()-lic.start)/(24*3600));
  return Math.floor(days/7)+1;
}
function pickChapterWeek(w){
  const chs=chaptersList(); const per=4; const idx=Math.floor((w-1)/per); const wk=((w-1)%per)+1;
  return {chapter:chs[Math.min(idx, chs.length-1)], week:"W"+wk};
}
function seed32(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
function sample(arr,n,seedStr){ let s=seed32(seedStr); const rnd=()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
  const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a.slice(0,n); }
function buildQuiz(){
  const w=computeWeek(); const map=pickChapterWeek(w);
  $("weeklyLabel").textContent = (lang==="ar"?"الأسبوع ":"Week ") + w;
  $("weeklyInfo").textContent = `${map.chapter.code} • ${map.week}`;
  const plan = (curriculum.chapters||{})[map.chapter.code]?.weeks?.[map.week];
  const topics = (plan?.topics_focus)||[];
  const pool = bank.filter(q=>q.chapter_code===map.chapter.code && topics.includes(q.topic_code));
  if(pool.length<40) return {error:true, have:pool.length, need:40};
  return {error:false, questions: sample(pool,40, String(w))};
}
function renderQuiz(qz){
  const box=$("quizBox"); box.classList.remove("hidden");
  if(qz.error){ box.innerHTML=`<div style="color:var(--bad)">${I18N[lang].notEnough}</div><div class="muted">have ${qz.have} / need ${qz.need}</div>`; return; }
  let idx=0, ans={}; const start=Date.now(); const limit=35*60*1000;
  const qText=q=>lang==="ar"?q.stem_ar:q.stem_en, cText=c=>lang==="ar"?c.ar:c.en;
  const tick=()=>{ if(Date.now()-start>limit) finish(); else setTimeout(tick,500); }; tick();
  function finish(){
    let ok=0; qz.questions.forEach(q=>{ if(ans[q.id]===q.correct) ok++; });
    const score=Math.round(ok/qz.questions.length*100);
    const prog=load(PROG,{}); prog.last={score, at:Date.now()}; save(PROG,prog);
    box.innerHTML=`<div class="qcard"><b>${lang==="ar"?"تم التسليم":"Submitted"}</b><div style="margin-top:8px">${score}/100</div></div>`;
    $("kpi_last").textContent = score+"/100";
  }
  function render(){
    const q=qz.questions[idx];
    box.innerHTML = `<div class="qcard">
      <div class="muted">Q ${idx+1}/40</div>
      <b>${qText(q)}</b>
      <div id="ch"></div>
      <div class="row" style="justify-content:space-between;margin-top:12px">
        <button id="prev" ${idx===0?"disabled":""}>Prev</button>
        <button id="next" class="primary">${idx===39?"Submit":"Next"}</button>
      </div></div>`;
    const ch=box.querySelector("#ch");
    q.choices.forEach(opt=>{
      const div=document.createElement("div");
      div.className="qcard";
      div.style.cursor="pointer";
      div.innerHTML=`<b>${opt.key}.</b> ${cText(opt)}`;
      div.onclick=()=>{ ans[q.id]=opt.key; render(); };
      ch.appendChild(div);
    });
    box.querySelector("#prev").onclick=()=>{ idx--; render(); };
    box.querySelector("#next").onclick=()=>{ if(idx===39) finish(); else { idx++; render(); } };
  }
  render();
}
$("startQuiz").onclick=()=>renderQuiz(buildQuiz());
$("resetQuiz").onclick=()=>{ $("quizBox").classList.add("hidden"); $("quizBox").innerHTML=""; };

// chat (local)
function addMsg(role,text){
  const d=document.createElement("div");
  d.className="msg "+role;
  d.textContent=text;
  $("chatLog").appendChild(d);
  $("chatLog").scrollTop=$("chatLog").scrollHeight;
}
function localAnswer(q){
  const qq=q.toLowerCase();
  const hit=bank.find(it=>((lang==="ar"?it.stem_ar:it.stem_en)||"").toLowerCase().includes(qq.slice(0,10)));
  if(hit){
    return (lang==="ar"?"سؤال قريب:\n":"Related:\n") + (lang==="ar"?hit.stem_ar:hit.stem_en) + "\n" + (lang==="ar"?"الشرح:\n":"Explanation:\n") + (lang==="ar"?hit.explain_ar:hit.explain_en);
  }
  return (lang==="ar"?"لا يوجد ضمن البنك الحالي.":"Not found in current local bank.");
}
$("chatSend").onclick=()=>{
  const txt=$("chatInput").value.trim(); if(!txt) return;
  $("chatInput").value="";
  addMsg("user",txt);
  addMsg("ai",localAnswer(txt));
};

// export
$("exportJson").onclick=()=>{
  const payload={license:load(LIC,null),progress:load(PROG,{}),exported_at:new Date().toISOString()};
  const text=JSON.stringify(payload,null,2);
  $("exportBox").classList.remove("hidden");
  $("exportBox").textContent=text;
  const blob=new Blob([text],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="student_report.json"; a.click(); URL.revokeObjectURL(a.href);
};
$("clearData").onclick=()=>{ if(!confirm("Clear?")) return; localStorage.removeItem(LIC); localStorage.removeItem(PROG); location.reload(); };

(async ()=>{
  try{
    await loadData();
  }catch(e){
    showFatal(e);
    return;
  }
  await populateBankSelectors();
  const ok = await enforce();
  const prog=load(PROG,{});
  if(prog.last){ $("kpi_last").textContent = prog.last.score+"/100"; }
  $("kpi_week").textContent = computeWeek();
  addMsg("ai", lang==="ar"?"أهلاً! اسأل ضمن المنهج.":"Hi! Ask within the syllabus.");
})();


// ============================
// Interactive Practice (Book Open Questions)
// ============================
let PRACTICE = {items:[], byPage:{}, session:[], idx:0, active:null};

function tokAR(s){
  s = (s||"").replace(/ـ/g," ").replace(/[«»]/g," ");
  s = s.replace(/[^؀-ۿ0-9A-Za-z\s]/g," ");
  s = s.replace(/\s+/g," ").trim();
  const stop = new Set(["هذا","هذه","ذلك","تلك","على","الى","إلى","من","عن","في","هو","هي","ما","ماذا","لماذا","كيف","علل","فسر","وضح","بين","بيّن","اذكر","عدد","اكتب","احسب","اوجد","أوجد","حدد","رتب","قارن"]);
  return s.split(" ").filter(w=>w.length>=3 && !stop.has(w));
}
function overlapScore(student, modelKeywords){
  const s = new Set(tokAR(student));
  const mk = (modelKeywords||[]).map(x=>String(x));
  const need = mk.filter(w=>w.length>=3);
  if(!need.length) return {score:0, missing:[], hit:[]};
  const hit = need.filter(w=>s.has(w));
  const missing = need.filter(w=>!s.has(w));
  const ratio = hit.length / need.length;
  return {score: Math.round(ratio*100), missing, hit};
}
async function loadPractice(){
  try{
    const res = await fetch(dp("practice_book_open.json"));
    PRACTICE.items = await res.json();
    PRACTICE.byPage = {};
    PRACTICE.items.forEach(it=>{
      const p = String(it.page||"");
      if(!PRACTICE.byPage[p]) PRACTICE.byPage[p]=[];
      PRACTICE.byPage[p].push(it);
    });
    // fill pages dropdown
    const sel = $("practicePage");
    if(sel){
      const pages = Object.keys(PRACTICE.byPage).map(n=>parseInt(n,10)).sort((a,b)=>a-b);
      sel.innerHTML = '<option value="all">الكل</option>' + pages.map(p=>`<option value="${p}">صفحة ${p}</option>`).join("");
    }
  }catch(e){
    console.warn("practice load failed", e);
  }
}
loadPractice();

function startPractice(){
  const pageVal = $("practicePage")?.value || "all";
  let pool = [];
  if(pageVal==="all"){
    pool = PRACTICE.items.slice();
  }else{
    pool = (PRACTICE.byPage[String(pageVal)]||[]).slice();
  }
  // pick 10 random
  pool.sort(()=>Math.random()-0.5);
  PRACTICE.session = pool.slice(0, Math.min(10, pool.length));
  PRACTICE.idx = 0;
  $("practiceNextBtn").disabled = PRACTICE.session.length<=1;
  $("practiceCheckBtn").disabled = PRACTICE.session.length===0;
  showPracticeItem();
}
function showPracticeItem(){
  if(!PRACTICE.session.length){
    $("practiceMeta").textContent = "—";
    $("practicePrompt").textContent = "لا توجد أسئلة كافية. اختر صفحة أخرى.";
    $("practiceAnswer").value = "";
    $("practiceModel").textContent = "";
    $("practiceScore").textContent = "—";
    $("practiceFeedback").textContent = "";
    return;
  }
  const it = PRACTICE.session[PRACTICE.idx];
  PRACTICE.active = it;
  $("practiceMeta").textContent = `سؤال ${PRACTICE.idx+1}/${PRACTICE.session.length} • صفحة ${it.page}` + (it.teacher_answer_ar ? " • حل: دليل المدرس" : (it.model_answer_ar ? " • حل: مرجعي" : " • حل: غير متوفر"));
  $("practicePrompt").textContent = it.prompt_ar || "";
  $("practiceAnswer").value = "";
  $("practiceModel").textContent = (tgResolve(it.id, it.teacher_solution_id)?.solution || it.model_answer_ar) || "غير متوفر في دليل المدرس لهذا السؤال. (يمكن إضافة مصادر أخرى لاحقاً)";
  $("practiceScore").textContent = "—";
  $("practiceFeedback").textContent = "";
}
function nextPractice(){
  if(PRACTICE.idx < PRACTICE.session.length-1){
    PRACTICE.idx++;
    showPracticeItem();
  }
}
function checkPractice(){
  const it = PRACTICE.active;
  if(!it) return;
  const ans = $("practiceAnswer").value || "";
  const kw = (it.teacher_keywords_ar && it.teacher_keywords_ar.length ? it.teacher_keywords_ar : (it.keywords_ar || tokAR((it.teacher_answer_ar||it.model_answer_ar)||it.prompt_ar||"").slice(0,10)));
  const r = overlapScore(ans, kw);
  // If model answer not available, mark as approximate and cap to 80
  let score = r.score;
  let approx = false;
  if(!(it.teacher_answer_ar || it.model_answer_ar)){
    approx = true;
    score = Math.min(80, score);
  }
  $("practiceScore").textContent = (approx? `~${score}/100` : `${score}/100`);
  const missing = r.missing.slice(0,8);
  const tips = missing.length ? `نقاط ناقصة/مفقودة: ${missing.join("، ")}. راجع صفحة ${it.page}.` : `ممتاز—إجابتك تغطي أغلب النقاط المهمة.`;
  $("practiceFeedback").textContent = tips + (approx ? " (تقييم تقريبي لعدم توفر نموذج حل معتمد)." : "");
  // store history
  try{
    const hist = JSON.parse(localStorage.getItem("practice_history")||"[]");
    hist.push({ts:Date.now(), id:it.id, page:it.page, score:score});
    localStorage.setItem("practice_history", JSON.stringify(hist.slice(-500)));
  }catch(e){}
}

if($("practiceStartBtn")) $("practiceStartBtn").onclick = startPractice;
if($("practiceNextBtn")) $("practiceNextBtn").onclick = nextPractice;
if($("practiceCheckBtn")) $("practiceCheckBtn").onclick = checkPractice;

// ============================
// Optional AI integration (BYO key)
// ============================
const AI_CFG_KEY = "ai_cfg_v1";
function getAI(){ try{ return JSON.parse(localStorage.getItem(AI_CFG_KEY)||"{}"); }catch(e){ return {}; } }
function setAI(cfg){ localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg||{})); }
function fillAIForm(){
  const cfg = getAI();
  if($("aiProvider")) $("aiProvider").value = cfg.provider || "none";
  if($("aiEndpoint")) $("aiEndpoint").value = cfg.endpoint || "";
  if($("aiModel")) $("aiModel").value = cfg.model || "";
  if($("aiKey")) $("aiKey").value = cfg.key || "";
}
function normalizeProviderDefaults(){
  const p = $("aiProvider")?.value || "none";
  if(p==="openai"){
    $("aiEndpoint").value = "https://api.openai.com/v1/chat/completions";
    if(!$("aiModel").value) $("aiModel").value = "gpt-4o-mini";
  }else if(p==="openai_compat"){
    if(!$("aiEndpoint").value) $("aiEndpoint").value = "https://YOUR-ENDPOINT/v1/chat/completions";
    if(!$("aiModel").value) $("aiModel").value = "gpt-4o-mini";
  }
}
async function aiAsk(prompt, system){
  const cfg = getAI();
  if(!cfg.provider || cfg.provider==="none" || !cfg.key) throw new Error("AI غير مفعّل. ضع المفتاح من صفحة الذكاء الصناعي.");
  const endpoint = cfg.endpoint || "https://api.openai.com/v1/chat/completions";
  const model = cfg.model || "gpt-4o-mini";
  const body = {
    model,
    messages: [
      {role:"system", content: system || "أنت مدرس كيمياء للسادس العلمي العراقي. اشرح خطوة بخطوة وركز على التحويلات والحسابات."},
      {role:"user", content: prompt}
    ],
    temperature: 0.2
  };
  const res = await fetch(endpoint, {
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "Authorization":"Bearer " + cfg.key
    },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  const txt = data?.choices?.[0]?.message?.content || JSON.stringify(data);
  return txt;
}
function initAIView(){
  if(!$("aiProvider")) return;
  fillAIForm();
  $("aiProvider").onchange = normalizeProviderDefaults;
  $("aiSaveBtn").onclick = ()=>{
    const provider = $("aiProvider").value;
    const cfg = {
      provider,
      endpoint: $("aiEndpoint").value.trim(),
      model: $("aiModel").value.trim(),
      key: $("aiKey").value.trim()
    };
    if(provider==="none"){
      setAI({provider:"none", endpoint:"", model:"", key:""});
      toast("تم إيقاف الذكاء الصناعي");
      return;
    }
    if(!cfg.key){
      toast("ضع API Key أولاً ثم اضغط حفظ");
      return;
    }
    setAI(cfg);
    toast("تم حفظ المفتاح على هذا الجهاز فقط");
  };
  $("aiClearBtn").onclick = ()=>{
    setAI({provider:"none", endpoint:"", model:"", key:""});
    fillAIForm();
    toast("تم مسح المفتاح");
  };
}
initAIView();

// ============================
// Teacher guide solution DB + alignment overrides
// ============================
let TG_DB = null;
let TG_MAP = null;
async function loadTeacherGuide(){
  try{
    const [dbRes, mapRes] = await Promise.all([
      fetch(dp("teacher_guide_solution_db.json")),
      fetch(dp("alignment_overrides.json"))
    ]);
    TG_DB = await dbRes.json();
    TG_MAP = await mapRes.json();
  }catch(e){
    TG_DB = null; TG_MAP = null;
  }
}
loadTeacherGuide();
function tgGetById(id){
  if(!TG_DB || !id) return null;
  for(const b of TG_DB){ if(b.id===id) return b; }
  return null;
}
function tgResolve(bookId, fallbackId){
  const ov = TG_MAP?.overrides?.[bookId];
  const sid = ov || fallbackId;
  return tgGetById(sid);
}

// Practice: optional Ask AI button
function ensurePracticeAI(){
  const box = document.getElementById("practiceFeedback");
  if(!box) return;
  if(document.getElementById("practiceAskAI")) return;
  const btn = document.createElement("button");
  btn.id = "practiceAskAI";
  btn.className = "btn";
  btn.style.marginTop = "10px";
  btn.textContent = "اسأل الذكاء الصناعي عن هذا السؤال";
  btn.onclick = async ()=>{
    try{
      const it = PRACTICE.active;
      if(!it) return;
      const q = (it.prompt_ar||"") + "\n\n" + "إجابة الطالب:\n" + (document.getElementById("practiceAnswer").value||"");
      btn.textContent = "جارٍ الإجابة...";
      const ans = await aiAsk(q, "أنت مدرس كيمياء للسادس العلمي العراقي. اشرح الحل خطوة خطوة وببساطة، واذكر التحويلات الحسابية عند الحاجة، ثم أعطِ الإجابة النهائية.");
      btn.textContent = "اسأل الذكاء الصناعي عن هذا السؤال";
      const model = document.getElementById("practiceModel");
      if(model) model.textContent = ans;
    }catch(e){
      btn.textContent = "اسأل الذكاء الصناعي عن هذا السؤال";
      toast(String(e.message||e));
    }
  };
  box.parentElement.appendChild(btn);
}
setTimeout(ensurePracticeAI, 300);


// ============================
// Student Files (local-only, IndexedDB)
// ============================
const FILE_DB = "chem_files_db_v1";
const FILE_STORE = "files";
let FILES = { list: [], activeId: null };

function idbOpen(){
  return new Promise((resolve, reject)=>{
    const req = indexedDB.open(FILE_DB, 1);
    req.onupgradeneeded = (e)=>{
      const db = req.result;
      if(!db.objectStoreNames.contains(FILE_STORE)){
        const store = db.createObjectStore(FILE_STORE, { keyPath: "id" });
        store.createIndex("by_time", "ts");
      }
    };
    req.onsuccess = ()=>resolve(req.result);
    req.onerror = ()=>reject(req.error);
  });
}
async function idbPut(fileObj){
  const db = await idbOpen();
  return new Promise((resolve, reject)=>{
    const tx = db.transaction(FILE_STORE, "readwrite");
    tx.objectStore(FILE_STORE).put(fileObj);
    tx.oncomplete = ()=>resolve(true);
    tx.onerror = ()=>reject(tx.error);
  });
}
async function idbGetAll(){
  const db = await idbOpen();
  return new Promise((resolve, reject)=>{
    const tx = db.transaction(FILE_STORE, "readonly");
    const req = tx.objectStore(FILE_STORE).getAll();
    req.onsuccess = ()=>resolve(req.result||[]);
    req.onerror = ()=>reject(req.error);
  });
}
async function idbDelete(id){
  const db = await idbOpen();
  return new Promise((resolve, reject)=>{
    const tx = db.transaction(FILE_STORE, "readwrite");
    tx.objectStore(FILE_STORE).delete(id);
    tx.oncomplete = ()=>resolve(true);
    tx.onerror = ()=>reject(tx.error);
  });
}
async function idbClear(){
  const db = await idbOpen();
  return new Promise((resolve, reject)=>{
    const tx = db.transaction(FILE_STORE, "readwrite");
    tx.objectStore(FILE_STORE).clear();
    tx.oncomplete = ()=>resolve(true);
    tx.onerror = ()=>reject(tx.error);
  });
}

function fmtBytes(b){
  if(b<1024) return b+" B";
  if(b<1024*1024) return Math.round(b/1024)+" KB";
  return (b/1024/1024).toFixed(2)+" MB";
}
function mimeLabel(m){
  if(!m) return "file";
  if(m.includes("pdf")) return "PDF";
  if(m.includes("word") || m.includes("officedocument")) return "Word";
  if(m.startsWith("image/")) return "Image";
  return m;
}

async function refreshFiles(){
  try{
    const all = await idbGetAll();
    all.sort((a,b)=> (b.ts||0)-(a.ts||0));
    FILES.list = all;
    $("filesCount").textContent = `${all.length} ملفات`;
    renderFilesList();
  }catch(e){
    console.warn(e);
  }
}
function renderFilesList(){
  const box = $("filesList");
  if(!box) return;
  if(!FILES.list.length){
    box.innerHTML = '<div class="muted">لا توجد ملفات بعد.</div>';
    return;
  }
  box.innerHTML = "";
  FILES.list.forEach(f=>{
    const row = document.createElement("div");
    row.className = "row";
    row.style.gap = "10px";
    row.style.flexWrap = "wrap";
    row.style.marginBottom = "8px";
    row.innerHTML = `
      <div class="pill">${mimeLabel(f.type)} • ${fmtBytes(f.size)} • ${new Date(f.ts).toLocaleString()}</div>
      <div style="flex:1;min-width:220px">${escapeHtml(f.name)}</div>
      <button class="btn" data-act="open" data-id="${f.id}">فتح</button>
      <button class="btn" data-act="preview" data-id="${f.id}">معاينة</button>
      <button class="btn" data-act="del" data-id="${f.id}">حذف</button>
    `;
    box.appendChild(row);
  });

  box.querySelectorAll("button").forEach(btn=>{
    btn.onclick = async ()=>{
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-act");
      const f = FILES.list.find(x=>x.id===id);
      if(!f) return;
      if(act==="del"){
        await idbDelete(id);
        if(FILES.activeId===id) clearPreview();
        await refreshFiles();
      }else if(act==="open"){
        // open as blob URL
        const url = URL.createObjectURL(f.blob);
        window.open(url, "_blank", "noopener");
        setTimeout(()=>URL.revokeObjectURL(url), 60000);
      }else if(act==="preview"){
        showPreview(f);
      }
    };
  });
}

function clearPreview(){
  FILES.activeId = null;
  $("filesPreviewMeta").textContent = "—";
  $("filesPreview").innerHTML = "";
  $("filesExtractedText").value = "";
  $("filesExtractBtn").disabled = true;
  $("filesOCRBtn").disabled = true;
  $("filesAskAIBtn").disabled = true;
  $("filesCopyTextBtn").disabled = true;
}

function showPreview(f){
  FILES.activeId = f.id;
  $("filesPreviewMeta").textContent = `${f.name} • ${mimeLabel(f.type)} • ${fmtBytes(f.size)}`;
  const pv = $("filesPreview");
  pv.innerHTML = "";
  if(f.type && f.type.startsWith("image/")){
    const img = document.createElement("img");
    img.src = URL.createObjectURL(f.blob);
    img.style.maxWidth = "100%";
    img.style.borderRadius = "12px";
    pv.appendChild(img);
  }else{
    pv.innerHTML = `<div class="muted">المعاينة المباشرة لهذا النوع غير متاحة هنا. اضغط "فتح" لعرضه في تبويب جديد.</div>`;
  }
  // enable actions
  $("filesExtractBtn").disabled = false;
  $("filesOCRBtn").disabled = false;
  $("filesAskAIBtn").disabled = false;
  $("filesCopyTextBtn").disabled = false;
  $("filesExtractedText").value = "";
}

async function addPickedFiles(){
  const inp = $("filePicker");
  if(!inp || !inp.files || !inp.files.length) { toast("اختر ملفات أولاً"); return; }
  const files = Array.from(inp.files);
  for(const f of files){
    const id = "F-" + Math.random().toString(16).slice(2) + "-" + Date.now();
    const blob = f.slice(0, f.size, f.type || "application/octet-stream");
    await idbPut({ id, name: f.name, type: f.type, size: f.size, ts: Date.now(), blob });
  }
  inp.value = "";
  toast("تمت إضافة الملفات");
  await refreshFiles();
}

function exportFilesMeta(){
  const meta = FILES.list.map(f=>({id:f.id,name:f.name,type:f.type,size:f.size,ts:f.ts}));
  const blob = new Blob([JSON.stringify(meta, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "student_files_meta.json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 2000);
}

function naiveExtractText(f){
  // Best-effort extraction:
  // - text/* : direct
  // - PDF    : via PDF.js (if loaded)
  // - DOCX   : via Mammoth (if loaded)
  // Notes: legacy .doc not supported (needs server/lib)
  if(f.type && f.type.startsWith("text/")){
    return f.blob.text();
  }
  // PDF
  if((f.type && f.type.includes("pdf")) || (f.name||"").toLowerCase().endsWith(".pdf")){
    if(!window.pdfjsLib){
      return Promise.resolve("لا يمكن استخراج نص PDF لأن مكتبة PDF.js لم تُحمّل. تأكد من اتصال الإنترنت أو افتح الملف وانسخ الجزء المهم هنا.");
    }
    return new Promise(async (resolve)=>{
      try{
        const ab = await f.blob.arrayBuffer();
        const loadingTask = window.pdfjsLib.getDocument({data: ab});
        const pdf = await loadingTask.promise;
        let out = [];
        const maxPages = Math.min(pdf.numPages, 40); // limit for speed
        for(let p=1; p<=maxPages; p++){
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          const strings = content.items.map(it=>it.str).filter(Boolean);
          const pageText = strings.join(" ");
          if(pageText.trim()) out.push(`(صفحة ${p}) ` + pageText.trim());
        }
        if(pdf.numPages > maxPages){
          out.push(`\n[ملاحظة] تم استخراج أول ${maxPages} صفحة فقط من أصل ${pdf.numPages} لتحسين السرعة.`);
        }
        resolve(out.join("\n\n") || "لم يتم العثور على نص واضح داخل PDF (قد يكون PDF صورة).");
      }catch(e){
        resolve("فشل استخراج نص PDF: " + (e?.message||e));
      }
    });
  }
  // DOCX
  if((f.type && (f.type.includes("officedocument.wordprocessingml.document") || f.type.includes("msword"))) || (f.name||"").toLowerCase().endsWith(".docx")){
    if(!window.mammoth){
      return Promise.resolve("لا يمكن استخراج نص Word لأن مكتبة Mammoth لم تُحمّل. تأكد من اتصال الإنترنت أو افتح الملف وانسخ النص هنا.");
    }
    return new Promise(async (resolve)=>{
      try{
        const ab = await f.blob.arrayBuffer();
        const res = await window.mammoth.extractRawText({arrayBuffer: ab});
        resolve((res.value||"").trim() || "لم يتم استخراج نص من ملف Word.");
      }catch(e){
        resolve("فشل استخراج نص Word: " + (e?.message||e));
      }
    });
  }
  // Images: no OCR here
  return Promise.resolve("هذا النوع لا يدعم استخراج النص تلقائيًا. إذا كان الملف صورة/سكان، اكتب السؤال أو انسخ النص يدويًا هنا، أو اسأل الذكاء الصناعي مع وصف واضح.");
}

async function extractActiveText(){
  const id = FILES.activeId;
  const f = FILES.list.find(x=>x.id===id);
  if(!f) return;
  const txt = await naiveExtractText(f);
  $("filesExtractedText").value = txt;
  toast("تم تجهيز النص");
}

async function askAIAboutActive(){
  const id = FILES.activeId;
  const f = FILES.list.find(x=>x.id===id);
  if(!f) return;
  const cfg = getAI?.() || {};
  if(!cfg || !cfg.key || !cfg.provider || cfg.provider==="none"){
    toast("فعّل الذكاء الصناعي من تبويب (ذكاء صناعي) أولاً");
    return;
  }
  const pasted = ($("filesExtractedText").value||"").trim();
  const prompt = `الملف: ${f.name}\nالنوع: ${mimeLabel(f.type)}\nالحجم: ${fmtBytes(f.size)}\n\nالنص/المحتوى المتاح:\n${pasted||"(لم يتم استخراج نص)"}\n\nسؤال الطالب: اشرح هذا المحتوى كمدرس كيمياء للسادس العلمي وركز على الحسابات والتحويلات.`;
  $("filesAskAIBtn").textContent = "جارٍ...";
  try{
    const ans = await aiAsk(prompt, "أنت مدرس كيمياء للسادس العلمي العراقي. اشرح بتفصيل دقيق وبأسلوب واضح وسريع الفهم. عند وجود مسائل حسابية اذكر خطوات الحل والتحويلات والوحدات.");
    $("filesExtractedText").value = ans;
    toast("تمت الإجابة");
  }catch(e){
    toast(String(e.message||e));
  }finally{
    $("filesAskAIBtn").textContent = "اسأل الذكاء الصناعي عن الملف";
  }
}

function copyExtracted(){
  const t = $("filesExtractedText").value || "";
  navigator.clipboard?.writeText(t);
  toast("تم النسخ");
}

function initFilesView(){
  if(!$("filesAddBtn")) return;
  $("filesAddBtn").onclick = addPickedFiles;
  $("filesClearBtn").onclick = async ()=>{ await idbClear(); clearPreview(); await refreshFiles(); toast("تم مسح الكل"); };
  $("filesExportMetaBtn").onclick = exportFilesMeta;
  $("filesExtractBtn").onclick = extractActiveText;
  $("filesOCRBtn").onclick = ocrActiveFile;
  $("ocrAllBtn").onclick = async ()=>{
    const id = FILES.activeId;
    const f = FILES.list.find(x=>x.id===id);
    if(!f){ toast("اختر ملف أولاً"); return; }
    const isPdf = (f.type && f.type.includes("pdf")) || (f.name||"").toLowerCase().endsWith(".pdf");
    if(!isPdf){ toast("زر (OCR كل الصفحات) للـPDF فقط"); return; }
    if(!window.pdfjsLib){ toast("PDF.js غير محمّل. تأكد من اتصال الإنترنت."); return; }
    try{
      const ab = await f.blob.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({data: ab}).promise;
      document.getElementById("ocrFrom").value = 1;
      document.getElementById("ocrTo").value = pdf.numPages;
      toast("تم ضبط الصفحات: 1 إلى " + pdf.numPages);
      await ocrActiveFile();
    }catch(e){ toast(String(e.message||e)); }
  };
  $("filesAskAIBtn").onclick = askAIAboutActive;
  $("filesCopyTextBtn").onclick = copyExtracted;
  refreshFiles();
}
initFilesView();


// ============================
// OCR helpers (Tesseract.js) for images / scanned PDF pages
// ============================
async function ocrImageBlob(blob, lang){
  if(!window.Tesseract){
    throw new Error("مكتبة OCR غير متاحة. تأكد من اتصال الإنترنت.");
  }
  const L = lang || "ara+eng";
  const worker = await window.Tesseract.createWorker(L);
  // Mild settings for Arabic+English
  try{
    await worker.setParameters({
      preserve_interword_spaces: "1"
    });
  }catch(e){}
  const { data } = await worker.recognize(blob);
  await worker.terminate();
  return (data && data.text ? data.text : "").trim();
}

async function renderPdfPageToPngBlob(pdf, pageNum){
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1.8 });
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport }).promise;
  return new Promise((resolve)=> canvas.toBlob(resolve, "image/png", 0.95));
}

async function ocrActiveFile(){
  const id = FILES.activeId;
  const f = FILES.list.find(x=>x.id===id);
  if(!f) return;

  const wrap = document.getElementById("ocrProgressWrap");
  const bar = document.getElementById("ocrProgressBar");
  const txt = document.getElementById("ocrProgressText");
  function prog(pct, label){
    if(wrap){ wrap.classList.remove("hidden"); }
    if(bar){ bar.style.width = Math.max(0, Math.min(100, pct)) + "%"; }
    if(txt){ txt.textContent = label || ""; }
  }
  function endProg(){
    if(wrap){ setTimeout(()=>wrap.classList.add("hidden"), 1200); }
    if(bar){ bar.style.width = "0%"; }
    if(txt){ txt.textContent = "—"; }
  }

  $("filesOCRBtn").textContent = "OCR جارٍ...";
  try{
    const lang = (document.getElementById("ocrLang")?.value || "ara+eng").trim() || "ara+eng";

    // Images: direct OCR
    if(f.type && f.type.startsWith("image/")){
      prog(5, "OCR للصورة...");
      const out = await ocrImageBlob(f.blob, lang);
      $("filesExtractedText").value = out || "لم يتم استخراج نص واضح من الصورة.";
      prog(100, "اكتمل OCR");
      toast("تم OCR للصورة");
      return;
    }

    // PDF: OCR for range
    if((f.type && f.type.includes("pdf")) || (f.name||"").toLowerCase().endsWith(".pdf")){
      if(!window.pdfjsLib){
        throw new Error("PDF.js غير محمّل. تأكد من اتصال الإنترنت.");
      }
      const ab = await f.blob.arrayBuffer();
      prog(5, "تحميل PDF...");
      const pdf = await window.pdfjsLib.getDocument({data: ab}).promise;

      let from = parseInt(document.getElementById("ocrFrom")?.value || "1", 10);
      let to = parseInt(document.getElementById("ocrTo")?.value || "3", 10);
      if(!from || from < 1) from = 1;
      if(!to || to < 1) to = Math.min(3, pdf.numPages);
      if(from > pdf.numPages) from = pdf.numPages;
      if(to > pdf.numPages) to = pdf.numPages;
      if(to < from){ const tmp=from; from=to; to=tmp; }

      const total = (to - from + 1);
      let out = [];
      for(let i=0; i<total; i++){
        const p = from + i;
        const pct = 10 + Math.round((i/Math.max(1,total))*80);
        prog(pct, `OCR صفحة ${p}/${pdf.numPages}...`);
        const imgBlob = await renderPdfPageToPngBlob(pdf, p);
        const pageTxt = await ocrImageBlob(imgBlob, lang);
        if(pageTxt && pageTxt.trim()){
          out.push(`(صفحة ${p})
` + pageTxt.trim());
        }
      }
      prog(95, "تجهيز النص...");
      $("filesExtractedText").value = out.join("

") || "لم يتم استخراج نص واضح من PDF عبر OCR.";
      prog(100, "اكتمل OCR");
      toast(`تم OCR للـPDF (صفحات ${from}-${to})`);
      return;
    }

    toast("OCR متاح للصور أو PDF فقط.");
  }catch(e){
    toast(String(e.message||e));
  }finally{
    $("filesOCRBtn").textContent = "OCR للصورة/السكان";
    endProg();
  }
}


// Guide (i18n)
try{
  i18n.ar.guide = {
    title:"دليل استخدام المنصّة",
    intro:"هذا الدليل يشرح كل أقسام المنصّة خطوة بخطوة. المنصّة تعمل على الكمبيوتر والموبايل. أغلب البيانات تُحفظ محليًا على جهاز الطالب.",
    start:"1) البدء السريع",
    start_body:"",
    book:"2) قسم أسئلة الكتاب (MCQ)",
    practice:"3) تمارين تفاعلية",
    weekly:"4) الاختبارات الأسبوعية",
    files:"5) ملفات الطالب (PDF/Word/صور + OCR)",
    ai:"6) الذكاء الصناعي (اختياري – كل طالب بمفتاحه)",
    troubleshoot:"7) حل المشاكل الشائعة",
    data:"8) أين تُحفظ البيانات؟"
  };
  i18n.en.guide = {
    title:"How to use the platform",
    intro:"This guide explains every section step by step. Works on mobile and desktop. Most data is stored locally on the student's device.",
    start:"1) Quick start",
    start_body:"",
    book:"2) Book questions (MCQ)",
    practice:"3) Interactive practice",
    weekly:"4) Weekly quizzes",
    files:"5) Student files (PDF/Word/Images + OCR)",
    ai:"6) Optional AI (student provides key)",
    troubleshoot:"7) Troubleshooting",
    data:"8) Where is data stored?"
  };
}catch(e){}

function getStudentLabel(){
  try{
    const lic=load(LIC,null);
    const sub = (lic && lic.sub) ? lic.sub : "DEMO";
    return sub;
  }catch(e){ return "DEMO"; }
}
function updateWatermark(){
  const wm = document.getElementById("wm");
  if(!wm) return;
  const sub = getStudentLabel();
  const txt = `${sub} • ${gradeLabel(lang)} • AMMARNASIR+//i\\-CADEMY`;
  wm.setAttribute("data-text", txt);
}
function applyDeterrence(){
  // Light deterrence (no blur shield to avoid false locks)
  document.addEventListener("contextmenu", e=>e.preventDefault());
  document.addEventListener("copy", e=>{ e.preventDefault(); });
  document.addEventListener("cut", e=>{ e.preventDefault(); });
  document.addEventListener("paste", e=>{ e.preventDefault(); });
  document.addEventListener("keydown", (e)=>{
    const k = (e.key||"").toLowerCase();
    if((e.ctrlKey||e.metaKey) && (k==="p" || k==="s" || k==="c" || k==="x")){ e.preventDefault(); }
    if(k==="printscreen"){ e.preventDefault(); }
  }, true);
  window.addEventListener("beforeprint", (e)=>{ e.preventDefault(); });
}

// Lessons (i18n)
try{
  i18n.ar.lessons = {
    title:"شرح الفصول والمواضيع",
    pick:"اختر الفصل والموضوع",
    hint:"الشرح يعرض تدريجيًا مثل شرح المدرس. يمكنك إيقافه في أي لحظة وطرح سؤال داخل الدردشة.",
    speed:"سرعة الشرح",
    chat:"اسأل أثناء الشرح",
    chat_hint:"اكتب سؤالك وسيجيبك الذكاء الصناعي إذا أضفت مفتاحك من قسم “ذكاء صناعي”.",
    chat_note:"نصيحة: اسأل عن خطوة واحدة فقط، وسيعطيك جواب مختصر + مثال من الحياة اليومية."
  };
  i18n.en.lessons = {
    title:"Chapters & topics lessons",
    pick:"Pick a chapter and topic",
    hint:"The lesson appears gradually like a teacher explanation. Pause anytime and ask in chat.",
    speed:"Lesson speed",
    chat:"Ask during the lesson",
    chat_hint:"Type your question. AI answers if you added your key in the AI section.",
    chat_note:"Tip: ask one step at a time; you'll get a short answer + a daily-life example."
  };
}catch(e){}

async function aiChat(prompt, system){
  // Reuse existing AI config from the BYO-KEY section if available
  const cfg = load("ai_cfg", null) || load("AI_CFG", null) || load("aiConfig", null);
  if(!cfg || !cfg.provider || !cfg.apiKey) throw new Error("AI not configured");
  const provider = cfg.provider;
  if(provider!=="openai") throw new Error("Only OpenAI is enabled in this build");
  const key = cfg.apiKey;
  const model = cfg.model || "gpt-4o-mini";
  const url = (cfg.baseUrl || "https://api.openai.com/v1/chat/completions");
  const body = {
    model,
    messages: [
      {role:"system", content: system || "You are a helpful chemistry tutor."},
      {role:"user", content: prompt}
    ],
    temperature: 0.3
  };
  const r = await fetch(url, {method:"POST", headers:{
    "Content-Type":"application/json",
    "Authorization":"Bearer "+key
  }, body: JSON.stringify(body)});
  const j = await r.json();
  if(!r.ok) throw new Error(j.error?.message || "AI error");
  return j.choices?.[0]?.message?.content || "";
}

let lessonsSeed = null;
let lesTimer = null;
let lesPaused = false;
let lesBuffer = "";
let lesPos = 0;
let lesSpeed = 28;

function esc(s){ return String(s||"").replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }

function simpleDiagram(type, labels){
  // Very lightweight SVG diagrams (no external libs)
  const w=520,h=220;
  if(type==="flow"){
    const a=labels?.[0]||"Reactants", b=labels?.[1]||"Process", c=labels?.[2]||"Products";
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="220" role="img" aria-label="diagram">
      <defs>
        <linearGradient id="g" x1="0" x2="1">
          <stop offset="0" stop-color="rgba(34,197,94,.55)"/>
          <stop offset="1" stop-color="rgba(96,165,250,.55)"/>
        </linearGradient>
      </defs>
      <rect x="18" y="70" width="140" height="70" rx="14" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.18)"/>
      <rect x="190" y="70" width="140" height="70" rx="14" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.18)"/>
      <rect x="362" y="70" width="140" height="70" rx="14" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.18)"/>
      <path d="M160 105 L190 105" stroke="url(#g)" stroke-width="5" stroke-linecap="round"/>
      <path d="M332 105 L362 105" stroke="url(#g)" stroke-width="5" stroke-linecap="round"/>
      <polygon points="186,105 175,98 175,112" fill="rgba(96,165,250,.85)"/>
      <polygon points="358,105 347,98 347,112" fill="rgba(34,197,94,.85)"/>
      <text x="88" y="112" text-anchor="middle" fill="rgba(255,255,255,.92)" font-size="14" font-weight="700">${esc(a)}</text>
      <text x="260" y="112" text-anchor="middle" fill="rgba(255,255,255,.92)" font-size="14" font-weight="700">${esc(b)}</text>
      <text x="432" y="112" text-anchor="middle" fill="rgba(255,255,255,.92)" font-size="14" font-weight="700">${esc(c)}</text>
    </svg>`;
  }
  if(type==="mole"){
    const a=labels?.[0]||"n", b=labels?.[1]||"m", c=labels?.[2]||"M";
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="220">
      <circle cx="150" cy="110" r="62" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.18)"/>
      <circle cx="300" cy="110" r="62" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.18)"/>
      <circle cx="225" cy="55" r="62" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.18)"/>
      <text x="150" y="115" text-anchor="middle" fill="rgba(255,255,255,.92)" font-size="18" font-weight="900">${esc(a)}</text>
      <text x="300" y="115" text-anchor="middle" fill="rgba(255,255,255,.92)" font-size="18" font-weight="900">${esc(b)}</text>
      <text x="225" y="60" text-anchor="middle" fill="rgba(255,255,255,.92)" font-size="18" font-weight="900">${esc(c)}</text>
      <text x="225" y="200" text-anchor="middle" fill="rgba(229,231,235,.75)" font-size="13">m = n×M,  n = m/M</text>
    </svg>`;
  }
  return "";
}

async function loadLessonsSeed(){
  lessonsSeed = await fetch(dp("lessons_seed.json")).then(r=>r.json()).catch(()=>null);
}

function setLesStatus(t){ const el=$("lesStatus"); if(el) el.textContent=t; }
function setLesTitle(t){ const el=$("lesTopicTitle"); if(el) el.textContent=t; }

function stopLesson(){
  if(lesTimer){ clearInterval(lesTimer); lesTimer=null; }
}
function renderLessonTick(){
  if(lesPaused) return;
  const box=$("lesContent");
  if(!box) return;
  if(lesPos >= lesBuffer.length){ stopLesson(); setLesStatus(lang==="ar"?"اكتمل":"Done"); return; }
  const step = Math.max(1, Math.floor(lesSpeed/10));
  lesPos = Math.min(lesBuffer.length, lesPos + step);
  box.textContent = lesBuffer.slice(0, lesPos);
  box.scrollTop = box.scrollHeight;
}
function startTypewriter(text){
  stopLesson();
  lesBuffer = text || "";
  lesPos = 0;
  lesPaused = false;
  $("lesContent").textContent="";
  lesTimer = setInterval(renderLessonTick, 35);
}

function getSelectedLessonKey(){
  const ch = $("lesChapterSel")?.value;
  const tp = $("lesTopicSel")?.value;
  return {ch,tp};
}

function buildSeedLesson(ch, tp){
  const item = lessonsSeed?.items?.find(x=>x.chapter_code===ch && x.topic_code===tp);
  if(!item){
    const t = (lang==="ar"
      ? "هذا شرح تمهيدي. لإظهار شرح تفصيلي بالكامل اضغط (توليد شرح أقوى AI) بعد إضافة مفتاحك في قسم الذكاء الصناعي."
      : "This is a starter lesson. For a full detailed lesson, click (Generate stronger AI lesson) after adding your AI key.");
    return {title: (lang==="ar"?"موضوع":"Topic")+" "+tp, text:t, diagram:{type:"flow", labels:[lang==="ar"?"مفهوم":"Concept","شرح","نتيجة"]}};
  }
  return {
    title: (lang==="ar"?item.title_ar:item.title_en) || tp,
    text: (lang==="ar"?item.lesson_ar:item.lesson_en) || "",
    diagram: item.diagram || null
  };
}

function chatAdd(role, text){
  const log=$("lesChatLog"); if(!log) return;
  const bubble = document.createElement("div");
  bubble.className="card";
  bubble.style.margin="10px 0";
  bubble.innerHTML = `<div class="muted" style="margin-bottom:6px"><b>${role}</b></div><div style="white-space:pre-wrap;line-height:1.7">${esc(text)}</div>`;
  log.appendChild(bubble);
  log.scrollTop = log.scrollHeight;
}

async function askDuringLesson(){
  const q = ($("lesChatBox").value||"").trim();
  if(!q) return;
  $("lesChatBox").value="";
  chatAdd(lang==="ar"?"الطالب":"Student", q);
  const {ch,tp} = getSelectedLessonKey();
  const seed = buildSeedLesson(ch,tp);
  const context = seed.text ? seed.text.slice(0, 1800) : "";
  const sys = (lang==="ar"
    ? "أنت مدرس كيمياء للعمر 16+ في العراق. اشرح ببساطة وبدقة. استخدم أمثلة من الحياة اليومية. إذا السؤال حسابي: اكتب خطوات مرتبة ووحدات وتحويلات. لا تطوّل بلا داع."
    : "You are a chemistry teacher for 16+ students. Explain clearly and accurately. Use daily-life analogies. For calculations: show ordered steps with units and conversions.");
  const prompt = (lang==="ar"
    ? `الموضوع الحالي: ${seed.title}
ملخص الشرح الحالي:
${context}

سؤال الطالب: ${q}

جاوب:`
    : `Current topic: ${seed.title}
Lesson summary:
${context}

Student question: ${q}

Answer:`);
  try{
    $("lesAIState").textContent="AI: ...";
    const ans = await aiChat(prompt, sys);
    chatAdd("AI", ans);
    $("lesAIState").textContent="AI: ON";
  }catch(e){
    chatAdd("AI", (lang==="ar"?"لا يمكن استخدام الذكاء الصناعي الآن. تأكد من إضافة API Key في قسم “ذكاء صناعي”.
":"AI not available. Add your API key in the AI section.
") + (e.message||""));
    $("lesAIState").textContent="AI: OFF";
  }
}

async function generateStrongLesson(){
  const {ch,tp} = getSelectedLessonKey();
  const seed = buildSeedLesson(ch,tp);
  const sys = (lang==="ar"
    ? "أنت مدرس كيمياء محترف. اكتب شرحًا تفصيليًا جداً مناسب لعمر 16+ مع أمثلة من الحياة اليومية، ورسمة توضيحية بسيطة (اقترح نوع الرسم: flow أو mole). ثم أعطِ 3 أسئلة تدريبية قصيرة MCQ مع الإجابات."
    : "You are a professional chemistry teacher. Produce a very detailed lesson for 16+ with daily-life examples and a simple diagram suggestion (flow or mole). Then give 3 short MCQ practice questions with answers.");
  const bookCtx = findBookContext(seed.title, 4);
  const ctxBlock = bookCtx.snips.length ? (lang==="ar" ? ("\nمقتطفات من الكتاب (للرجوع):\n" + bookCtx.snips.map((s,i)=>`[ص${bookCtx.pages[i]}] ${s}`).join("\n\n"))
                                                     : ("\nText excerpts from the textbook:\n" + bookCtx.snips.map((s,i)=>`[p${bookCtx.pages[i]}] ${s}`).join("\n\n"))) : "";
  const prompt = (lang==="ar"
    ? `اكتب شرحًا تفصيليًا للموضوع: ${seed.title}.
${ctxBlock}

استخدم خطوات مرتبة، وركز على التحويلات والحسابات إن وجدت.
في النهاية اكتب: DIAGRAM=flow أو DIAGRAM=mole.
`
    : `Write a very detailed lesson for: ${seed.title}.
Use ordered steps, focus on unit conversions and calculations if any.
At the end write: DIAGRAM=flow or DIAGRAM=mole.
`);
  try{
    setLesStatus(lang==="ar"?"يتم توليد الشرح...":"Generating...");
    const ans = await aiChat(prompt, sys);
    // extract diagram tag
    let diagramType=null;
    const m = ans.match(/DIAGRAM\s*=\s*(flow|mole)/i);
    if(m) diagramType = m[1].toLowerCase();
    const clean = ans.replace(/DIAGRAM\s*=\s*(flow|mole)\s*/ig,"").trim();
    startTypewriter(clean);
    setLesTitle(seed.title);
    if(diagramType){
      $("lesDiagram").innerHTML = simpleDiagram(diagramType, diagramType==="mole"?["n","m","M"]:[lang==="ar"?"متفاعلات":"Reactants",lang==="ar"?"خطوات":"Steps",lang==="ar"?"ناتج":"Output"]);
    }else{
      $("lesDiagram").innerHTML = seed.diagram ? simpleDiagram(seed.diagram.type, seed.diagram.labels) : "";
    }
  }catch(e){
    setLesStatus(lang==="ar"?"فشل التوليد":"Failed");
    chatAdd("AI", (lang==="ar"?"لا يمكن توليد الشرح بدون مفتاح AI.":"Cannot generate without AI key.") + "
" + (e.message||""));
  }
}

function initLessons(){
  // speed
  if($("lesSpeed")){
    $("lesSpeed").oninput=e=>{ lesSpeed=parseInt(e.target.value); $("lesSpeedVal").textContent=lesSpeed; };
    $("lesSpeedVal").textContent=lesSpeed;
  }
  // Buttons
  if($("lesStartBtn")) $("lesStartBtn").onclick=()=>{
    const {ch,tp}=getSelectedLessonKey();
    const seed=buildSeedLesson(ch,tp);
    setLesTitle(seed.title);
    setLesStatus(lang==="ar"?"يشرح...":"Playing...");
    const bc = findBookContext(seed.title, 3);
    if($("lesBookRef")) $("lesBookRef").textContent = bc.pages && bc.pages.length ? (lang==="ar" ? ("مصادر من الكتاب: الصفحات " + bc.pages.join(", ")) : ("Book sources: pages " + bc.pages.join(", "))) : "";
    $("lesDiagram").innerHTML = seed.diagram ? simpleDiagram(seed.diagram.type, seed.diagram.labels) : "";
    startTypewriter(seed.text || "");
  };
  if($("lesPauseBtn")) $("lesPauseBtn").onclick=()=>{ lesPaused=true; setLesStatus(lang==="ar"?"متوقف مؤقتًا":"Paused"); };
  if($("lesResumeBtn")) $("lesResumeBtn").onclick=()=>{ lesPaused=false; setLesStatus(lang==="ar"?"يشرح...":"Playing..."); };
  if($("lesAskBtn")) $("lesAskBtn").onclick=askDuringLesson;
  if($("lesGenBtn")) $("lesGenBtn").onclick=generateStrongLesson;

  // Populate chapter/topic selectors from curriculum
  const chSel=$("lesChapterSel"), tpSel=$("lesTopicSel");
  if(chSel && curriculum){
    chSel.innerHTML = Object.keys(curriculum.chapters||{}).map(code=>{
      const ch=curriculum.chapters[code];
      const name = (lang==="ar"?ch.chapter_ar:ch.chapter_en) || code;
      return `<option value="${code}">${esc(name)}</option>`;
    }).join("");
    chSel.onchange=()=>fillTopics();
    fillTopics();
  }
  function fillTopics(){
    const ch=chSel.value;
    const topicsFile = curriculum.chapters[ch].topics_file;
    fetch(dp(topicsFile)).then(r=>r.text()).then(csv=>{
      const rows = csv.trim().split(/\r?\n/).slice(1).map(l=>l.split(","));
      // We store in CSV: chapter_code, chapter_ar, chapter_en, topic_code, topic_ar, topic_en, order_index
      const items=[];
      csv.trim().split(/\r?\n/).slice(1).forEach(line=>{
        const cols=line.split(",");
        const chapter_code=cols[0]; const topic_code=cols[3];
        const topic_ar=cols[4]; const topic_en=cols[5];
        if(chapter_code===ch) items.push({topic_code, topic_ar, topic_en});
      });
      tpSel.innerHTML = items.map(it=>`<option value="${esc(it.topic_code)}">${esc(lang==="ar"?it.topic_ar:it.topic_en)}</option>`).join("");
      tpSel.onchange=()=>{ const seed=buildSeedLesson(chSel.value,tpSel.value); setLesTitle(seed.title); };
      const seed=buildSeedLesson(chSel.value,tpSel.value); setLesTitle(seed.title);
    }).catch(()=>{ tpSel.innerHTML = `<option value="T1">T1</option>`; });
  }

  // Grade pill
  const gp = $("lessonsGradePill");
  if(gp) gp.textContent = gradeLabel(lang);
  // AI state
  try{
    const cfg = load("ai_cfg", null) || load("AI_CFG", null) || load("aiConfig", null);
    $("lesAIState").textContent = (cfg && cfg.apiKey) ? "AI: ON" : "AI: OFF";
  }catch(e){
    $("lesAIState").textContent="AI: OFF";
  }
}

function normText(s){
  return (s||"").toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g,"") // remove Arabic diacritics
    .replace(/[^\p{L}\p{N}\s]+/gu," ")
    .replace(/\s+/g," ").trim();
}
function tokenize(s){
  const t = normText(s).split(" ").filter(x=>x.length>1 && x!=="من" && x!=="الى" && x!=="على" && x!=="في" && x!=="the" && x!=="and");
  // unique
  return Array.from(new Set(t)).slice(0,18);
}
function scorePage(tokens, pageText){
  if(!pageText) return 0;
  const txt = normText(pageText);
  let sc=0;
  tokens.forEach(tok=>{
    if(txt.includes(tok)) sc += 3;
    // partial (prefix)
    if(tok.length>=5 && txt.includes(tok.slice(0,4))) sc += 1;
  });
  return sc;
}
function findBookContext(queryText, topK=3){
  if(!bookIndex || !bookIndex.pages) return {snips:[], pages:[]};
  const tokens = tokenize(queryText);
  if(!tokens.length) return {snips:[], pages:[]};
  const scored = bookIndex.pages.map(p=>({page:p.page, text:p.text, score: scorePage(tokens, p.text)}))
    .filter(x=>x.score>0)
    .sort((a,b)=>b.score-a.score)
    .slice(0, topK);
  const snips = scored.map(s=>{
    const t = (s.text||"");
    // create short snippet around first token match
    let pos=-1;
    for(const tok of tokens){ pos = normText(t).indexOf(tok); if(pos!=-1) break; }
    if(pos==-1) return t.slice(0, 900);
    const start = Math.max(0, pos-250);
    return t.slice(start, start+900);
  });
  return {snips, pages: scored.map(s=>s.page)};
}

function showFatal(err){
  const fb = document.getElementById("fatalBox");
  if(!fb) { console.error(err); return; }
  const langNow = (document.documentElement.lang==="ar") ? "ar" : "en";
  const title = (langNow==="ar") ? "المنصّة لم تكمل التحميل" : "App failed to load";
  const msg1 = (langNow==="ar")
    ? "السبب الغالب: ملفات /data لم تُرفع كاملة على GitHub أو تم اختيار مجلد Pages خطأ.\n\nتحقق من وجود هذا الملف على الرابط:\n" 
    : "Most common cause: /data files were not uploaded or GitHub Pages source folder is wrong.\n\nCheck this URL exists:\n";
  const base = location.origin + location.pathname.replace(/\/[^\/]*$/,'/');
  const want = base + (grade==="g6" ? "data/curriculum_plan_v1.json" : `data/${grade}/curriculum_plan_v1.json`);
  const msg2 = "\n\n" + want + "\n\n" + (langNow==="ar"
    ? "إذا فتحته وطلع 404 => ارفع مجلد data بالكامل (مع الملفات داخله) أو اجعل Pages من /(root) وليس /docs.\n\nتفاصيل الخطأ:\n"
    : "If it returns 404 => upload the full /data folder OR set Pages to /(root) not /docs.\n\nError details:\n");
  const details = (err && (err.stack||err.message)) ? (err.stack||err.message) : String(err);
  document.getElementById("fatalTitle").textContent = title;
  document.getElementById("fatalMsg").textContent = msg1 + msg2 + details;
  const btnR = document.getElementById("fatalReload");
  const btnC = document.getElementById("fatalCopy");
  const aData = document.getElementById("fatalOpenData");
  if(aData) aData.href = base + "data/";
  if(btnR) btnR.onclick = ()=>location.reload(true);
  if(btnC) btnC.onclick = async ()=>{
    try{ await navigator.clipboard.writeText(document.getElementById("fatalMsg").textContent); }catch(e){}
  };
  fb.classList.remove("hidden");
}
