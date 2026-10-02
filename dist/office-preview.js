/* Standalone, disposable MVP preview. It never writes a career save. */
(function(){
  window.officePreview=true;
  activeSlot=null;
  state=JSON.parse(JSON.stringify(initialState));
  people=InternPool.buildTalentPool();window.state=state;window.people=people;
  state.career=Career.init(people,{company:InternPool.COMPANY_TIERS.bigtech});state.page='office';state.lastGamePage='office';
  const demo=[85,119,51,46,25].map(id=>people.find(p=>p.portraitId===id));
  demo.forEach(p=>{if(p)p.state='已入职';});
  const demoFloor=3;
  Office.ensure(state.career,people);Office.assign(state.career,people,demoFloor,'A01','player');
  demo.forEach((p,i)=>{if(p)Office.assign(state.career,people,demoFloor,['A02','B01','C02','D03','D02'][i],'talent:'+p.id);});
  Office.assign(state.career,people,demoFloor,'E02','npc:executive');
  Office.assign(state.career,people,demoFloor,'F03','npc:boss');
  [['A03','npc:creative'],['B03','npc:dawn'],['C03','npc:ceo'],['D04','npc:entertainment'],['E03','npc:aiDirector'],['F04','npc:hr'],['G03','npc:rd']].forEach(([desk,ref])=>Office.assign(state.career,people,demoFloor,desk,ref));
  [['B02','npc:growth'],['C04','npc:legal'],['G04','npc:cloudProduct']].forEach(([desk,ref])=>Office.assign(state.career,people,demoFloor,desk,ref));
  [['E04','npc:cloud'],['F02','npc:industry']].forEach(([desk,ref])=>Office.assign(state.career,people,demoFloor,desk,ref));
  const staged=new Map();
  function memberRef(portraitId){
    const id=Number(portraitId),sprite=OfficeCharacters.catalog.get(id);
    if(!sprite)throw Error('未接入此人物图集：'+id);
    const person=people.find(p=>p.portraitId===id);
    if(person){person.state='已入职';return 'talent:'+person.id;}
    const npc=Office.roster(state.career,people).find(m=>m.ref.startsWith('npc:')&&m.person?.portraitId===id);
    if(npc)return npc.ref;
    if(!staged.has(id)){
      const nextId=Math.max(...people.map(p=>Number(p.id)||0))+1;
      const generated={id:nextId,name:sprite.name,portraitId:id,state:'已入职',role:'测试同事',skills:[]};
      people.push(generated);staged.set(id,generated);
    }
    return 'talent:'+staged.get(id).id;
  }
  window.OfficePreviewStage={
    characters:()=>[...OfficeCharacters.catalog.values()].map(({id,name,slug})=>({id,name,slug})).sort((a,b)=>a.id-b.id),
    pair(idA,idB){
      if(Number(idA)===Number(idB))throw Error('请选择两位不同的人物');
      OfficeActor.cancelInteraction();
      const refs=[memberRef(idA),memberRef(idB)];
      Office.ensure(state.career,people);
      for(const desk of ['A04','B04'])if(state.career.office.assignments[demoFloor+':'+desk])Office.unassign(state.career,people,demoFloor,desk);
      refs.forEach((ref,index)=>Office.assign(state.career,people,demoFloor,['A04','B04'][index],ref));
      render();return refs;
    }
  };
  render();
  const style=document.createElement('link');style.rel='stylesheet';style.href='office-behavior-test.css?v=1.0.0';document.head.append(style);
  const script=document.createElement('script');script.src='office-behavior-test.js?v=1.1.0';document.body.append(script);
})();
