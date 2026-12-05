// Reconstruct an already-started v1.1 save for compatibility assertions only.
module.exports=function legacy(m){
 const C=require('../dist/combat-catalog.js');delete m.manaVersion;delete m.manaRules;
 m.rulesVersion='combat-design-v1.1';
 m.skillBook=Object.fromEntries([...new Set(m.fighters.flatMap(f=>f.skills))].map(id=>[id,JSON.parse(JSON.stringify(C.cooldownSkills[id]))]));
 for(const f of m.fighters){delete f.mp;delete f.maxMp;delete f.mana;delete f.manaTurn;}
 return m;
};
