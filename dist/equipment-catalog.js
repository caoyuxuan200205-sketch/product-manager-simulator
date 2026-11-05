/* Static inventory definitions. Effects are applied by EquipmentSystem. */
(function(root){
  'use strict';
  const gear=(id,tier,slot,name,price,stats,effects,description)=>({id,tier,slot,name,price,stats,effects,description,kind:'equipment',icon:`assets/equipment/${id}.png`});
  const effect=(type,value,when='always',skill=null)=>({type,value,when,skill});
  const E=[
    gear('E101',1,'tool','需求卡片夹',350,{product:3,execution:1},[effect('speed',3,'primary','product')],'产品主权重任务效率 +3%'),
    gear('E102',1,'tool','便携测试机',420,{ai:3,execution:2},[effect('quality',1,'primary','ai')],'AI 主权重任务质量 +1'),
    gear('E103',1,'tool','数据记事板',450,{data:3,product:1},[effect('xp',5,'primary','data')],'数据主权重任务实践经验 +5%'),
    gear('E104',1,'accessory','工位计时器',380,{execution:2},[effect('speed',3,'first90')],'每天前 90 分钟工作效率 +3%'),
    gear('E105',1,'accessory','复盘徽章',460,{product:2},[effect('guidance',1)],'每天首次合法指导经验 +1'),
    gear('E106',1,'accessory','舒适护腕',520,{execution:2},[effect('fatigue',-1,'overtime')],'实际加班疲惫增长 −1／30 分钟'),
    gear('E201',2,'tool','用户访谈录音笔',980,{product:4,data:3},[effect('xp',8,'related',['product','data'])],'产品或数据相关任务实践经验 +8%'),
    gear('E202',2,'tool','原型速写板',1100,{product:4,execution:3},[effect('quality',2,'primary','product')],'产品主权重任务质量 +2'),
    gear('E203',2,'tool','自动化脚本包',1200,{ai:4,execution:3},[effect('speed',6,'primary','ai')],'AI 主权重任务效率 +6%'),
    gear('E204',2,'accessory','夜战腕表',900,{execution:3},[effect('overtime',6),effect('fatigue',1,'overtime')],'自主加班概率 +6 个百分点；实际加班疲惫额外 +1／30 分钟'),
    gear('E205',2,'accessory','心情温度计',1050,{product:2,data:2},[effect('fatigue',-1,'overtime'),effect('morningMorale',2)],'加班疲惫 −1／30 分钟；参与工作后的次日士气 +2'),
    gear('E206',2,'accessory','协作工牌',1150,{product:2,execution:2},[effect('speed',4,'team'),effect('quality',1,'team')],'两人及以上同任务时，本人效率 +4%、质量 +1'),
    gear('E301',3,'tool','智能调研台',2450,{product:5,data:4},[effect('speed',7,'related',['product','data']),effect('xp',8,'related',['product','data'])],'产品或数据相关任务效率 +7%、实践经验 +8%'),
    gear('E302',3,'tool','模型评测终端',2700,{ai:5,data:4},[effect('quality',3,'related',['ai','data']),effect('xp',5,'related',['ai','data'])],'AI 或数据相关任务质量 +3、实践经验 +5%'),
    gear('E303',3,'tool','发布检查台',2900,{execution:5,ai:4},[effect('quality',3,'primary','execution'),effect('speed',5,'primary','execution')],'执行主权重任务质量 +3、效率 +5%'),
    gear('E304',3,'accessory','弹性排期环',2250,{execution:4,product:2},[effect('overtime',6,'urgent'),effect('fatigue',-1,'overtime')],'临近截止时自主加班概率 +6 个百分点；加班疲惫 −1／30 分钟'),
    gear('E305',3,'accessory','伙伴联结章',2600,{product:3,data:3},[effect('quality',2,'team'),effect('guidance',3)],'多人任务质量 +2；合法指导经验 +3'),
    gear('E306',3,'accessory','专注灯牌',2850,{data:4,execution:2},[effect('speed',6,'first120'),effect('fatigue',-1,'overtime')],'每天前 120 分钟效率 +6%；加班疲惫 −1／30 分钟'),
    gear('E401',4,'tool','产品战略套件',5200,{product:6,data:5},[effect('quality',4,'related',['product','data']),effect('speed',7,'related',['product','data'])],'产品或数据相关任务质量 +4、效率 +7%'),
    gear('E402',4,'tool','算力实验工作站',5800,{ai:6,execution:5},[effect('xp',10,'related',['ai','execution']),effect('speed',8,'related',['ai','execution'])],'AI 或执行相关任务实践经验 +10%、效率 +8%'),
    gear('E403',4,'tool','交付指挥屏',6300,{execution:6,product:5},[effect('speed',9,'primary','execution'),effect('quality',3,'primary','execution')],'执行主权重任务效率 +9%、质量 +3'),
    gear('E404',4,'accessory','星火加班徽章',5000,{execution:5,ai:3},[effect('overtime',8),effect('fatigue',-2,'overtime')],'自主加班概率 +8 个百分点；加班疲惫 −2／30 分钟'),
    gear('E405',4,'accessory','稳态节奏胸针',5600,{product:4,execution:4},[effect('speed',5),effect('fatigue',-2,'overtime'),effect('morningMorale',2)],'有效工作效率 +5%；加班疲惫 −2／30 分钟；次日士气 +2'),
    gear('E406',4,'accessory','全域导师耳机',6800,{product:3,ai:3,data:3,execution:3},[effect('guidance',4),effect('xp',5)],'四项能力各 +3；指导经验 +4；实践经验 +5%')
  ];
  const item=(id,tier,name,price,family,mode,description,extra={})=>({id,tier,name,price,family,mode,description,kind:'item',icon:`assets/equipment/${id}.png`,...extra});
  const I=[
    item('I101',1,'热茶券',220,'recovery','instant','疲惫 −8，士气 +2',{burnout:-8,morale:2}),
    item('I102',1,'鼓励卡',260,'morale','instant','士气 +6，忠诚 +1',{morale:6,loyalty:1}),
    item('I103',1,'专注计时贴',320,'workSpeed','pending','下一次有效工作起，累计 60 分钟效率 +5%',{speed:5,workMinutes:60}),
    item('I104',1,'初级复盘便签',380,'guidance','pending','下一次合法指导经验 +3',{guidance:3}),
    item('I105',1,'缺陷清单',440,'workQuality','pending','下次 AI 或执行主权重任务，前 60 分钟质量 +2',{quality:2,workMinutes:60,skills:['ai','execution']}),
    item('I201',2,'关怀礼包',760,'recovery','instant','疲惫 −12，士气 +6，忠诚 +1',{burnout:-12,morale:6,loyalty:1}),
    item('I202',2,'访谈提纲',880,'workMixed','pending','产品或数据相关任务，前 90 分钟效率 +7%、实践经验 +4%',{speed:7,xp:4,workMinutes:90,skills:['product','data']}),
    item('I203',2,'协作节奏卡',950,'workSpeed','pending','指定多人任务，目标累计 90 分钟效率 +6%',{speed:6,workMinutes:90,team:true,taskTarget:true}),
    item('I204',2,'晚间营养包',900,'overtime','pending','当天自主加班概率 +6 个百分点；实际加班疲惫 −1／30 分钟',{overtime:6,fatigue:-1,sameDay:true}),
    item('I205',2,'成长复盘模板',1000,'guidance','pending','下一次合法指导经验 +6',{guidance:6}),
    item('I301',3,'专项训练名额',1800,'training','instant','自选一项能力，立即获得 12 经验',{xpFlat:12,focus:true}),
    item('I302',3,'质量评审板',2100,'workQuality','pending','指定任务接下来 90 分钟贡献质量 +4',{quality:4,workMinutes:90,taskTarget:true}),
    item('I303',3,'冲刺节奏卡',1900,'workSpeed','pending','下一次工作起累计 90 分钟效率 +10%，结束后疲惫 +4',{speed:10,workMinutes:90,finishBurnout:4}),
    item('I304',3,'阶段复盘包',2200,'projectReview','pending','指定项目正常结项后，目标额外获得 8 经验',{xpFlat:8,projectTarget:true}),
    item('I305',3,'夜间恢复计划',1700,'nightRecovery','pending','未来三天实际加班至少 30 分钟，次日疲惫 −18、士气 +4',{burnout:-18,morale:4}),
    item('I401',4,'资深教练课程',4800,'training','instant','自选一项能力，立即获得 20 经验',{xpFlat:20,focus:true}),
    item('I402',4,'跨域工作坊',5200,'training','instant','四项能力各获得 6 经验',{xpAll:6}),
    item('I403',4,'决策沙盘',5900,'workMixed','pending','指定任务接下来 90 分钟效率 +8%、贡献质量 +5',{speed:8,quality:5,workMinutes:90,taskTarget:true}),
    item('I404',4,'韧性周计划',4700,'resilience','instant','疲惫 −20、士气 +8；未来三天加班疲惫 −1／30 分钟',{burnout:-20,morale:8,fatigue:-1,days:3}),
    item('I405',4,'团队突破手册',6500,'projectReview','pending','指定项目正常结项后，至多三位参与者各获得 8 经验',{xpFlat:8,projectTarget:true,teamTargets:3}),
    item('M101',1,'基础校准片',350,'upgrade','upgrade','未强化装备升级至 +1；服务费 ¥120',{level:1,fee:120}),
    item('M201',2,'精密校准片',1200,'upgrade','upgrade','+1 的 II–IV 段位装备升级至 +2；服务费 ¥400',{level:2,fee:400}),
    item('M301',3,'旗舰校准核',3200,'upgrade','upgrade','+2 的 III–IV 段位装备升级至 +3；服务费 ¥1,200',{level:3,fee:1200}),
    item('M401',3,'能力刻印片',1600,'imprint','upgrade','指定一种有效能力 +2；服务费 ¥300',{imprint:'ability',fee:300}),
    item('M402',3,'协作镀层',1800,'imprint','upgrade','多人任务本人贡献质量 +1；服务费 ¥350',{imprint:'teamQuality',fee:350}),
    item('M403',4,'夜间缓冲模块',3500,'imprint','upgrade','配件加班概率 +2 个百分点、疲惫 −1／30 分钟；服务费 ¥600',{imprint:'night',fee:600,slot:'accessory'}),
    item('M404',4,'实践笔记芯片',3200,'imprint','upgrade','工具实践经验 +3%；服务费 ¥600',{imprint:'practice',fee:600,slot:'tool'})
  ];
  const all=[...E,...I],byId=Object.fromEntries(all.map(entry=>[entry.id,entry]));
  root.EquipmentCatalog={equipment:E,items:I,all,byId,get:id=>byId[id]||null,weeklyOffers:c=>root.EquipmentSystem?.weeklyOffers(c)||[]};
})(typeof window!=='undefined'?window:globalThis);
