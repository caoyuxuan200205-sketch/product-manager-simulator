const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root={Career:{clock:c=>c.clock}};
vm.runInNewContext(fs.readFileSync('dist/office-messages.js','utf8'),{window:root});
test('ordinary messages stagger deterministically and retain their delivery schedule',()=>{
 const c={day:1,clock:{minute:540},spine:{messages:[1,2,3].map(id=>({id,kind:'broadcast',read:false}))}};
 assert.equal(root.OfficeMessages.schedule(c),true);
 const slots=c.spine.messages.map(m=>m.officeNotice.minute);
 assert.ok(slots[0]>540&&slots[0]<=585);
 assert.ok(slots[1]-slots[0]>=30&&slots[2]-slots[1]>=30);
 const saved=JSON.stringify(c);c.clock.minute=800;
 assert.equal(root.OfficeMessages.schedule(c),false);
 assert.deepEqual(c.spine.messages.map(m=>m.officeNotice.minute),slots);
 const loaded=JSON.parse(saved);assert.equal(root.OfficeMessages.schedule(loaded),false);
});
test('decisions, alerts and reply receipts are immediate; read messages are not notified',()=>{
 const c={day:2,clock:{minute:900},spine:{messages:[{id:1,kind:'decision',resolved:null},{id:2,kind:'alert'},{id:3,subject:'回复：已确认'},{id:4,read:true}]}};
 root.OfficeMessages.schedule(c);
 assert.deepEqual(c.spine.messages.slice(0,3).map(m=>m.officeNotice.minute),[900,900,900]);
 assert.equal(c.spine.messages[3].officeNotice,undefined);
});
test('history exposes delivered records and keeps read-but-unanswered decisions in the office pending list',()=>{
 const c={spine:{messages:[{id:1,read:true},{id:2,read:false,officeNotice:{shown:true}},{id:3,read:false,officeNotice:{shown:false}},{id:4,kind:'decision',resolved:null,read:true},{id:5,kind:'decision',resolved:0,read:true}]}};
 assert.deepEqual(Array.from(root.OfficeMessages.history(c),m=>m.id),[1,2,4,5]);
 assert.deepEqual(Array.from(root.OfficeMessages.available(c),m=>m.id),[2,4]);
});
test('deliver one due message at a time, prioritise decisions and persist cooldown across reload and day changes',()=>{
 const c={day:2,clock:{minute:620},office:{},spine:{messages:[{id:1,kind:'broadcast',read:false,officeNotice:{day:2,minute:600,shown:false}},{id:2,kind:'decision',resolved:null,read:false,officeNotice:{day:2,minute:600,shown:false}},{id:3,kind:'alert',read:false,officeNotice:{day:2,minute:900,shown:false}}]}};
 assert.equal(root.OfficeMessages.nextDue(c).id,2);
 c.spine.messages[1].officeNotice.shown=true;c.office.messageDelivery={day:2,nextMinute:650};
 const loaded=JSON.parse(JSON.stringify(c));
 assert.equal(root.OfficeMessages.nextDue(loaded),null);
 loaded.clock.minute=650;assert.equal(root.OfficeMessages.nextDue(loaded).id,1);
 loaded.spine.messages[0].read=true;assert.equal(root.OfficeMessages.nextDue(loaded),null);
 loaded.day=3;loaded.clock.minute=540;assert.equal(root.OfficeMessages.nextDue(loaded).id,3);
});
