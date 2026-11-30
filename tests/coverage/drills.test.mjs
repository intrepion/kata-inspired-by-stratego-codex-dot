import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drill} from '../../src/drills.js';
import {legalMoves,move,observe} from '../../src/engine.js';
test('all field drills keep a concealed opposing Crown and a legal starting move',()=>{
 for(const kind of ['sapper','shade','runner','defense']         ){
  const s=drill(kind);
  assert.equal(s.phase,'player');
  assert.equal(s.history.length,0);
  assert.match(s.log[0],new RegExp(kind));
  assert.ok(observe(s,'player').pieces.some(p=>p.side==='ai'&&p.pos===0&&p.rank===null));
  assert.ok(legalMoves(s,'player').length>0);
 }
});
test('Sapper and Shade drills allow their advertised attacks without mutating the starting formation',()=>{
 for(const kind of ['sapper','shade']         ){
  const before=drill(kind);
  const after=move(before,{from:6,to:7},'player');
  assert.equal(after.phase,'ai');
  assert.equal(after.pieces.find(p=>p.pos===7)?.side,'player');
  assert.equal(before.pieces.find(p=>p.pos===7)?.side,'ai');
  assert.match(after.log[0],/Attacker prevailed/);
 }
});
