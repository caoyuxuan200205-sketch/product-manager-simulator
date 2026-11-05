/* Stable cosmetic IDs; old saves without an appearanceId keep their original portrait. */
(function(root){
 const male='assets/player-looks-male-v1.webp',female='assets/player-looks-female-v1.webp';
 const make=(gender,prefix,src,labels)=>labels.map((label,index)=>({id:`${prefix}-${String(index+1).padStart(2,'0')}`,gender,src,index,label,left:(index%3)*100,top:index<3?0:gender==='女'?47.8:50}));
 const catalog=[...make('男','male',male,['灰色西装','藏蓝衬衫','墨绿针织','浅蓝衬衫','卡其外套','赤陶开衫']),...make('女','female',female,['雾蓝西装','橄榄衬衫','暖棕开衫','藏蓝上衣','灰紫针织','浅褐外套'])];
 const list=gender=>catalog.filter(p=>p.gender===(gender==='女'?'女':'男'));
 const get=(id,gender)=>catalog.find(p=>p.id===id&&(!gender||p.gender===gender))||null;
 function ensure(s){
  s.appearanceByGender=s.appearanceByGender||{};
  const gender=s.gender==='女'?'女':'男';
  const look=get(s.appearanceId,gender)||get(s.appearanceByGender[gender],gender)||list(gender)[0];
  s.appearanceId=look.id;s.appearanceByGender[gender]=look.id;
  return look;
 }
 function cycle(s,direction){const look=ensure(s),options=list(s.gender);s.appearanceId=options[(look.index+(direction<0?-1:1)+options.length)%options.length].id;return ensure(s);}
 root.PlayerLooks={catalog,list,get,ensure,cycle};
})(window);
