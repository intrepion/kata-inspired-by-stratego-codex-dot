import {test} from 'node:test';
import assert from 'node:assert/strict';
test('field guide focus, confirmed setup replacement, drills, concession, and rematch preserve UI and saves',async()=>{
 let html='',active    ,saved='',scroll    ;
 let controls      =[];
 const handlers=new Map                      ();
 class Button{
  id       ;dataset                      ;guide        ;
  onclick                ;
  constructor(attrs       ){
   this.id=/\bid="([^"]+)"/.exec(attrs)?.[1]??'';
   this.dataset=Object.fromEntries([...attrs.matchAll(/data-(pos|drill)="([^"]+)"/g)].map(m=>[m[1],m[2]]));
   this.guide=this.id==='close'||!!this.dataset.drill;
  }
  focus(){active=this}
  closest(s       ){return s==='.guide'&&this.guide?this:null}
  getAttribute(s       ){return s==='data-pos'?this.dataset.pos??null:null}
 }
 const brand=new Button('');
 const app={
  set innerHTML(value       ){html=value;controls=[...value.matchAll(/<button\b([^>]*)>/g)].map(m=>new Button(m[1]))},
  querySelectorAll(q       ){
   if(q==='[data-pos]')return controls.filter(b=>'pos' in b.dataset);
   if(q==='[data-drill]')return controls.filter(b=>'drill' in b.dataset);
   if(q==='.guide button')return controls.filter(b=>b.guide);
   throw Error('Unexpected selector '+q);
  },
  querySelector(q       ){
   if(q==='.brand')return brand;
   if(q.startsWith('#'))return controls.find(b=>b.id===q.slice(1));
   const m=/^\[data-(pos|drill)="([^"]+)"\]$/.exec(q);
   if(m)return controls.find(b=>b.dataset[m[1]]===m[2]);
   throw Error('Unexpected selector '+q);
  },
 };
 Object.assign(globalThis,{document:{querySelector:()=>app,get activeElement(){return active},addEventListener:(k       ,f    )=>handlers.set(k,f)},localStorage:{getItem:()=>null,setItem(k       ,value       ){saved=value}},window:{scrollTo(v    ){scroll=v}}});
 await import('../../src/main.js');
 const click=(s       )=>{const node=app.querySelector(s);assert.ok(node?.onclick);node.onclick()};
 const key=(key       ,shiftKey=false)=>handlers.get('keydown') ({key,shiftKey,preventDefault(){}});
 assert.match(html,/DEPLOYMENT/);
 brand.onclick ({preventDefault(){}});assert.deepEqual(scroll,{top:0,behavior:"smooth"});
 click('#help');assert.equal(active.id,'close');
 key('Tab',true);assert.equal(active.dataset.drill,'defense');
 key('Tab');assert.equal(active.id,'close');
 key('Escape');assert.equal(active.id,'help');assert.doesNotMatch(html,/aria-modal="true"/);
 click('#start');assert.equal(JSON.parse(saved).phase,'player');
 click('#new');assert.equal(active.id,'replace');
 click('#back');assert.equal(JSON.parse(saved).phase,'player');
 click('#new');click('#replace');assert.equal(JSON.parse(saved).phase,'setup');
 click('#help');click('[data-drill="sapper"]');assert.match(html,/Field drill: sapper/);
 click('#concede');assert.equal(active.id,'yield');
 click('#keep');assert.equal(JSON.parse(saved).phase,'player');
 click('#concede');click('#yield');assert.equal(JSON.parse(saved).winner,'ai');
 click('#rematch');assert.equal(JSON.parse(saved).phase,'setup');
});
