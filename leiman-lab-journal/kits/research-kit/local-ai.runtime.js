(function localApp(){
const $=id=>document.getElementById(id);
const k="ll-local-ai-v1";
let state={lang:"ru",arch:"gpu",memory:8,reserve:2};
try{const v=JSON.parse(localStorage.getItem(k)||"null");if(v)state={...state,...v}}catch{}
const lang=new URLSearchParams(location.search).get("lang");if(labels[lang])state.lang=lang;if(!labels[state.lang])state.lang="ru";
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const t=i=>labels[state.lang][i];
const budget=()=>Math.max(0,Number(state.memory)-Number(state.reserve));
const status=(size)=>size>=budget()?11:9;
function render(){
document.documentElement.lang=state.lang;for(const el of document.querySelectorAll("[data-t]"))el.textContent=t(+el.dataset.t);
$("arch").innerHTML=["gpu","apple","cpu"].map((a,i)=>'<option value="'+a+'">'+esc(t(i+3))+'</option>').join("");$("arch").value=state.arch;$("lang").value=state.lang;$("memory").value=state.memory;$("reserve").value=state.reserve;
$("budget").textContent=budget().toFixed(1);
const fit=builds.filter(b=>b[1]<budget());const smallest=builds[0],basic=fit.find(b=>b[0]==="qwen3.5:4b")||fit[0]||smallest;const reasoning=[...fit].reverse().find(b=>!b[0].includes("0.8b")&&!b[0].includes("70b"))||basic;
const card=(title,model,status,note,link)=>'<article><small>'+esc(t(title))+'</small><h3>'+esc(model)+'</h3><b class="status s'+status+'">'+esc(t(status))+'</b>'+(note?'<p>'+esc(note)+'</p>':'')+'<a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">'+esc(t(14))+'</a></article>';
const row=(b)=>'<tr><td><a href="'+esc(b[2])+'" target="_blank" rel="noopener noreferrer">'+esc(b[0])+'</a></td><td>'+b[1].toFixed(1)+' GB</td><td class="s'+status(b[1])+'">'+esc(t(status(b[1])))+'</td></tr>';
const note=t(13)+": "+basic[1]+" GB";
$("cards").innerHTML=[
card(17,basic[0],status(basic[1]),note,basic[2]),
card(18,basic[0]+" + RAG",budget()>basic[1]?10:11,t(26),basic[2]),
card(19,reasoning[0],status(reasoning[1]),t(13)+": "+reasoning[1]+" GB · llama-bench",reasoning[2]),
card(20,"qwen3.5:4b",status(4),t(27),builds[1][2]),
card(21,"Stable Diffusion 1.5 / FLUX.1 Schnell",10,t(27),"https://huggingface.co/black-forest-labs/FLUX.1-schnell"),
card(22,"Whisper tiny / base",state.arch==="gpu"?(budget()>1?9:10):10,t(27),"https://github.com/openai/whisper"),
card(23,"Wan2.2 TI2V-5B",state.arch==="gpu"&&Number(state.memory)>=24?10:12,t(28),"https://github.com/Wan-Video/Wan2.2"),
card(24,"LLM + RAG + search + verification",10,t(26),"https://github.com/ggml-org/llama.cpp/tree/master/tools/llama-bench")
].join("");
$("rows").innerHTML=builds.map(row).join("");
try{localStorage.setItem(k,JSON.stringify(state))}catch{}
}
for(const id of ["lang","arch","memory","reserve"])$(id).addEventListener("change",e=>{let v=e.target.value;if(id==="memory"||id==="reserve"){v=Number(v);if(!Number.isFinite(v))v=0;v=Math.min(2048,Math.max(id==="memory"?1:0,v))}state[id]=v;render()});
$("export").onclick=()=>{const blob=new Blob([JSON.stringify({schema:"local-ai-profile-v0.1",date:"2026-12-03",...state,budget:budget(),builds:builds.map(b=>({tag:b[0],fileGB:b[1],status:t(status(b[1]))})),disclaimer:t(25)},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="local-ai-profile.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
if(location.protocol==="file:")$("download").hidden=true;
render();
})();