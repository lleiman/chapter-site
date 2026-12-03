function core(){
  const match=(m,q,cat,access,lang,extra)=> (cat==="all"||cat===m.category)&&(access==="all"||(access==="unknown"?m.accessTags.length===0:m.accessTags.includes(access)))&&(!q||[m.name,m.maker,m.use,m.limits,m.license,m.access,...(extra||[])].join(" ").toLowerCase().includes(q.toLowerCase().trim()));
  const calc=(price,prob,mins,rate,qty,fixed)=>{const p=Number(prob)/100;if(!Number.isFinite(p)||p<=0||p>1)return null;const nums=[price,mins,rate,qty,fixed].map(Number);if(nums.some(v=>!Number.isFinite(v)||v<0)||nums[3]<=0||!Number.isInteger(nums[3]))return null;const [a,b,c,n,f]=nums;const g=a*n/p,l=b*c/60*n/p;return {attempts:n/p,generation:g,labor:l,fixed:f,total:g+l+f,unit:(g+l+f)/n,hours:b*n/p/60};};
  const screen=(m,available,floors)=>{if(!m.accessTags.includes("local")&&!m.accessTags.includes("self-host"))return "cloud";const lower=floors[m.id];if(!available||lower===undefined)return "unknown";return lower>=available?"insufficient":"test";};
  const csv=(rows)=>"\uFEFF"+rows.map(r=>r.map(v=>{let s=String(v??"");if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(",")).join("\r\n");
  return {match,calc,screen,csv};
}
(function app(){
const {match,calc,screen,csv}=core();
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=x=>{try{const u=new URL(x);return u.protocol==="https:"?u.href:"#";}catch{return "#";}};
const byId=new Map(models.map(m=>[m.id,m]));
const accessKeys={"free-api":"free","paid-cloud":"paid","open-weights":"open","local":"local","self-host":"host","unknown":"unknown"};
const key="leiman.research-kit.ai-index.v1";
const defaults={lang:"ru",tab:"catalog",q:"",cat:"all",access:"all",mode:"all",ram:16,tasks:["research","coding"],saved:[],notes:{},a:"astra62",b:"fable52",cost:[.15,30,2,20,100,0]};
let state={...defaults},storeOK=true;
try{const s=JSON.parse(localStorage.getItem(key)||"null");if(s&&typeof s==="object"){state={...defaults,...s};state.saved=Array.isArray(s.saved)?s.saved.filter(id=>byId.has(id)):[];state.tasks=Array.isArray(s.tasks)?s.tasks.filter(id=>tasks.some(t=>t[0]===id)):defaults.tasks;state.notes=s.notes&&typeof s.notes==="object"?s.notes:{};if(!Array.isArray(s.cost)||s.cost.length!==6)state.cost=defaults.cost;}}catch{storeOK=false}
const requestedLang=new URLSearchParams(location.search).get("lang");if(requestedLang==="ru"||requestedLang==="en")state.lang=requestedLang;
if(!dictionary[state.lang])state.lang="ru";
if(!["catalog","builder","compare","cost","saved","method"].includes(state.tab))state.tab="catalog";
if(!byId.has(state.a))state.a=defaults.a;if(!byId.has(state.b))state.b=defaults.b;
const t=k=>dictionary[state.lang][k]||k;
const localized=m=>state.lang==="ru"?[m.use,m.limits]:en[m.id]||[m.name,t("unverified")];
function persist(){try{localStorage.setItem(key,JSON.stringify(state));storeOK=true}catch{storeOK=false} $("storage").textContent=t(storeOK?"checked":"notsaved");}
function accessText(m){return m.accessTags.length?m.accessTags.map(k=>t(accessKeys[k]||"unknown")).join(" · "):t("unknown")}
function options(items,current){return items.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(l)+'</option>').join("")}
function modelOptions(current){return options(models.map(m=>[m.id,m.name]),current)}
function money(v){return new Intl.NumberFormat(state.lang==="ru"?"ru-RU":"en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(v)}
function num(v){return new Intl.NumberFormat(state.lang==="ru"?"ru-RU":"en-US",{maximumFractionDigits:2}).format(v)}
function noteMemory(m){const st=screen(m,Number(state.ram),memory);return (memory[m.id]!==undefined?esc(t("floor"))+": "+num(memory[m.id])+" GB · ":"")+esc(t(st==="unknown"?"memunknown":st));}
function license(m){if(!m.license)return t("unverified");return state.lang==="en"&&/[А-Яа-я]/.test(m.license)?t("unverified"):m.license}
function card(m,compact=false){const [use,limits]=localized(m),isSaved=state.saved.includes(m.id);return '<article class="model"><div class="meta">'+esc(t(m.category))+' / '+esc(m.maker)+'</div><h3>'+esc(m.name)+'</h3><div class="chips">'+esc(accessText(m))+'</div><p>'+esc(use)+'</p>'+(compact?'':'<details><summary>'+esc(t("details"))+'</summary><p><b>'+esc(t("limits"))+':</b> '+esc(limits)+'</p><p><b>'+esc(t("license"))+':</b> '+esc(license(m))+'</p><p class="meta">'+esc(m.verified||t("historical"))+'</p></details>')+'<div class="actions"><a href="'+esc(url(m.url))+'" target="_blank" rel="noopener noreferrer">'+esc(t("source"))+'</a><button class="small '+(isSaved?"secondary":"")+'" data-toggle="'+esc(m.id)+'">'+esc(t(isSaved?"remove":"add"))+'</button></div></article>'}
function filtered(){return models.filter(m=>match(m,state.q,state.cat,state.access,state.lang,en[m.id]));}
function renderCatalog(){const list=filtered();$("count").textContent=t("filter")+" "+list.length+" / "+models.length;$("grid").innerHTML=list.length?list.map(m=>card(m)).join(""):'<p class="empty">'+esc(t("no"))+'</p>'}
function renderBuilder(){const ram=Number(state.ram),mode=state.mode;
 $("taskList").innerHTML=tasks.map(([id,ru,eng])=>'<label class="task"><input type="checkbox" data-task="'+esc(id)+'" '+(state.tasks.includes(id)?"checked":"")+'><span>'+esc(state.lang==="ru"?ru:eng)+'</span></label>').join("");
 $("buildResults").innerHTML=state.tasks.length?state.tasks.map(id=>{
 const task=tasks.find(x=>x[0]===id);if(!task)return "";
 const candidateIds=[...new Set([...(routes[id]?.ids||[]),...task[3]])];
 const candidates=candidateIds.map(id=>byId.get(id)).filter(Boolean).filter(m=>(mode==="all"||m.accessTags.includes(mode))&&(mode!=="local"||screen(m,ram,memory)!=="insufficient"));
 return '<div class="group"><h3>'+esc(state.lang==="ru"?task[1]:task[2])+'</h3>'+(state.lang==="ru"&&routes[id]?'<p class="muted">'+esc(routes[id].note)+'</p>':'')+(candidates.length?'<div class="grid">'+candidates.map(m=>'<div>'+card(m,true)+(m.accessTags.includes("local")||m.accessTags.includes("self-host")?'<div class="memory">'+noteMemory(m)+'</div>':'')+'</div>').join("")+'</div>':'<p class="empty">'+esc(t("noRoute"))+'</p>')+'</div>';
 }).join(""):'<p class="empty">'+esc(t("empty"))+'</p>';
}
function renderCompare(){const a=byId.get(state.a),b=byId.get(state.b);$("compareGrid").innerHTML=[a,b].map(m=>{const [u,l]=localized(m);return '<article class="model"><div class="meta">'+esc(m.maker)+'</div><h3>'+esc(m.name)+'</h3><dl>'+[[t("use"),u],[t("limits"),l],[t("access"),accessText(m)],[t("license"),license(m)],[t("check"),m.verified||t("historical")]].map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join("")+'</dl><a target="_blank" rel="noopener noreferrer" href="'+esc(url(m.url))+'">'+esc(t("source"))+'</a></article>'}).join("")}
function renderSaved(){$("stackCount").textContent=state.saved.length;$("savedGrid").innerHTML=state.saved.length?state.saved.map(id=>'<div>'+card(byId.get(id))+'<label class="note">'+esc(t("notes"))+'<textarea data-note="'+esc(id)+'" rows="2">'+esc(state.notes[id]||"")+'</textarea></label></div>').join(""):'<p class="empty">'+esc(t("savedEmpty"))+'</p>'}
const costKeys=["price","prob","mins","rate","qty","fixed"];
function renderCost(){const r=calc(...state.cost);if(!r){$("costOut").innerHTML='<p class="empty">'+esc(t("bad"))+'</p>';return;}const vals=[["unit",money(r.unit)],["total",money(r.total)],["attempts",num(r.attempts)],["hours",num(r.hours)],["generation",money(r.generation)],["labor",money(r.labor)]];
 $("costOut").innerHTML='<div class="metrics">'+vals.map(([k,v])=>'<div><small>'+esc(t(k))+'</small><strong>'+esc(v)+'</strong></div>').join("")+'</div><div class="bar" aria-label="'+esc(t("total"))+'">'+[r.generation,r.labor,r.fixed].map((v,i)=>'<i class="seg'+i+'" style="width:'+(r.total?v/r.total*100:0)+'%"></i>').join("")+'</div><div class="legend"><span>'+esc(t("generation"))+'</span><span>'+esc(t("labor"))+'</span><span>'+esc(t("fixed"))+'</span></div>'}
function sync(){document.documentElement.lang=state.lang;document.title="AI Index / Research Kit · LEIMAN LAB";document.querySelectorAll("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));document.querySelectorAll("[data-placeholder]").forEach(el=>el.placeholder=t(el.dataset.placeholder));$("lang").value=state.lang;$("q").value=state.q;$("ram").value=state.ram;$("category").innerHTML=options(["all","text","research","image","video","audio"].map(k=>[k,t(k)]),state.cat);const accessOptions=[["all",t("all")],...Object.entries(accessKeys).map(([v,k])=>[v,t(k)])];$("access").innerHTML=options(accessOptions,state.access);$("mode").innerHTML=options(accessOptions.filter(([k])=>k!=="unknown"&&k!=="open-weights"),state.mode);$("a").innerHTML=modelOptions(state.a);$("b").innerHTML=modelOptions(state.b);$("costInputs").innerHTML=costKeys.map((k,i)=>'<label>'+esc(t(k))+'<input type="number" data-cost="'+i+'" min="'+(i===1||i===4?1:0)+'" '+(i===1?'max="100" ':'')+'step="'+(i===4?1:"any")+'" value="'+esc(state.cost[i])+'"></label>').join("");$("nRecords").textContent=models.length;$("nScenarios").textContent=tasks.length;$("articleLink").href="https://leimanlab.com/"+(state.lang==="en"?"en/":"")+"articles/ai-index-december-2026";renderCatalog();renderBuilder();renderCompare();renderSaved();renderCost();switchTab(state.tab,false);persist();}
function switchTab(tab,save=true){state.tab=tab;document.querySelectorAll("[data-panel]").forEach(el=>el.hidden=el.dataset.panel!==tab);document.querySelectorAll("[data-tab]").forEach(el=>{el.setAttribute("aria-selected",el.dataset.tab===tab?"true":"false");el.tabIndex=el.dataset.tab===tab?0:-1});if(save)persist()}
function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function exportRows(list,name){download(name,csv([["id","name","developer","category","access_tags","license","card_verified","source","use_case","limitations"],...list.map(m=>[m.id,m.name,m.maker,m.category,m.accessTags.join(";"),m.license||"",m.verified||"",m.url,...localized(m)])]),"text/csv;charset=utf-8")}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.tab){switchTab(b.dataset.tab);return}if(b.dataset.toggle){const id=b.dataset.toggle;state.saved=state.saved.includes(id)?state.saved.filter(x=>x!==id):[...state.saved,id];renderCatalog();renderBuilder();renderSaved();persist()}});
document.addEventListener("change",e=>{const x=e.target;if(x.dataset.task){state.tasks=x.checked?[...new Set([...state.tasks,x.dataset.task])]:state.tasks.filter(k=>k!==x.dataset.task);renderBuilder();persist()}});
$("lang").addEventListener("change",e=>{state.lang=e.target.value;sync()});
$("q").addEventListener("input",e=>{state.q=e.target.value;renderCatalog();persist()});
for(const [id,k,render] of [["category","cat",renderCatalog],["access","access",renderCatalog],["mode","mode",renderBuilder],["ram","ram",renderBuilder],["a","a",renderCompare],["b","b",renderCompare]])$(id).addEventListener("change",e=>{state[k]=e.target.value;render();persist()});
document.addEventListener("input",e=>{const x=e.target;if(x.dataset.cost!==undefined){state.cost[Number(x.dataset.cost)]=x.value;renderCost();persist()}if(x.dataset.note){state.notes[x.dataset.note]=x.value;persist()}});
$("export").onclick=()=>exportRows(filtered(),"ai-index-catalogue-2026-12.csv");$("stackCsv").onclick=()=>exportRows(state.saved.map(id=>byId.get(id)),"ai-index-stack.csv");$("stackJson").onclick=()=>download("ai-index-stack.json",JSON.stringify({schema:"leiman.research-kit.stack.v1",snapshot:"2026-12-03",version:"0.2",modelIds:state.saved,notes:state.notes,scenario:state.cost},null,2),"application/json");$("clear").onclick=()=>{if(confirm(t("clear")+"?")){state.saved=[];state.notes={};renderCatalog();renderBuilder();renderSaved();persist()}};$("print").onclick=()=>window.print();
$("reset").onclick=()=>{state.q="";state.cat="all";state.access="all";sync()};
$("tabs").addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;const bs=[...$("tabs").querySelectorAll("button")],i=bs.indexOf(document.activeElement);if(i<0)return;e.preventDefault();const next=e.key==="Home"?0:e.key==="End"?bs.length-1:(i+(e.key==="ArrowLeft"?-1:1)+bs.length)%bs.length;bs[next].focus();switchTab(bs[next].dataset.tab)});
if(location.protocol==="file:")$("downloadLink").hidden=true;
sync();
})();