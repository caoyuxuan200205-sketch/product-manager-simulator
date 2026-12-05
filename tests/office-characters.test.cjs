const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

const dist=path.join(__dirname,'../dist');
const characters=[
  {name:'邱子默',id:161,slug:'qiu-zimo',global:'QiuZimoSprite'},
  {name:'顾晨熙',id:38,slug:'gu-chenxi',global:'GuChenxiSprite'},
  {name:'谢承宇',id:26,slug:'xie-chengyu',global:'XieChengyuSprite'},
  {name:'叶怀安',id:106,slug:'ye-huaian',global:'YeHuaianSprite'},
  {name:'林子涵',id:0,slug:'lin-zihan',global:'LinZihanSprite'},
  {name:'张予墨',id:1,slug:'zhang-yumo',global:'ZhangYumoSprite'},
  {name:'李明轩',id:2,slug:'li-mingxuan',global:'LiMingxuanSprite'},
  {name:'陈雨晴',id:3,slug:'chen-yuqing',global:'ChenYuqingSprite'},
  {name:'王浩然',id:4,slug:'wang-haoran',global:'WangHaoranSprite'},
  {name:'周子墨',id:5,slug:'zhou-zimo',global:'ZhouZimoSprite'},
  {name:'郭一凡',id:6,slug:'guo-yifan',global:'GuoYifanSprite'},
  {name:'沈曼宁',id:7,slug:'shen-manning',global:'ShenManningSprite'},
  {name:'赵一鸣',id:8,slug:'zhao-yiming',global:'ZhaoYimingSprite'},
  {name:'许青青',id:9,slug:'xu-qingqing',global:'XuQingqingSprite'},
  {name:'徐云峰',id:10,slug:'xu-yunfeng',global:'XuYunfengSprite'},
  {name:'陆家骏',id:11,slug:'lu-jiajun',global:'LuJiajunSprite'},
  {name:'何宇轩',id:12,slug:'he-yuxuan',global:'HeYuxuanSprite'},
  {name:'吴启铭',id:13,slug:'wu-qiming',global:'WuQimingSprite'},
  {name:'方锐',id:14,slug:'fang-rui',global:'FangRuiSprite'},
  {name:'廖逸凡',id:15,slug:'liao-yifan',global:'LiaoYifanSprite'},
  {name:'蒋明浩',id:16,slug:'jiang-minghao',global:'JiangMinghaoSprite'},
  {name:'秦子睿',id:17,slug:'qin-zirui',global:'QinZiruiSprite'},
  {name:'宋婉清',id:18,slug:'song-wanqing',global:'SongWanqingSprite'},
  {name:'钱思语',id:19,slug:'qian-siyu',global:'QianSiyuSprite'},
  {name:'董泽坤',id:28,slug:'dong-zekun',global:'DongZekunSprite'},
  {name:'肖子默',id:31,slug:'xiao-zimo',global:'XiaoZimoSprite'},
  {name:'方皓天',id:32,slug:'fang-haotian',global:'FangHaotianSprite'},
  {name:'温少白',id:35,slug:'wen-shaobai',global:'WenShaobaiSprite'},
  {name:'崔宇鹏',id:36,slug:'cui-yupeng',global:'CuiYupengSprite'},
  {name:'林逸凡',id:37,slug:'lin-yifan',global:'LinYifanSprite'},
  {name:'苏承佑',id:39,slug:'su-chengyou',global:'SuChengyouSprite'},
  {name:'何景行',id:40,slug:'he-jingxing',global:'HeJingxingSprite'},
  {name:'沈景年',id:41,slug:'shen-jingnian',global:'ShenJingnianSprite'},
  {name:'谭文博',id:54,slug:'tan-wenbo',global:'TanWenboSprite'},
  {name:'彭俊希',id:55,slug:'peng-junxi',global:'PengJunxiSprite'},
  {name:'马书航',id:95,slug:'ma-shuhang',global:'MaShuhangSprite'},
  {name:'陆明哲',id:96,slug:'lu-mingzhe',global:'LuMingzheSprite'},
  {name:'顾子辰',id:98,slug:'gu-zichen',global:'GuZichenSprite'},
  {name:'齐景深',id:107,slug:'qi-jingshen',global:'QiJingshenSprite'},
  {name:'贾思源',id:170,slug:'jia-siyuan',global:'JiaSiyuanSprite'},
  {name:'柴修远',id:171,slug:'chai-xiuyuan',global:'ChaiXiuyuanSprite'},
  {name:'曹向晨',id:172,slug:'cao-xiangchen',global:'CaoXiangchenSprite'},
  {name:'朱明达',id:173,slug:'zhu-mingda',global:'ZhuMingdaSprite'},
  {name:'胡子衿',id:174,slug:'hu-zijin',global:'HuZijinSprite'},
  {name:'陶逸飞',id:175,slug:'tao-yifei',global:'TaoYifeiSprite'},
  {name:'樊星河',id:176,slug:'fan-xinghe',global:'FanXingheSprite'},
  {name:'金承安',id:149,slug:'jin-chengan',global:'JinChenganSprite'},
  {name:'卢怀瑾',id:156,slug:'lu-huaijin',global:'LuHuaijinSprite'},
  {name:'戴若尘',id:157,slug:'dai-ruochen',global:'DaiRuochenSprite'},
  {name:'石浩然',id:158,slug:'shi-haoran',global:'ShiHaoranSprite'},
  {name:'雷震南',id:159,slug:'lei-zhennan',global:'LeiZhennanSprite'},
  {name:'康景行',id:160,slug:'kang-jingxing',global:'KangJingxingSprite'},
  {name:'常思成',id:162,slug:'chang-sicheng',global:'ChangSichengSprite'},
  {name:'尹恒之',id:163,slug:'yin-hengzhi',global:'YinHengzhiSprite'},
  {name:'方敬尧',id:164,slug:'fang-jingyao',global:'FangJingyaoSprite'},
  {name:'温子恒',id:165,slug:'wen-ziheng',global:'WenZihengSprite'},
  {name:'邵宇辰',id:166,slug:'shao-yuchen',global:'ShaoYuchenSprite'},
  {name:'宋知秋',id:167,slug:'song-zhiqiu',global:'SongZhiqiuSprite'},
  {name:'白沐川',id:168,slug:'bai-muchuan',global:'BaiMuchuanSprite'},
  {name:'任少峰',id:169,slug:'ren-shaofeng',global:'RenShaofengSprite'},
  {name:'任天衡',id:53,slug:'ren-tianheng',global:'RenTianhengSprite'},
  {name:'丁思远',id:56,slug:'ding-siyuan',global:'DingSiyuanSprite'},
  {name:'邵靖川',id:57,slug:'shao-jingchuan',global:'ShaoJingchuanSprite'},
  {name:'贺星野',id:58,slug:'he-xingye',global:'HeXingyeSprite'},
  {name:'邹明哲',id:59,slug:'zou-mingzhe',global:'ZouMingzheSprite'},
  {name:'许致远',id:89,slug:'xu-zhiyuan',global:'XuZhiyuanSprite'},
  {name:'徐一诺',id:93,slug:'xu-yinuo',global:'XuYinuoSprite'},
  {name:'沈思齐',id:97,slug:'shen-siqi',global:'ShenSiqiSprite'},
  {name:'楚天阔',id:99,slug:'chu-tiankuo',global:'ChuTiankuoSprite'},
  {name:'萧逸程',id:100,slug:'xiao-yicheng',global:'XiaoYichengSprite'},
  {name:'林向阳',id:101,slug:'lin-xiangyang',global:'LinXiangyangSprite'},
  {name:'何沐阳',id:102,slug:'he-muyang',global:'HeMuyangSprite'},
  {name:'周沐恩',id:103,slug:'zhou-muen',global:'ZhouMuenSprite'},
  {name:'韩子墨',id:104,slug:'han-zimo',global:'HanZimoSprite'},
  {name:'苏清和',id:105,slug:'su-qinghe',global:'SuQingheSprite'},
  {name:'莫少白',id:108,slug:'mo-shaobai',global:'MoShaobaiSprite'},
  {name:'江楚凡',id:114,slug:'jiang-chufan',global:'JiangChufanSprite'},
  {name:'盛以恒',id:115,slug:'sheng-yiheng',global:'ShengYihengSprite'},
  {name:'梁博远',id:117,slug:'liang-boyuan',global:'LiangBoyuanSprite'},
  {name:'段云川',id:118,slug:'duan-yunchuan',global:'DuanYunchuanSprite'},
  {name:'谭思远',id:138,slug:'tan-siyuan',global:'TanSiyuanSprite'},
  {name:'薛明扬',id:139,slug:'xue-mingyang',global:'XueMingyangSprite'},
  {name:'严知许',id:140,slug:'yan-zhixu',global:'YanZhixuSprite'},
  {name:'袁少华',id:141,slug:'yuan-shaohua',global:'YuanShaohuaSprite'},
  {name:'汪清平',id:142,slug:'wang-qingping',global:'WangQingpingSprite'},
  {name:'罗景天',id:143,slug:'luo-jingtian',global:'LuoJingtianSprite'},
  {name:'高子涵',id:144,slug:'gao-zihan',global:'GaoZihanSprite'},
  {name:'潘逸辰',id:145,slug:'pan-yichen',global:'PanYichenSprite'},
  {name:'蔡明轩',id:146,slug:'cai-mingxuan',global:'CaiMingxuanSprite'},
  {name:'彭博文',id:147,slug:'peng-bowen',global:'PengBowenSprite'},
  {name:'白承安',id:50,slug:'bai-chengan',global:'BaiChenganSprite'},
  {name:'白念安',id:30,slug:'bai-nianan',global:'BaiNiananSprite'},
  {name:'陈嘉树',id:77,slug:'chen-jiashu',global:'ChenJiashuSprite'},
  {name:'程晚舟',id:68,slug:'cheng-wanzhou',global:'ChengWanzhouSprite'},
  {name:'程远航',id:44,slug:'cheng-yuanhang',global:'ChengYuanhangSprite'},
  {name:'楚清漪',id:62,slug:'chu-qingyi',global:'ChuQingyiSprite'},
  {name:'邓星然',id:23,slug:'deng-xingran',global:'DengXingranSprite'},
  {name:'杜亦辰',id:42,slug:'du-yichen',global:'DuYichenSprite'},
  {name:'方予微',id:71,slug:'fang-yuwei',global:'FangYuweiSprite'},
  {name:'傅廷琛',id:74,slug:'fu-tingchen',global:'FuTingchenSprite'},
  {name:'顾晚宁',id:22,slug:'gu-wanning',global:'GuWanningSprite'},
  {name:'韩书瑶',id:21,slug:'han-shuyao',global:'HanShuyaoSprite'},
  {name:'何沐晴',id:64,slug:'he-muqing',global:'HeMuqingSprite'},
  {name:'纪寒声',id:49,slug:'ji-hansheng',global:'JiHanshengSprite'},
  {name:'江映舟',id:73,slug:'jiang-yingzhou',global:'JiangYingzhouSprite'},
  {name:'姜雪迎',id:24,slug:'jiang-xueying',global:'JiangXueyingSprite'},
  {name:'柯振羽',id:75,slug:'ke-zhenyu',global:'KeZhenyuSprite'},
  {name:'黎若谷',id:72,slug:'li-ruogu',global:'LiRuoguSprite'},
  {name:'陆思齐',id:52,slug:'lu-siqi',global:'LuSiqiSprite'},
  {name:'陆知微',id:63,slug:'lu-zhiwei',global:'LuZhiweiSprite'},
  {name:'孟瑶',id:61,slug:'meng-yao',global:'MengYaoSprite'},
  {name:'裴念慈',id:67,slug:'pei-nianci',global:'PeiNianciSprite'},
  {name:'裴知言',id:45,slug:'pei-zhiyan',global:'PeiZhiyanSprite'},
  {name:'任欣然',id:34,slug:'ren-xinran',global:'RenXinranSprite'},
  {name:'苏慕橙',id:27,slug:'su-mucheng',global:'SuMuchengSprite'},
  {name:'唐以恒',id:43,slug:'tang-yiheng',global:'TangYihengSprite'},
  {name:'唐芷若',id:33,slug:'tang-zhiruo',global:'TangZhiruoSprite'},
  {name:'温寻夏',id:65,slug:'wen-xunxia',global:'WenXunxiaSprite'},
  {name:'夏芷晴',id:66,slug:'xia-zhiqing',global:'XiaZhiqingSprite'},
  {name:'萧宛如',id:70,slug:'xiao-wanru',global:'XiaoWanruSprite'},
  {name:'杨景澄',id:76,slug:'yang-jingcheng',global:'YangJingchengSprite'},
  {name:'叶凌舟',id:48,slug:'ye-lingzhou',global:'YeLingzhouSprite'},
  {name:'叶清欢',id:29,slug:'ye-qinghuan',global:'YeQinghuanSprite'},
  {name:'钟离澈',id:47,slug:'zhong-liche',global:'ZhongLicheSprite'},
  {name:'钟灵儿',id:69,slug:'zhong-linger',global:'ZhongLingerSprite'},
  {name:'周语蝶',id:60,slug:'zhou-yudie',global:'ZhouYudieSprite'},
  {name:'唐诗韵',id:20,slug:'tang-shiyun',global:'TangShiyunSprite'},
  {name:'邵安安',id:78,slug:'shao-anan',global:'ShaoAnanSprite'},
  {name:'秦以歌',id:79,slug:'qin-yige',global:'QinYigeSprite'},
  {name:'梁秋月',id:80,slug:'liang-qiuyue',global:'LiangQiuyueSprite'},
  {name:'杜清芷',id:81,slug:'du-qingzhi',global:'DuQingzhiSprite'},
  {name:'黎初雪',id:82,slug:'li-chuxue',global:'LiChuxueSprite'},
  {name:'阮静柔',id:83,slug:'ruan-jingrou',global:'RuanJingrouSprite'},
  {name:'刘瑞泽',id:84,slug:'liu-ruize',global:'LiuRuizeSprite'},
  {name:'孙博文',id:86,slug:'sun-bowen',global:'SunBowenSprite'},
  {name:'吴思成',id:87,slug:'wu-sicheng',global:'WuSichengSprite'},
  {name:'郑宇宁',id:88,slug:'zheng-yuning',global:'ZhengYuningSprite'},
  {name:'俞思涵',id:150,slug:'yu-sihan',global:'YuSihanSprite'},
  {name:'蒋依宁',id:151,slug:'jiang-yining',global:'JiangYiningSprite'},
  {name:'范语桐',id:152,slug:'fan-yutong',global:'FanYutongSprite'},
  {name:'崔若汐',id:153,slug:'cui-ruoxi',global:'CuiRuoxiSprite'},
  {name:'乔晚晴',id:154,slug:'qiao-wanqing',global:'QiaoWanqingSprite'},
  {name:'尹若岚',id:155,slug:'yin-ruolan',global:'YinRuolanSprite'}
];

