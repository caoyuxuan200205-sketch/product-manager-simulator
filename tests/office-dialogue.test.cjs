const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');

const source=fs.readFileSync(path.join(__dirname,'../dist/office-actor.js'),'utf8');
const marker='  const pairKey=';
assert.ok(source.includes(marker));
const context={OfficeWalk:{buildMap:()=>({})},Office:{DESKS:[]}};
context.window=context;
vm.runInNewContext(source.replace(marker,'  root.__dialogue={HALLWAY_LINES,AMBIENT_LINES,AMBIENT_ARGUE,AMBIENT_DRAMA};\n'+marker),context);
const {HALLWAY_LINES,AMBIENT_LINES,AMBIENT_ARGUE,AMBIENT_DRAMA}=context.__dialogue;

test('所有 NPC 双人剧本都有完整的多回合对白',()=>{
  const groups={hallway:HALLWAY_LINES,chat:AMBIENT_LINES.chat,guide:AMBIENT_LINES.guide,drink:AMBIENT_LINES.drink,argue:AMBIENT_ARGUE,
    fight:AMBIENT_DRAMA.fight.lines,romance:AMBIENT_DRAMA.romance.lines,affair:AMBIENT_DRAMA.affair.lines};
  for(const [kind,scripts] of Object.entries(groups)){
    assert.ok(scripts.length>=2,`${kind} 剧本太少`);
    for(const [index,rounds] of scripts.entries()){
      assert.ok(rounds.length>=2,`${kind} #${index+1} 只有一轮`);
      for(const [line,reply] of rounds){
        assert.ok(typeof line==='string'&&line.trim(),`${kind} #${index+1} 缺少第一人台词`);
        assert.ok(typeof reply==='string'&&reply.trim(),`${kind} #${index+1} 缺少第二人台词`);
      }
    }
  }
  assert.ok(AMBIENT_DRAMA.fight.lines.every(script=>script.length>=4));
  assert.ok(AMBIENT_DRAMA.romance.lines.every(script=>script.length>=4));
  assert.ok(AMBIENT_DRAMA.affair.lines.every(script=>script.length>=4));
});
