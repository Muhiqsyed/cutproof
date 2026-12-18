(function (factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.CutProof = api;
})(function () {
  "use strict";
  const MAX = 12, BOARD_MAX = 8, LIMIT = 140000;
  function integer(x, min, max, label) {
    if (!Number.isSafeInteger(x) || x < min || x > max)
      throw new Error(label + " must be a whole number from " + min + " to " + max + ".");
    return x;
  }
  function parse(stockText, orderText, kerfText) {
    function lines(s) { return s.trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean); }
    function read(s, min, max, label) {
      if (!/^\d+$/.test(s)) throw new Error(label + " must be a whole number.");
      return integer(Number(s), min, max, label);
    }
    const boards = lines(stockText).map((line, i) => {
      const fields = line.split(/\s+/), label = "Board " + (i + 1);
      const length = read(fields.shift(), 1, 10000, label + " length");
      if (fields.length > 4) throw new Error("Use up to four defects per board.");
      const defects = fields.map(field => {
        const p = field.split("-");
        if (p.length !== 2) throw new Error("Use start-end for each defect.");
        const a = read(p[0], 0, length, "Defect start");
        return [a, read(p[1], a + 1, length, "Defect end")];
      }).sort((a,b) => a[0]-b[0]);
      const spans = []; let pos = 0;
      for (const [a,b] of defects) {
        if (a < pos) throw new Error(label + " has overlapping defects.");
        if (a > pos) spans.push({start:pos,end:a});
        pos = b;
      }
      if (pos < length) spans.push({start:pos,end:length});
      return {id:i+1,length,defects,spans};
    });
    const order = lines(orderText).map((line,i) => ({id:i+1,length:read(line,1,10000,"Part "+(i+1))}));
    integer(boards.length,1,BOARD_MAX,"Board count");
    integer(order.length,1,MAX,"Part count");
    return {boards,order,kerf:read(kerfText.trim(),0,20,"Cut allowance")};
  }
  function placements(data, chosen) {
    return chosen.flatMap(b => b.spans.map(s => ({board:b.id, start:s.start, end:s.end, remaining:s.end-s.start, cuts:[]})));
  }
  function place(bin, piece, kerf) {
    const start = bin.end-bin.remaining;
    bin.cuts.push({id:piece.id,start,end:start+piece.length});
    bin.remaining -= piece.length+kerf;
  }
  function packResult(bins, missing) {
    return {bins:bins.filter(b=>b.cuts.length),missing,used:new Set(bins.filter(b=>b.cuts.length).map(b=>b.board)).size};
  }
  function solve(data, limit=LIMIT) {
    const order = [...data.order].sort((a,b)=>b.length-a.length||a.id-b.id);
    const greedyBins = placements(data,data.boards), missing = [];
    for (const p of order) {
      const b = greedyBins.find(b=>b.remaining>=p.length+data.kerf);
      if (b) place(b,p,data.kerf); else missing.push(p.id);
    }
    const greedy = packResult(greedyBins,missing);
    let nodes=0, subsets=0;
    const total = order.reduce((a,p)=>a+p.length+data.kerf,0);
    const suffix = [total];
    for(const p of order) suffix.push(suffix.at(-1)-p.length-data.kerf);
    function search(bins) {
      const failed = new Set();
      function dfs(i) {
        if (++nodes>limit) return null;
        if (i===order.length) return true;
        const capacities = bins.map(b=>b.remaining).sort((a,b)=>a-b);
        const need = order[i].length+data.kerf;
        if (capacities.at(-1)<need || capacities.reduce((a,b)=>a+b,0)<suffix[i]) return false;
        const key = i+":"+capacities.join(",");
        if(failed.has(key)) return false;
        const tried=new Set();
        for(const b of bins) {
          if(b.remaining<need || tried.has(b.remaining)) continue;
          tried.add(b.remaining);
          place(b,order[i],data.kerf);
          const r=dfs(i+1);
          if(r===true) return true;
          b.cuts.pop(); b.remaining+=need;
          if(r===null) return null;
        }
        failed.add(key);
        return false;
      }
      return bins.length ? dfs(0) : false;
    }
    const upper = greedy.missing.length ? data.boards.length : greedy.used;
    for(let k=1;k<=upper;k++) {
      for(let mask=1;mask<(1<<data.boards.length);mask++){
        const chosen=data.boards.filter((_,i)=>mask&(1<<i));
        if(chosen.length!==k) continue;
        const bins=placements(data,chosen);
        subsets++;
        if(bins.reduce((a,b)=>a+b.remaining,0)<total) continue;
        const r=search(bins);
        if(r===null) return {status:"limit",greedy,plan:greedy.missing.length?null:greedy,nodes,subsets};
        if(r) return {status:"optimal",greedy,plan:packResult(bins,[]),nodes,subsets};
      }
    }
    return {status:"impossible",greedy,plan:null,nodes,subsets};
  }
  return {parse,solve};
});
