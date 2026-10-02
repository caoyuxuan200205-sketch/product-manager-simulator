/* Company organization model v2: business hierarchy and professional jobs are separate. */
(function(root){
  'use strict';
  const VERSION=2;
  const JOB_FAMILIES={
    product:{name:'产品',title:'产品经理',color:'#527da0'}, algorithm:{name:'算法',title:'算法工程师',color:'#695d9c'},
    frontend:{name:'前端/客户端',title:'前端工程师',color:'#477f8b'}, backend:{name:'后端',title:'后端工程师',color:'#3f6f85'},
    design:{name:'设计',title:'体验设计师',color:'#9b6a83'}, qa:{name:'测试与质量',title:'质量工程师',color:'#7f7355'},
    data:{name:'数据',title:'数据分析师',color:'#557b65'}, operations:{name:'运营',title:'产品运营',color:'#9a6d4d'}
  };
  const TYPE_NAMES={company:'集团/公司',businessGroup:'事业群',center:'共享中心',productLine:'产品线',studio:'工作室群',department:'产品部',team:'产品团队'};
  const NPCS={
    ceo:{name:'程川',title:'创始人 · CEO',portraitId:109,note:'负责公司方向与长期资源配置。'}, executive:{name:'沈悦',title:'智能产品事业群负责人',portraitId:94,note:'统筹产品方向、资源优先级与跨部门协作。'},
    boss:{name:'周砚',title:'新产品孵化组负责人',portraitId:116,note:'你的直属上级。关注产品价值、交付质量与团队成长。'}, rd:{name:'秦锋',title:'技术平台负责人',portraitId:111,note:'负责技术方案、工程质量与共享研发资源。'},
    hr:{name:'林悦',title:'HRBP · 人力资源',portraitId:110,note:'负责招聘协同、入职与人员发展。'}, growth:{name:'许知行',title:'增长体验团队负责人',portraitId:113,note:'关注用户行为、增长实验与使用体验。'},
    creative:{name:'陆清和',title:'创新业务团队负责人',portraitId:112,note:'负责新场景探索、概念验证与创意孵化。'}, enterprise:{name:'顾衡',title:'企业服务事业群负责人',portraitId:120,note:'关注客户价值、商业收入与可靠交付。'},
    content:{name:'苏闻',title:'内容与增长事业群负责人',portraitId:148,note:'负责内容生态、社区产品与用户增长。'}, entertainment:{name:'贺川',title:'互动娱乐事业群负责人',portraitId:122,note:'统筹游戏、电竞与互动内容业务。'},
    social:{name:'唐予安',title:'社交与内容事业群负责人',portraitId:123,note:'负责社交、视频和创作者生态。'}, cloud:{name:'梁叙',title:'云与企业服务事业群负责人',portraitId:124,note:'负责云平台、企业软件与行业解决方案。'},
    aiDirector:{name:'叶青岚',title:'AI 应用产品部负责人',portraitId:125,note:'负责 AI 原生应用的产品组合与资源分配。'}, assistant:{name:'宋屿',title:'AI 助手产品线负责人',portraitId:126,note:'负责效率工具、智能搜索与知识助手。'},
    creator:{name:'姜澄',title:'创作者工具产品线负责人',portraitId:127,note:'负责视频、图文与设计创作工具。'}, service:{name:'闻璟',title:'智慧服务产品线负责人',portraitId:128,note:'负责导览、教育、客服等行业场景。'},
    collaboration:{name:'邵远',title:'协同办公产品线负责人',portraitId:129,note:'负责组织协作和企业效率产品。'}, customer:{name:'方弈',title:'客户服务产品线负责人',portraitId:130,note:'负责客服与客户运营产品。'},
    platform:{name:'纪舟',title:'AI 与工程平台团队负责人',portraitId:131,note:'管理算法、前后端、质量与数据平台人才。'}, dawn:{name:'孟修远',title:'曙光工作室群负责人',portraitId:132,note:'负责大型互动产品研发。'},
    aurora:{name:'季宁',title:'极光工作室群负责人',portraitId:133,note:'负责创新玩法和年轻向产品。'}, video:{name:'许遥',title:'视频内容部负责人',portraitId:134,note:'负责视频产品与创作者体验。'},
    industry:{name:'韩知微',title:'行业解决方案部负责人',portraitId:135,note:'负责 AI 行业产品与方案交付。'}, terminal:{name:'林朔',title:'智能终端产品部负责人',portraitId:136,note:'负责端侧智能产品与多设备体验。'},
    corp:{name:'邱含章',title:'公司职能中心负责人',portraitId:137,note:'统筹财务、法务、品牌与组织支持。'},
    cloudProduct:{name:'杜景峰',title:'云平台产品部负责人',portraitId:121,note:'负责企业级云平台、开发者生态与高可用架构交付。'},
    socialProduct:{name:'温晴',title:'社交产品部负责人',portraitId:178,note:'负责即时通讯、兴趣社区与社交关系链产品。'},
    legal:{name:'任静',title:'法务与合规部负责人',portraitId:179,note:'统筹公司合规治理、知识产权、数据安全与公共事务。'}
  };
  const unit=(id,parentId,name,type,leaderRef,leaderTitle,about,extra={})=>({id,parentId,name,type,leaderRef,leaderTitle,about,...extra});
  const TEAM_NEEDS={incubator:['product','algorithm','frontend','backend','design','qa','data','operations'],platform:['algorithm','frontend','backend','qa','data'],growth:['product','design','data','operations'],creative:['product','algorithm','frontend','design','operations']};
  function startup(){return {companyLabel:'无界 AI 实验室',playerUnitId:'team-incubator',teamMap:{platform:'team-platform',growth:'team-growth',creative:'team-creative'},units:[
    unit('company',null,'无界 AI 实验室','company','npc:ceo','创始人 · CEO','探索 AI 原生产品，用小团队快速验证真实需求。'),
    unit('team-incubator','company','AI 产品团队','team','npc:boss','产品负责人','玩家所在的跨职能产品团队。',{requiredFamilies:TEAM_NEEDS.incubator,team:'player'}),
    unit('team-platform','company','技术研发团队','team','npc:rd','技术负责人','负责算法、应用开发和工程质量。',{requiredFamilies:TEAM_NEEDS.platform,team:'platform'}),
    unit('team-growth','company','增长运营团队','team','npc:growth','增长负责人','负责用户研究、数据分析与增长运营。',{requiredFamilies:TEAM_NEEDS.growth,team:'growth'}),
    unit('team-creative','company','创新探索团队','team','npc:creative','创新负责人','负责新方向探索与快速概念验证。',{requiredFamilies:TEAM_NEEDS.creative,team:'creative'}),
    unit('center-corporate','company','综合支持','center','npc:hr','HRBP','提供人事、财务与行政支持。')
  ]};}
  function unicorn(){return {companyLabel:'向光科技',playerUnitId:'team-incubator',teamMap:{platform:'team-platform',growth:'team-growth',creative:'team-creative'},units:[
    unit('company',null,'向光科技','company','npc:ceo','CEO','以用户价值和 AI 应用推动产品创新。'),
    unit('bg-smart','company','智能产品事业群','businessGroup','npc:executive','事业群负责人','把 AI 能力转化为用户可以直接使用的产品。'),
    unit('line-assistant','bg-smart','AI 助手产品线','productLine','npc:assistant','产品线负责人','效率工具、智能搜索与知识助手。'),
    unit('team-incubator','line-assistant','新产品孵化组','team','npc:boss','团队负责人','玩家所在团队，负责从定义问题到产品上线。',{requiredFamilies:TEAM_NEEDS.incubator,team:'player'}),
    unit('line-creator','bg-smart','创作者工具产品线','productLine','npc:creator','产品线负责人','视频、图文、设计与内容生成工具。'),
    unit('line-service','bg-smart','智慧服务产品线','productLine','npc:service','产品线负责人','AI 导览、教育、客服等垂直场景。'),
    unit('bg-enterprise','company','企业服务事业群','businessGroup','npc:enterprise','事业群负责人','面向企业客户，重视合同、稳定性与商业交付。'),
    unit('line-collaboration','bg-enterprise','协同办公产品线','productLine','npc:collaboration','产品线负责人','组织协作和企业效率工具。'),
    unit('line-customer','bg-enterprise','客户服务产品线','productLine','npc:customer','产品线负责人','客服与客户运营产品。'),
    unit('bg-content','company','内容与增长事业群','businessGroup','npc:content','事业群负责人','负责社区、内容生态和用户增长。'),
    unit('team-growth','bg-content','增长体验团队','team','npc:growth','团队负责人','通过研究、实验和数据改善用户体验。',{requiredFamilies:TEAM_NEEDS.growth,team:'growth'}),
    unit('team-creative','bg-content','内容创新团队','team','npc:creative','团队负责人','探索内容产品和创作者场景。',{requiredFamilies:TEAM_NEEDS.creative,team:'creative'}),
    unit('center-tech','company','技术平台中心','center','npc:rd','中心负责人','向各事业群提供算法、数据和工程能力。'),
    unit('team-platform','center-tech','AI 与工程平台团队','team','npc:platform','团队负责人','共享算法、前端、后端、质量与数据人才。',{requiredFamilies:TEAM_NEEDS.platform,team:'platform'}),
    unit('center-corporate','company','公司职能中心','center','npc:corp','中心负责人','负责组织、财务、法务与品牌。'),
    unit('team-hr','center-corporate','人力资源团队','team','npc:hr','HRBP','支持招聘、入职与人员发展。'),
    unit('team-legal','center-corporate','法务与合规团队','team','npc:legal','法务总监','负责公司知识产权、合同审查与合规治理。')
  ]};}
  function bigtech(){return {companyLabel:'星云集团',contextLabel:'星云集团 · AI 创新事业群',playerUnitId:'team-incubator',teamMap:{platform:'team-platform',growth:'team-growth',creative:'team-creative'},units:[
    unit('company',null,'星云集团','company','npc:ceo','集团 CEO','连接技术、内容与商业，建设多元数字产品。'),
    unit('bg-entertainment','company','互动娱乐事业群','businessGroup','npc:entertainment','事业群负责人','游戏、电竞与互动内容业务。'),
    unit('studio-dawn','bg-entertainment','曙光工作室群','studio','npc:dawn','工作室群负责人','大型互动产品和长期运营项目。'),
    unit('studio-aurora','bg-entertainment','极光工作室群','studio','npc:aurora','工作室群负责人','创新玩法和年轻向产品。'),
    unit('bg-social','company','社交与内容事业群','businessGroup','npc:social','事业群负责人','社交、视频和创作者生态。'),
    unit('dept-social','bg-social','社交产品部','department','npc:socialProduct','产品部负责人','负责社交关系、社区和内容分发。'),
    unit('team-growth','dept-social','增长体验团队','team','npc:growth','团队负责人','用户研究、推荐分析和增长实验。',{requiredFamilies:TEAM_NEEDS.growth,team:'growth'}),
    unit('dept-video','bg-social','视频内容部','department','npc:video','产品部负责人','负责视频工具、内容消费与创作者体验。'),
    unit('team-creative','dept-video','创作者创新团队','team','npc:creative','团队负责人','探索视频、内容和创作新场景。',{requiredFamilies:TEAM_NEEDS.creative,team:'creative'}),
    unit('bg-ai','company','AI 创新事业群','businessGroup','npc:executive','事业群负责人','负责 AI 原生产品、智能终端和行业应用。'),
    unit('dept-ai','bg-ai','AI 应用产品部','department','npc:aiDirector','产品部负责人','负责 AI 原生应用产品组合。'),
    unit('team-incubator','dept-ai','新产品孵化组','team','npc:boss','团队负责人','玩家所在团队，负责 AI 新产品从定义到上线。',{requiredFamilies:TEAM_NEEDS.incubator,team:'player'}),
    unit('dept-terminal','bg-ai','智能终端产品部','department','npc:terminal','产品部负责人','负责端侧智能与多设备体验。'),
    unit('dept-industry','bg-ai','行业解决方案部','department','npc:industry','产品部负责人','负责行业 AI 产品与方案交付。'),
    unit('bg-cloud','company','云与企业服务事业群','businessGroup','npc:cloud','事业群负责人','云平台、企业软件和行业服务。'),
    unit('dept-cloud','bg-cloud','云平台产品部','department','npc:cloudProduct','产品部负责人','负责云产品、开发平台和商业交付。'),
    unit('center-tech','company','技术工程平台','center','npc:rd','平台负责人','集团共享的基础架构、算法、数据、安全与质量能力。'),
    unit('team-platform','center-tech','AI 与数据平台团队','team','npc:platform','团队负责人','共享算法、前后端、质量和数据人才。',{requiredFamilies:TEAM_NEEDS.platform,team:'platform'}),
    unit('center-corporate','company','集团职能平台','center','npc:corp','平台负责人','负责组织、财务、法务、战略与品牌。'),
    unit('team-hr','center-corporate','人力资源团队','team','npc:hr','HRBP','支持招聘、人员发展与组织流动。'),
    unit('dept-compliance','center-corporate','合规与公共事务部','department','npc:legal','合规总监','负责集团法务合规、数据安全与公共事务。')
  ]};}
  function templateOf(tier){return tier==='startup'?startup():tier==='bigtech'?bigtech():unicorn();}
  const INTERNAL_FAMILIES={platform:['algorithm','backend','frontend','qa','data'],growth:['product','data','operations','design','product'],creative:['design','frontend','operations','algorithm','product']};
  function hiredFamily(p){const text=`${p.role||''} ${(p.skills||[]).join(' ')} ${p.major||''}`.toLowerCase();if(/测试|质量|安全|评测|qa/.test(text))return 'qa';if(/运营|增长|发行|内容/.test(text))return 'operations';if(/视觉|交互|设计|美术|ui\/ux/.test(text))return 'design';if(/后端|服务端|java|golang|数据库/.test(text))return 'backend';if(/前端|客户端|web|unity|全栈/.test(text))return 'frontend';if(/算法|模型|nlp|推荐|机器学习|推理|agent\s*研发|架构/.test(text)&&!/产品运营/.test(text))return 'algorithm';if(/数据分析|数据产品|统计|sql|数据科学/.test(text))return 'data';return 'product';}
  function rebuild(c,previous){const tpl=templateOf(c.company?.id||'unicorn'),o={version:VERSION,companyLabel:tpl.companyLabel,contextLabel:tpl.contextLabel||tpl.companyLabel,playerUnitId:tpl.playerUnitId,teamMap:{...tpl.teamMap},units:{},positions:{},appointments:{},profiles:{...(previous?.profiles||{})},projectRelations:[],relations:{...(previous?.relations||{})},changes:[...(previous?.changes||[])],promotionCases:[...(previous?.promotionCases||[])]};
    for(const u of tpl.units)o.units[u.id]={...u};for(const u of tpl.units){const id='lead:'+u.id,parent=u.parentId?'lead:'+u.parentId:null;o.positions[id]={id,unitId:u.id,title:u.leaderTitle,reportsToPositionId:parent,approved:true,source:'template'};o.appointments[id]={personRef:u.leaderRef,sinceDay:c.day||1};}
    o.positions.player={id:'player',unitId:tpl.playerUnitId,title:'产品项目负责人',reportsToPositionId:'lead:'+tpl.playerUnitId,approved:true,source:'player'};o.appointments.player={personRef:'player',sinceDay:c.day||1};c.org=o;return o;}
  function markInternalStaff(c,people,o){if(!c.hackathon?.teams?.length)root.Hackathon?.ensureTeams(c,people);const active=new Set();for(const team of c.hackathon?.teams||[]){const unitId=o.teamMap[team.id];if(!unitId)continue;team.orgUnitId=unitId;const families=INTERNAL_FAMILIES[team.id]||INTERNAL_FAMILIES.creative;(team.memberIds||[]).forEach((raw,index)=>{const id=Number(raw),p=people[id];if(!p)return;active.add(id);const familyId=families[index%families.length];p.employmentKind='internal';p.orgEmployee={source:'competition-roster',unitId,jobFamilyId:familyId,title:JOB_FAMILIES[familyId].title,sinceDay:p.orgEmployee?.sinceDay||c.day||1};});}for(const p of people)if(p.orgEmployee?.source==='competition-roster'&&!active.has(p.id)){delete p.orgEmployee;if(p.employmentKind==='internal')delete p.employmentKind;}}
  function syncMembers(c,people,o){markInternalStaff(c,people,o);for(const [id,pos] of Object.entries(o.positions))if(pos.source==='membership'){delete o.positions[id];delete o.appointments[id];}o.projectRelations=o.projectRelations.filter(r=>r.source!=='membership');
    for(const p of people){let unitId,familyId,title,mentored=false;if(p.state==='已入职'){unitId=o.playerUnitId;familyId=hiredFamily(p);title=p.role||JOB_FAMILIES[familyId].title;mentored=true;}else if(p.orgEmployee?.source==='competition-roster'){({unitId,jobFamilyId:familyId,title}=p.orgEmployee);}else continue;if(!o.units[unitId])continue;const ref='talent:'+p.id,key='member-'+p.id;o.positions[key]={id:key,unitId,title,reportsToPositionId:'lead:'+unitId,approved:true,source:'membership',talentId:p.id,jobFamilyId:familyId};o.appointments[key]={personRef:ref,sinceDay:p.joinedDay||p.orgEmployee?.sinceDay||c.day||1};o.profiles[ref]={...o.profiles[ref],homeUnitId:unitId,jobFamilyId:familyId,employmentKind:p.employmentKind||'team'};if(mentored)o.projectRelations.push({from:'player',to:ref,kind:'mentor',source:'membership'});}
    const rank=c.player?.rank||'产品经理';o.profiles.player={...o.profiles.player,homeUnitId:o.playerUnitId,jobFamilyId:'product',gradeId:rank.includes('资深')?'senior':rank.includes('高级')?'advanced':'product',title:rank};}
  function ensure(c,people=[]){if(!c)return null;const tier=c.company?.id||'unicorn';if(!c.org||c.org.version!==VERSION||c.org.templateTier!==tier){const previous=c.org;rebuild(c,previous);c.org.templateTier=tier;}else{const tpl=templateOf(tier),o=c.org;if(!o.teamMap)o.teamMap={...tpl.teamMap};if(!o.playerUnitId)o.playerUnitId=tpl.playerUnitId;if(!o.units)o.units={};if(!o.positions)o.positions={};if(!o.appointments)o.appointments={};for(const u of tpl.units){if(!o.units[u.id]){o.units[u.id]={...u};const id='lead:'+u.id,parent=u.parentId?'lead:'+u.parentId:null;o.positions[id]={id,unitId:u.id,title:u.leaderTitle,reportsToPositionId:parent,approved:true,source:'template'};o.appointments[id]={personRef:u.leaderRef,sinceDay:c.day||1};}else if(o.positions['lead:'+u.id]?.source==='template'&&o.units[u.id].leaderRef!==u.leaderRef){o.units[u.id].leaderRef=u.leaderRef;o.appointments['lead:'+u.id]={personRef:u.leaderRef,sinceDay:o.appointments['lead:'+u.id]?.sinceDay||c.day||1};}}}syncMembers(c,people,c.org);return c.org;}
  function resolve(c,people,ref){if(ref==='player')return {...c.player,name:c.player?.name||'你',isPlayer:true,title:c.player?.rank||'产品经理',jobFamilyId:'product'};if(ref?.startsWith('talent:'))return people.find(p=>p.id===Number(ref.slice(7)))||null;const id=ref?.slice(4),base=NPCS[id];if(!base)return null;const live=id==='boss'?c.spine?.boss:root.Spine?.[id.toUpperCase()];return {...base,...live,npcId:id};}
  function unitAncestors(o,id){const out=[];let u=o.units[id];while(u){out.push(u.id);u=o.units[u.parentId];}return out;}
  function nodes(c,people=[]){const o=ensure(c,people);if(!o)return [];const path=new Set(unitAncestors(o,o.playerUnitId)),out=[];for(const u of Object.values(o.units)){const leader=resolve(c,people,u.leaderRef)||{name:'负责人待定',npcId:'vacant'};out.push({id:'unit:'+u.id,kind:'unit',ref:u.leaderRef,unitId:u.id,unit:u,person:leader,title:u.leaderTitle,parentId:u.parentId?'unit:'+u.parentId:null,formalParentId:u.parentId?'unit:'+u.parentId:null,onPlayerPath:path.has(u.id)});}out.push({id:'player',kind:'person',ref:'player',unitId:o.playerUnitId,unit:o.units[o.playerUnitId],person:resolve(c,people,'player'),title:c.player?.rank||'产品经理',parentId:'unit:'+o.playerUnitId,formalParentId:'unit:'+o.playerUnitId,onPlayerPath:true,jobFamilyId:'product'});for(const pos of Object.values(o.positions).filter(p=>p.source==='membership')){const ref=o.appointments[pos.id]?.personRef,p=resolve(c,people,ref);if(!p)continue;const mentor=o.projectRelations.some(r=>r.to===ref&&r.kind==='mentor');out.push({id:pos.id,kind:'person',ref,unitId:pos.unitId,unit:o.units[pos.unitId],person:p,title:pos.title,parentId:mentor?'player':'unit:'+pos.unitId,formalParentId:'unit:'+pos.unitId,mentored:mentor,onPlayerPath:pos.unitId===o.playerUnitId,jobFamilyId:pos.jobFamilyId});}return out;}
  function coverage(c,people,unitId){const o=ensure(c,people),u=o.units[unitId],counts=Object.fromEntries(Object.keys(JOB_FAMILIES).map(k=>[k,0]));if(!u)return {required:[],counts,rows:[]};if(unitId===o.playerUnitId)counts.product++;for(const pos of Object.values(o.positions))if(pos.source==='membership'&&pos.unitId===unitId&&counts[pos.jobFamilyId]!=null)counts[pos.jobFamilyId]++;const required=u.requiredFamilies||[];return {required,counts,rows:required.map(id=>({id,...JOB_FAMILIES[id],count:counts[id],missing:counts[id]===0}))};}
  function validate(c){const o=c.org,errors=[],refs=new Set();if(!o)return ['缺少组织档案'];for(const [id,u] of Object.entries(o.units)){if(u.parentId&&!o.units[u.parentId])errors.push('未知上级组织:'+id);const seen=new Set([id]);let parent=u.parentId;while(parent){if(seen.has(parent)){errors.push('组织关系成环:'+id);break;}seen.add(parent);parent=o.units[parent]?.parentId;}}for(const [id,p] of Object.entries(o.positions)){if(!o.units[p.unitId])errors.push('未知部门:'+id);const ref=o.appointments[id]?.personRef;if(!ref)errors.push('缺失任职:'+id);else if(refs.has(ref))errors.push('重复任职:'+ref);else refs.add(ref);if(p.reportsToPositionId&&!o.positions[p.reportsToPositionId])errors.push('未知上级岗位:'+id);}return errors;}
  function layout(all,collapsed=[]){const closed=new Set(collapsed),map=new Map(all.map(n=>[n.id,{...n,children:[]}]))
    for(const n of map.values())if(map.has(n.parentId))map.get(n.parentId).children.push(n);const roots=[...map.values()].filter(n=>!map.has(n.parentId)),out=[],edges=[],seen=new Set();const measure=n=>{if(seen.has(n.id))return 0;seen.add(n.id);n.span=closed.has(n.id)||!n.children.length?272:Math.max(272,n.children.reduce((s,ch)=>s+measure(ch),0));return n.span;};roots.forEach(measure);function place(n,left,depth){n.x=left+n.span/2-122;n.y=40+depth*180;out.push(n);if(closed.has(n.id))return;let offset=left;for(const ch of n.children){place(ch,offset,depth+1);edges.push({from:n.id,to:ch.id,dashed:ch.mentored,x1:n.x+122,y1:n.y+108,x2:ch.x+122,y2:ch.y});offset+=ch.span;}}let left=40;for(const n of roots){place(n,left,0);left+=n.span;}return {nodes:out,edges,width:left+40,height:Math.max(0,...out.map(n=>n.y))+160};}
  root.OrgChart={VERSION,JOB_FAMILIES,TYPE_NAMES,NPCS,TEAM_NEEDS,templateOf,ensure,resolve,nodes,coverage,validate,layout,jobFamilyOf:hiredFamily,playerUnitId:c=>c?.org?.playerUnitId||templateOf(c?.company?.id||'unicorn').playerUnitId};
})(typeof window!=='undefined'?window:globalThis);
