"use strict";
const by = id => document.getElementById(id);
const form = by("form");
function add(parent, tag, value, cls) {
  const e=document.createElement(tag);
  if (cls) e.className=cls;
  if (value!==undefined) e.textContent=value;
  parent.append(e); return e;
}
function mark(parent, start, end, length, cls) {
  const e=add(parent,"span",undefined,cls);
  e.style.left=(100*start/length)+"%";
  e.style.width=(100*(end-start)/length)+"%";
}
function panel(element, title, plan, data, fallback) {
  element.replaceChildren();
  add(element,"h3",title);
  if(!plan){add(element,"p",fallback);return;}
  add(element,"div",plan.used+" "+(plan.used===1?"board":"boards")+" used","metric");
  if(plan.missing.length) add(element,"p","Unplaced: "+plan.missing.map(i=>"#"+i).join(", "));
  for(const b of data.boards){
    const container=add(element,"div",undefined,"board");
    const cuts=plan.bins.filter(bin=>bin.board===b.id).flatMap(bin=>bin.cuts);
    add(container,"strong","Board "+b.id+" · "+b.length+" mm"+(!cuts.length?" · unused":""));
    const track=add(container,"div",undefined,"track");
    track.setAttribute("aria-hidden","true");
    for(const [a,z] of b.defects) mark(track,a,z,b.length,"defect");
    for(const c of cuts) mark(track,c.start,c.end,b.length,"cut");
    if(cuts.length) add(container,"p",cuts.map(c=>"#"+c.id+" "+c.start+"–"+c.end+" mm").join(" · "));
    if(b.defects.length) add(container,"p","Defects: "+b.defects.map(([a,z])=>a+"–"+z+" mm").join(" · "));
  }
}
let exportRows = [];
function compare() {
  try {
    const data=CutProof.parse(by("stock").value,by("order").value,by("kerf").value);
    const out=CutProof.solve(data);
    by("validation").hidden=true;
    by("results").hidden=false;
    const {status,greedy,plan,nodes,subsets}=out;
    const saved=plan ? greedy.used-plan.used : 0;
    by("verdict").textContent=status==="optimal" ?
      (greedy.missing.length?"All "+data.order.length+" parts fit":
       saved>0? saved+" "+(saved===1?"board":"boards")+" saved":
       "The quick plan is already optimal") :
      status==="limit"?"Search stopped before proving a result":"This order does not fit";
    by("proof").textContent=(status==="optimal"?"Minimum: "+plan.used+" "+(plan.used===1?"board":"boards")+". Smaller board counts were ruled out. ":
      status==="limit"?"Try fewer parts or boards. Any shown full plan is not proven optimal. ":
      "No complete placement fits within the clear spans and cut allowances. ")+
      subsets+" board sets checked · "+nodes+" search states visited.";
    panel(by("baseline"),"Quick plan · longest part first",greedy,data);
    panel(by("planner"),status==="optimal"?"Verified minimum":"Search result",plan,data,"No complete plan to export.");
    exportRows=plan?plan.bins.flatMap(b=>b.cuts.map(c=>[b.board,c.id,c.start,c.end,c.end+data.kerf])):[];
    by("csv").hidden=!exportRows.length;
  } catch(e) {
    by("results").hidden=true;
    by("validation").textContent=e.message;
    by("validation").hidden=false;exportRows=[];
  }
}
function sample(){
  by("stock").value="1200\n1200\n1200 350-850";
  by("order").value="698\n598\n358\n238\n238\n238";
  by("kerf").value="2";compare();
}
form.addEventListener("submit",e=>{e.preventDefault();compare();});
form.addEventListener("input",()=>{by("results").hidden=true;by("validation").hidden=true;exportRows=[];});
by("reset").addEventListener("click",sample);
by("csv").addEventListener("click",()=>{
  if(!exportRows.length)return;
  const rows=[["board","part","start_mm","end_mm","reserved_through_mm"],...exportRows];
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(",")).join("\r\n")+"\r\n"],{type:"text/csv"}));
  const a=document.createElement("a");a.href=url;a.download="cutproof-plan.csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
sample();
