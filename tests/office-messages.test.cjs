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
