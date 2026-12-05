const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.addEventListener=()=>{};
global.document={addEventListener(){},getElementById(){return null;}};
global.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
global.avatar=()=>'<span class="avatar"></span>';
const Pool=require('../dist/internPool.js');require('../dist/project.js');
const Career=require('../dist/career.js');global.Career=Career;
vm.runInThisContext(fs.readFileSync('dist/career-ui.js','utf8'));
const abilities=value=>Object.fromEntries(['product','ai','data','execution'].map(k=>[k,value]));
const candidate=value=>({archetype:{realAbilities:abilities(value)}});
test('four tiers have explicit order and match initial CA boundaries',()=>{
 assert.deepEqual(Object.values(Pool.RARITIES).map(r=>r.label),['金卡','紫卡','红卡','白卡']);
 for(const [score,id] of [[99,'gold'],[85,'gold'],[84,'purple'],[75,'purple'],[74,'red'],[60,'red'],[59,'white'],[20,'white']])assert.equal(Pool.rarityOf(candidate(score)).id,id);
 assert.equal(Pool.rarityOf({orgEmployee:{},...candidate(99)}),null);assert.equal(Pool.rarityOf({isPlayer:true,...candidate(99)}),null);assert.equal(Pool.rarityOf(null),null);
});
test('every generated and seed candidate has a persisted rarity; generation covers all company tiers',()=>{
 for(const company of Object.keys(Pool.COMPANY_TIERS)){
  const people=Pool.buildTalentPool(true,company);assert.equal(people.length,Pool.CANDIDATE_PORTRAIT_IDS.length);
  for(const p of people){assert.ok(Pool.RARITIES[p.rarity]);const copy={...p};delete copy.rarity;assert.equal(p.rarity,Pool.rarityOf(copy).id);}
 }
 for(const p of Pool.buildTalentPool(false))assert.ok(Pool.RARITIES[p.rarity]);
 const invalid={...candidate(65),rarity:'__proto__'};Pool.ensureRarity(invalid);assert.equal(invalid.rarity,'red');
});
test('upgrades cannot recolor a saved card, and rarity backfill uses the original snapshot',()=>{
 const p={...candidate(95),development:{initial:abilities(45),caps:abilities(99),xp:abilities(0),version:2,level:5,levelXp:12,totalXp:100,guidedDay:7,log:[{day:2,text:'历史升级'}]}};
 const before=JSON.stringify(p);assert.equal(Pool.rarityOf(p).id,'white');assert.equal(JSON.stringify(p),before,'view helper is read-only');
 Pool.ensureRarity(p);assert.equal(p.rarity,'white');const without={...p};delete without.rarity;assert.equal(JSON.stringify(without),before);
 p.archetype.realAbilities=abilities(99);Pool.ensureRarity(p);assert.equal(p.rarity,'white');
});
test('real old save migration preserves levels, abilities, caps, recruitment and daily limits, then remains idempotent',()=>{
 const people=Pool.buildTalentPool(),c=Career.init(people),p=people[0];p.development.initial=abilities(55);p.archetype.realAbilities=abilities(95);p.development.caps=abilities(99);p.development.guidedDay=c.day;
 for(const member of people)delete member.rarity;
 const snapshot=JSON.stringify(p),data={},storage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};Career.save(storage,1,{career:c},people);
 const loaded=Career.load(storage,1),lp=loaded.people[0];assert.equal(lp.rarity,'white');assert.ok(loaded.people.every(p=>Pool.RARITIES[p.rarity]));
 const copy={...lp};delete copy.rarity;assert.equal(JSON.stringify(copy),snapshot);
 const after=JSON.stringify(lp);Pool.ensureRarities(loaded.people);assert.equal(JSON.stringify(lp),after);
 Career.save(storage,1,loaded.state,loaded.people);const again=Career.load(storage,1);assert.equal(JSON.stringify(again.people[0]),after);
});
test('sealed backs hide rarity; revealed faces and summary show the saved quality',()=>{
 const people=Pool.buildTalentPool(),c=Career.init(people);global.people=people;
 const tiers=Object.values(Pool.RARITIES),ids=tiers.map((r,i)=>{people[i].rarity=r.id;people[i].revealed=true;return i;});
 global.state={career:c,recruitReveal:{channel:'hr',ids,index:0,intro:false,flipped:false}};
 let html='';global.modal=(a,b,d,options)=>html=options.customContent;
 for(const [i,r] of tiers.entries()){
  state.recruitReveal.index=i;state.recruitReveal.flipped=false;openRecruitmentReveal();
  assert.doesNotMatch(html,/data-rarity|talent-rarity-badge|稀有度：/,'sealed card and stage disclose no quality');
  assert.doesNotMatch(html,/recruit-card-identity/,'card back still hides personal details');
  state.recruitReveal.flipped=true;openRecruitmentReveal();assert.match(html,new RegExp(`class="recruit-flip-card single is-open"[^>]*data-rarity="${r.id}"`));assert.ok(html.includes(`aria-label="稀有度：${r.label}"`));
 }
 state.recruitReveal.index=ids.length;openRecruitmentReveal();for(const r of tiers)assert.match(html,new RegExp(`class="recruit-summary-card" data-rarity="${r.id}"`));
 const before=JSON.stringify(people);recruitmentSummary(people.slice(0,4));assert.equal(JSON.stringify(people),before,'rendering does not reroll rarity or stats');
 assert.equal(talentRarityAttrs({orgEmployee:{}}),'');assert.equal(talentRarityBadge({isPlayer:true}),'');
});