test('新增办公室人物图集包含完整动作和有效帧边界',()=>{
  for(const character of characters){
    const folder=path.join(dist,'assets/office',character.slug);
    const atlas=JSON.parse(fs.readFileSync(path.join(folder,'atlas.json'),'utf8'));
    assert.equal(atlas.name,character.name);
    assert.equal(atlas.portraitId,character.id);
    assert.equal(atlas.version,2);
    assert.equal(atlas.image,'atlas-v2.png');
    assert.equal(atlas.width,1024);
    assert.equal(atlas.height,2016);
    assert.equal(atlas.frames.length,24);
    assert.deepEqual(atlas.animations.walk.southwest,[0,1,2,3]);
    assert.deepEqual(atlas.animations.seated.southeast,[16,17]);
    assert.deepEqual(atlas.animations.drink.northeast,[23]);
    for(const [index,frame] of atlas.frames.entries()){
      assert.equal(frame.row,Math.floor(index/4));
      assert.equal(frame.col,index%4);
      assert.ok(frame.sw>0&&frame.sh>0);
      assert.ok(frame.sx>=0&&frame.sy>=0);
      assert.ok(frame.sx+frame.sw<=atlas.width);
      assert.ok(frame.sy+frame.sh<=atlas.height);
      assert.ok(frame.anchorX>=0&&frame.anchorX<=frame.sw);
    }
  }
});

