import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWardrobe, serializeWardrobe, planOutfit, MAX_PIECES } from "../src/lib/style/local-wardrobe.ts";
const piece = (id,category,occasion="everyday")=>({id,category,occasion,name:id,photo:"data:image/png;base64,AAAA"});
test("local wardrobe round-trips valid pieces, rejects duplicates and nonlocal photo URLs",()=>{
  const top=piece("top","top");
  assert.deepEqual(parseWardrobe(serializeWardrobe([top])),[top]);
  assert.deepEqual(parseWardrobe(JSON.stringify([top,top,{...top,id:"bad",photo:"https://other.test/a.png"}])),[top]);
  assert.deepEqual(parseWardrobe("{oops"),[]);
  assert.throws(()=>serializeWardrobe(Array.from({length:MAX_PIECES+1},(_,i)=>piece(String(i),"shoe"))));
});
test("planner favors chosen occasion, includes cool-weather layer, flags gaps",()=>{
  const plans=planOutfit([piece("t1","top"),piece("t2","top","work"),piece("b1","bottom")],"work","cool");
  assert.equal(plans[0].piece.id,"t2");
  assert.equal(plans[1].matchedOccasion,false);
  assert.deepEqual(plans.map(p=>p.category),["top","bottom","layer","shoe"]);
  assert.equal(plans[2].piece,undefined);
  assert.equal(planOutfit([],"evening","warm").length,3);
});
