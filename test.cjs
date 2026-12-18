"use strict";
const {parse,solve}=require("./solver");
const assert=require("node:assert/strict"), test=require("node:test");
const demo=["1200\n1200\n1200 350-850","698\n598\n358\n238\n238\n238","2"];
function validatePlan(d,p){
  const ids=new Set(), used=new Set();
  p.bins.forEach(b=>{
    const board=d.boards[b.board-1];
    assert.ok(board.spans.some(s=>s.start===b.start&&s.end===b.end));
    let pos=b.start;
    for(const c of b.cuts){
      assert.ok(!ids.has(c.id));
      ids.add(c.id);used.add(b.board);
      assert.ok(c.start>=pos);
      assert.equal(c.end-c.start,d.order[c.id-1].length);
      pos=c.end+d.kerf;
      assert.ok(pos<=b.end);
    }
  });
  assert.equal(ids.size,d.order.length);
  assert.equal(used.size,p.used);
}
test("sample fits all parts on two boards instead of three",()=>{
  const d=parse(...demo), o=solve(d);
  assert.equal(o.greedy.used,3);assert.equal(o.greedy.missing.length,0);
  assert.equal(o.status,"optimal");assert.equal(o.plan.used,2);validatePlan(d,o.plan);
});
test("separated clear spans count as one board",()=>{
  const d=parse("100 25-75","24\n24","1"),o=solve(d);
  assert.equal(o.status,"optimal");assert.equal(o.plan.used,1);
  assert.deepEqual(o.plan.bins.map(b=>b.cuts[0].start),[0,75]);validatePlan(d,o.plan);
});
test("does not join clear segments across a defect",()=>{
  assert.equal(solve(parse("100 40-60","78","0")).status,"impossible");
});
test("an exact-size span can fail when cut allowance is added",()=>{
  assert.equal(solve(parse("100","100","1")).status,"impossible");
  assert.equal(solve(parse("100","100","0")).status,"optimal");
});
test("reports budget exhaustion without claiming that a fallback is optimal",()=>{
  const d=parse(...demo),o=solve(d,0);
  assert.equal(o.status,"limit");assert.equal(o.plan.used,3);validatePlan(d,o.plan);
});
test("rejects fractional lengths, negative allowance, overlapping and out-of-bounds defects",()=>{
  for(const x of [["12.5","1","0"],["90","1","-1"],["90 8-22 11-32","1","0"],["90 80-100","1","0"]])
    assert.throws(()=>parse(...x),/whole number|overlapping/);
});
test("matches an independent exhaustive oracle on 250 seeded cases",()=>{
  let seed=299123;const n=x=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%x);
  function oracle(d){
    const spans=d.boards.flatMap(b=>b.spans.map(s=>({left:s.end-s.start,board:b.id})));
    let best=Infinity;const counts=new Array(d.boards.length+1).fill(0);
    function visit(i){
      if(i===d.order.length){best=Math.min(best,counts.filter(Boolean).length);return;}
      const need=d.order[i].length+d.kerf;
      for(const s of spans) if(s.left>=need){
        s.left-=need;counts[s.board]++;visit(i+1);counts[s.board]--;s.left+=need;
      }
    }
    visit(0);return best;
  }
  for(let i=0;i<250;i++){
    const stock=Array.from({length:1+n(4)},()=>{const len=12+n(17);return String(len)+(n(2)?" 5-8":"");}).join("\n");
    const parts=Array.from({length:1+n(6)},()=>1+n(19)).join("\n");
    const d=parse(stock,parts,String(n(3))), expected=oracle(d),actual=solve(d);
    if(expected===Infinity) assert.equal(actual.status,"impossible");
    else {assert.equal(actual.status,"optimal");assert.equal(actual.plan.used,expected);validatePlan(d,actual.plan);}
  }
});