test('新增人物脚本在角色目录中按立绘编号注册',()=>{
  const ctx={console};ctx.window=ctx;vm.createContext(ctx);
  for(const character of characters){
    vm.runInContext(fs.readFileSync(path.join(dist,'assets/office',character.slug,'sprite-data.js'),'utf8'),ctx);
    assert.equal(ctx[character.global].portraitId,character.id);
  }
  vm.runInContext(fs.readFileSync(path.join(dist,'office-characters.js'),'utf8'),ctx);
  for(const character of characters){
    const sprite=ctx.OfficeCharacters.resolve({person:{portraitId:character.id}});
    assert.equal(sprite.slug,character.slug);
    assert.equal(sprite.src,`assets/office/${character.slug}/atlas-v2.webp`);
  }
});

test('玩家外观在2.5D办公室复用对应性别的现有人物图集',()=>{
  const mapped={
    'male-02':{id:86,slug:'sun-bowen',global:'SunBowenSprite'},
    'male-03':{id:87,slug:'wu-sicheng',global:'WuSichengSprite'},
    'male-04':{id:84,slug:'liu-ruize',global:'LiuRuizeSprite'},
    'male-05':{id:88,slug:'zheng-yuning',global:'ZhengYuningSprite'},
    'male-06':{id:89,slug:'xu-zhiyuan',global:'XuZhiyuanSprite'},
    'female-01':{id:78,slug:'shao-anan',global:'ShaoAnanSprite'},
    'female-02':{id:81,slug:'du-qingzhi',global:'DuQingzhiSprite'},
    'female-03':{id:79,slug:'qin-yige',global:'QinYigeSprite'},
    'female-04':{id:80,slug:'liang-qiuyue',global:'LiangQiuyueSprite'},
    'female-05':{id:83,slug:'ruan-jingrou',global:'RuanJingrouSprite'},
    'female-06':{id:82,slug:'li-chuxue',global:'LiChuxueSprite'}
  };
  const ctx={};ctx.window=ctx;vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(dist,'office-sprite-data.js'),'utf8'),ctx);
  for(const entry of Object.values(mapped))vm.runInContext(fs.readFileSync(path.join(dist,'assets/office',entry.slug,'sprite-data.js'),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(dist,'office-characters.js'),'utf8'),ctx);
  for(const [appearanceId,entry] of Object.entries(mapped)){
    assert.equal(ctx.OfficeCharacters.playerAppearancePortraits[appearanceId],entry.id);
    const gender=appearanceId.startsWith('female-')?'女':'男';
    const sprite=ctx.OfficeCharacters.resolve({ref:'player',person:{gender,appearanceId}});
    assert.equal(sprite.id,'player');
    assert.equal(sprite.appearanceId,appearanceId);
    assert.equal(sprite.src,`assets/office/${entry.slug}/atlas-v2.webp`);
    assert.equal(sprite.frames,ctx[entry.global].frames);
  }
  assert.equal(ctx.OfficeCharacters.resolve({ref:'player',person:{gender:'男'}}).src,'assets/office/player-male-atlas-v1.webp');
  assert.equal(ctx.OfficeCharacters.resolve({ref:'player',person:{gender:'男',appearanceId:'male-01'}}).src,'assets/office/player-male-atlas-v1.webp');
  assert.equal(ctx.OfficeCharacters.resolve({ref:'player',person:{gender:'女'}}).src,'assets/office/shao-anan/atlas-v2.webp');
});

test('正式资源入口和办公室预览页均在角色目录前加载新增人物脚本',()=>{
  const catalog=fs.readFileSync(path.join(dist,'office-characters.js'),'utf8');
  const allSlugs=[...catalog.matchAll(/\[\d+,'([^']+)',root\.[A-Za-z0-9_]+\]/g)].map(match=>match[1]);
  assert.equal(allSlugs.length,180);
  const entry=JSON.parse(fs.readFileSync(path.join(dist,'game-entry.json'),'utf8'));
  const catalogIndex=entry.scripts.findIndex(script=>script.startsWith('office-characters.js?'));
  assert.ok(catalogIndex>0);
  const html=fs.readFileSync(path.join(dist,'office-mvp.html'),'utf8');
  const previewCatalogIndex=html.indexOf('office-characters.js?v=1.18.0');
  assert.ok(previewCatalogIndex>0);
  for(const slug of allSlugs){
    const script=`assets/office/${slug}/sprite-data.js?v=2.1.0`;
    assert.ok(entry.scripts.includes(script));
    assert.ok(entry.scripts.indexOf(script)<catalogIndex);
    assert.ok(html.includes(script));
    assert.ok(html.indexOf(script)<previewCatalogIndex);
  }
});

test('全员测试台自动覆盖人物目录中的全部角色',()=>{
  const ctx={};ctx.window=ctx;vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(dist,'office-characters.js'),'utf8'),ctx);
  const manifest=Array.from(ctx.OfficeCharacters.manifest);
  assert.equal(manifest.length,180);
  assert.equal(new Set(manifest.map(item=>item.id)).size,180);
  assert.equal(new Set(manifest.map(item=>item.slug)).size,180);
  const html=fs.readFileSync(path.join(dist,'office-character-test.html'),'utf8');
  assert.ok(html.includes('office-characters.js?v=1.18.0'));
  assert.ok(html.includes('office-character-test.js?v=1.0.0'));
});
