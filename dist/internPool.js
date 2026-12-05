/**
 * 产品经理模拟器 - 实习生人才池与智能面试推理系统 (v0.3.5)
 * 实现：程序化生成随机人才池、三层数据解耦架构、六大性格原型、单局立绘性别强锁、AI破绽检测与渠道分流
 */

(function (window) {
  // Recruitment quality is fixed when the candidate is generated. Development
  // can improve abilities without recoloring a card that the player already owns.
  const RARITIES = Object.freeze({
    gold: Object.freeze({id:'gold',label:'金卡',rank:4,minScore:85}),
    purple: Object.freeze({id:'purple',label:'紫卡',rank:3,minScore:75}),
    red: Object.freeze({id:'red',label:'红卡',rank:2,minScore:60}),
    white: Object.freeze({id:'white',label:'白卡',rank:1,minScore:0})
  });
  function rarityOf(person) {
    if(!person || person.orgEmployee || person.isPlayer)return null;
    if(Object.hasOwn(RARITIES,person.rarity))return RARITIES[person.rarity];
    // Old saves may already contain trained members: use their original ability
    // snapshot, never the upgraded values, to backfill the recruitment rarity.
    const a=person.development?.initial || person.archetype?.realAbilities || person.realAbilities || ARCHETYPES[person.archetypeId]?.realAbilities || {};
    const score=Math.round(['product','ai','data','execution'].reduce((n,k)=>n+(Number.isFinite(a[k])?a[k]:50),0)/4);
    return Object.values(RARITIES).find(r=>score>=r.minScore) || RARITIES.white;
  }
  function ensureRarity(person) {
    const rarity=rarityOf(person);if(rarity)person.rarity=rarity.id;
    return person;
  }
  function ensureRarities(people) {for(const person of people||[])ensureRarity(person);}

  function recruitmentAbilities(person, rarity, prestige) {
    const keys = ['product', 'ai', 'data', 'execution'];
    const original = person.archetype?.realAbilities || ARCHETYPES[person.archetypeId]?.realAbilities || {};
    const values = keys.map(key => Number.isFinite(original[key]) ? original[key] : 50);
    const early = prestige < 100;
    const ranges = {white:[48,59], red:[60,74], purple:[75,84], gold:[85,early?87:94]};
    const [min, max] = ranges[rarity];
    const target = randomInt(min, max);
    const ceiling = early ? (rarity === 'gold' ? 90 : 80) : 99;
    const average = values.reduce((sum, value) => sum + value, 0) / keys.length;
    const adjusted = values.map(value => clamp(Math.round(value - average + target), 20, ceiling));
    let remaining = target * keys.length - adjusted.reduce((sum, value) => sum + value, 0);
    // Clipping a specialty can shift the mean. Redistribute the difference within the caps.
    while (remaining !== 0) {
      const step = Math.sign(remaining);
      for (let index = 0; index < adjusted.length && remaining !== 0; index++) {
        const next = adjusted[index] + step;
        if (next < 20 || next > ceiling) continue;
        adjusted[index] = next;
        remaining -= step;
      }
    }
    return Object.fromEntries(keys.map((key, index) => [key, adjusted[index]]));
  }

  const ARCHETYPES = {
    packaging_master: {
      id: 'packaging_master',
      name: '包装大师',
      badge: '包装型',
      color: '#d46b08',
      bg: '#fff7e6',
      desc: '简历大词堆砌、概念宏大；实际底层代码与执行细节模糊，面对深度追问易露马脚。',
      exaggerationRate: 0.75,
      honesty: 45,
      ambition: 85,
      stress: 60,
      stability: 55,
      realAbilities: { product: 48, ai: 42, data: 50, execution: 54 }
    },
    hidden_genius: {
      id: 'hidden_genius',
      name: '扫地僧/宝藏天才',
      badge: '扫地僧',
      color: '#096dd9',
      bg: '#e6f7ff',
      desc: '简历质朴甚至有点社恐，问宏大叙事答得一般；但实操落地能力惊人，数据与逻辑严密。',
      exaggerationRate: 0.05,
      honesty: 95,
      ambition: 65,
      stress: 75,
      stability: 90,
      realAbilities: { product: 78, ai: 95, data: 92, execution: 94 }
    },
    overachiever: {
      id: 'overachiever',
      name: '高能卷王',
      badge: '卷王型',
      color: '#722ed1',
      bg: '#f9f0ff',
      desc: '满绩点比赛霸榜，极度勤奋随叫随到；执行神速，但抗压阈值低，长期过载易燃尽离职。',
      exaggerationRate: 0.15,
      honesty: 88,
      ambition: 92,
      stress: 45,
      stability: 80,
      realAbilities: { product: 76, ai: 82, data: 85, execution: 98 }
    },
    gold_plated_hopper: {
      id: 'gold_plated_hopper',
      name: '大厂镀金跑路党',
      badge: '镀金型',
      color: '#cf1322',
      bg: '#fff1f0',
      desc: '谈吐成熟滴水不漏，承诺干满半年；但心系秋招提前批，拿到大厂意向书随时跑路。',
      exaggerationRate: 0.45,
      honesty: 60,
      ambition: 88,
      stress: 65,
      stability: 30,
      realAbilities: { product: 75, ai: 68, data: 65, execution: 76 }
    },
    rebel_geek: {
      id: 'rebel_geek',
      name: '刺头技术狂',
      badge: '技术刺头',
      color: '#08979c',
      bg: '#e6fffb',
      desc: '极客傲骨，反感伪需求；在研发Battle中具备硬核反杀技术负责人的战力。',
      exaggerationRate: 0.1,
      honesty: 82,
      ambition: 70,
      stress: 85,
      stability: 68,
      realAbilities: { product: 58, ai: 98, data: 88, execution: 88 }
    },
    sincere_beginner: {
      id: 'sincere_beginner',
      name: '真诚高潜小白',
      badge: '高潜小白',
      color: '#389e0d',
      bg: '#f6ffed',
      desc: '基础一般但态度极诚恳，不懂就承认，学得极快，极度忠诚，适合长期培养。',
      exaggerationRate: 0.0,
      honesty: 98,
      ambition: 60,
      stress: 70,
      stability: 95,
      realAbilities: { product: 42, ai: 50, data: 45, execution: 82 }
    }
  };

  // ==========================================
  // 程序化随机人才池系统（素材库与组装生成器）
  // ==========================================

  const ARCHETYPE_KEYS = [
    'packaging_master',
    'hidden_genius',
    'overachiever',
    'gold_plated_hopper',
    'rebel_geek',
    'sincere_beginner'
  ];

  // 人物图集；第十二组仍保留为玩家候选稿，不接入正式人物库。
  // 第 17–21、25–31 组来自用户新增素材；第 22–24 组为非实习生组织角色专用图集。
  const PORTRAIT_SHEETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31];
  // 物理立绘槽位性别强绑定映射 (0-179)
  // 0-5 第一批 (女男女男女男)
  // 6-11 第二批 (男女男女男男)
  // 12-17 第三批 (全部男生)
  // 18-23 第四批 (全部女生)
  const PORTRAIT_GENDERS = [
    '女', // 0: 林子涵 (portraits.png #0)
    '男', // 1: 张予墨 (portraits.png #1)
    '男', // 2: 李明轩 (portraits.png #2)
    '女', // 3: 陈雨晴 (portraits.png #3)
    '男', // 4: 王浩然 (portraits.png #4)
    '男', // 5: 周子墨 (portraits.png #5)
    '男', // 6: 郭一凡 (portraits_2.png #6)
    '女', // 7: 沈曼宁 (portraits_2.png #7)
    '男', // 8: 赵一鸣 (portraits_2.png #8)
    '女', // 9: 许青青 (portraits_2.png #9)
    '男', // 10: 徐云峰 (portraits_2.png #10)
    '男', // 11: 陆家骏 (portraits_2.png #11)
    '男', '男', '男', '男', '男', '男', // 12-17: 全部男生 (portraits_3.png)
    '女', '女', '女', '女', '女', '女', // 18-23: 全部女生 (portraits_4.png)
    // 24-29: 第五批职场青年 (portraits_5.png: 3女3男)
    '女', // 24: 淡紫衬衫知性学姐
    '男', // 25: 军绿衬衫圆框眼镜男
    '男', // 26: 深蓝T恤项链男
    '女', // 27: 米白开衫空气刘海女
    '男', // 28: 黑色衬衫黑框眼镜男
    '女', // 29: 米白方领低发髻气质女
    // 30-35: 第六批现代职场男女 (portraits_6.png: 3女3男)
    '女', // 30: 宝蓝丝绒裙知性优雅女 (TOP LEFT)
    '男', // 31: 红发黑框眼镜沉思极客男 (TOP MIDDLE)
    '男', // 32: 灰西装圆框眼镜斯文精英男 (TOP RIGHT)
    '女', // 33: 卷发卡其西装亲和学姐 (BOTTOM LEFT)
    '女', // 34: 墨绿衬衫持笔自信女生 (BOTTOM MIDDLE)
    '男',  // 35: 浅蓝衬衫马甲夹板严谨男 (BOTTOM RIGHT)
    // 36-41: 第七组六位男生，按参考照片顺序从左至右、从上至下排列
    '男', '男', '男', '男', '男', '男',
    // 42-47: 第八组六位男生，按参考照片顺序从左至右、从上至下排列
    '男', '男', '男', '男', '男', '男',
    // 48-53: 第九组六位男生，按参考照片顺序从左至右、从上至下排列 (portraits_9.png)
    '男', '男', '男', '男', '男', '男',
    // 54-59: 第十组六位男生，使用用户指定图集，从左至右、从上至下排列 (portraits_10.png)
    '男', '男', '男', '男', '男', '男',
    // 60-65: 第十一组六位女生，上排齐肩短发，下排帅气中性短发 (portraits_11.png)
    '女', '女', '女', '女', '女', '女',
    // 66-71: 第十三组普通学生形象女生 (portraits_13.png)
    '女', '女', '女', '女', '女', '女',
    // 72-77: 第十四组普通学生形象男生 (portraits_14.png)
    '男', '男', '男', '男', '男', '男',
    // 78-83: 第十五组学生气女生 (portraits_15.png)
    '女', '女', '女', '女', '女', '女',
    // 84-89: 第十六组学生气男生 (portraits_16.png)
    '男', '男', '男', '男', '男', '男',
    // 90-95: 第十七组；94 为资深女领导，其余进入候选池
    '男', '男', '男', '男', '女', '男',
    // 96-101: 第十八组六位男候选人
    '男', '男', '男', '男', '男', '男',
    // 102-107: 第十九组六位男候选人
    '男', '男', '男', '男', '男', '男',
    // 108-113: 第二十组；108 进入候选池，109-113 为资深领导/同事
    '男', '男', '女', '男', '女', '女',
    // 114-119: 第二十一组；116 为资深男领导，其余进入候选池
    '男', '男', '男', '男', '男', '男',
    // 120-125: 第二十二组，事业群与部门高层（全部为组织 NPC）
    '男', '男', '男', '女', '男', '女',
    // 126-131: 第二十三组，产品线与技术平台负责人（全部为组织 NPC）
    '男', '女', '女', '男', '男', '男',
    // 132-137: 第二十四组，工作室、业务部门与职能负责人（全部为组织 NPC）
    '男', '女', '女', '女', '男', '男',
    // 138-143: 第二十五组六位男实习生候选人
    '男', '男', '男', '男', '男', '男',
    // 144-149: 第二十六组；148 为内容同事，其余为男实习生候选人
    '男', '男', '男', '男', '男', '男',
    // 150-155: 第二十七组六位女实习生候选人
    '女', '女', '女', '女', '女', '女',
    // 156-161: 第二十八组六位男实习生候选人
    '男', '男', '男', '男', '男', '男',
    // 162-167: 第二十九组六位男实习生候选人
    '男', '男', '男', '男', '男', '男',
    // 168-173: 第三十组六位男实习生候选人
    '男', '男', '男', '男', '男', '男',
    // 174-179: 第三十一组；前四位为男候选人，后两位为成年女性组织角色资产
    '男', '男', '男', '男', '女', '女'
  ];

  // 保证 people[id] 仍是连续数组，同时让招聘池跳过明显不符合实习生年龄的立绘。
  const NPC_PORTRAIT_IDS = new Set([94, 109, 110, 111, 112, 113, 116, ...Array.from({length:18},(_,i)=>120+i), 148, 178, 179]);
  const CANDIDATE_PORTRAIT_IDS = PORTRAIT_GENDERS.map((_, id) => id).filter(id => !NPC_PORTRAIT_IDS.has(id));

  // 姓名素材池（各 45 个文化自然、寓意优秀的中文姓名，确保单局 24 人绝不重名）
  const MALE_NAMES = [
    '张予墨', '李明轩', '王浩然', '周子墨', '郭一凡', '赵一鸣', '徐云峰', '陆家骏',
    '谢承宇', '韩牧川', '董泽坤', '崔宇鹏', '蒋明浩', '秦子睿', '林逸凡', '顾晨熙',
    '沈景年', '何景行', '苏承佑', '肖子默', '方皓天', '杜亦辰', '唐以恒', '程远航',
    '裴知言', '魏星澜', '钟离澈', '温少白', '叶凌舟', '纪寒声', '白承安', '卢子枫',
    '陆思齐', '任天衡', '谭文博', '彭俊希', '丁思远', '邵靖川', '贺星野', '邹明哲',
    '黎若谷', '江映舟', '傅廷琛', '柯振羽', '杨景澄',
    '陈嘉树', '刘瑞泽', '赵启航', '孙博文', '吴思成', '郑宇宁',
    '许致远', '周文轩', '林子谦', '黄嘉文', '徐一诺', '马书航',
    '陆明哲', '沈思齐', '顾子辰', '楚天阔', '萧逸程', '林向阳', '何沐阳', '周沐恩', '韩子墨', '苏清和', '叶怀安', '齐景深', '莫少白', '江楚凡', '盛以恒', '梁博远', '段云川', '钟子昂', '谭思远', '薛明扬', '严知许', '袁少华', '汪清平', '罗景天', '高子涵', '潘逸辰', '蔡明轩', '彭博文', '金承安', '卢怀瑾', '戴若尘', '石浩然', '雷震南', '康景行', '邱子默', '常思成', '尹恒之', '方敬尧', '温子恒', '邵宇辰', '宋知秋', '白沐川', '任少峰', '贾思源', '曹向晨', '柴修远', '胡子衿', '朱明达', '陶逸飞', '樊星河', '霍云庭', '孟子谦', '游知非', '易向荣', '余墨林', '符文修', '温书言', '向承舟', '甘宇清', '卓见川'
  ];

  const FEMALE_NAMES = [
    '林子涵', '陈雨晴', '沈曼宁', '许青青', '宋婉清', '钱思语', '周语蝶', '孟瑶',
    '顾晚宁', '邓星然', '姜雪迎', '苏慕橙', '叶清欢', '楚清漪', '陆知微', '何沐晴',
    '温寻夏', '唐芷若', '白念安', '夏芷晴', '裴念慈', '程晚舟', '钟灵儿', '任欣然',
    '萧宛如', '方予微', '邵安安', '秦以歌', '梁秋月', '杜清芷', '黎初雪', '阮静柔',
    '俞思涵', '蒋依宁', '范语桐', '崔若汐', '乔晚晴', '尹若岚', '季青瑶', '谭微澜',
    '卫子欣', '段雨萌', '姚舒窈', '薛采薇', '洛云舒'
  ];

  const PORTRAIT_NAME_MAP = {
    0: '林子涵', 1: '张予墨', 2: '李明轩', 3: '陈雨晴', 4: '王浩然', 5: '周子墨', 6: '郭一凡', 7: '沈曼宁',
    8: '赵一鸣', 9: '许青青', 10: '徐云峰', 11: '陆家骏', 12: '何宇轩', 13: '吴启铭', 14: '方锐', 15: '廖逸凡',
    16: '蒋明浩', 17: '秦子睿', 18: '宋婉清', 19: '钱思语', 20: '唐诗韵', 21: '韩书瑶', 22: '顾晚宁', 23: '邓星然',
    24: '姜雪迎', 25: '韩牧川', 26: '谢承宇', 27: '苏慕橙', 28: '董泽坤', 29: '叶清欢', 30: '白念安', 31: '肖子默',
    32: '方皓天', 33: '唐芷若', 34: '任欣然', 35: '温少白', 36: '崔宇鹏', 37: '林逸凡', 38: '顾晨熙', 39: '沈景年',
    40: '何景行', 41: '苏承佑', 42: '杜亦辰', 43: '唐以恒', 44: '程远航', 45: '裴知言', 46: '魏星澜', 47: '钟离澈',
    48: '叶凌舟', 49: '纪寒声', 50: '白承安', 51: '卢子枫', 52: '陆思齐', 53: '任天衡', 54: '谭文博', 55: '彭俊希',
    56: '丁思远', 57: '邵靖川', 58: '贺星野', 59: '邹明哲', 60: '周语蝶', 61: '孟瑶', 62: '楚清漪', 63: '陆知微',
    64: '何沐晴', 65: '温寻夏', 66: '夏芷晴', 67: '裴念慈', 68: '程晚舟', 69: '钟灵儿', 70: '萧宛如', 71: '方予微',
    72: '黎若谷', 73: '江映舟', 74: '傅廷琛', 75: '柯振羽', 76: '杨景澄', 77: '陈嘉树', 78: '邵安安', 79: '秦以歌',
    80: '梁秋月', 81: '杜清芷', 82: '黎初雪', 83: '阮静柔', 84: '刘瑞泽', 85: '赵启航', 86: '孙博文', 87: '吴思成',
    88: '郑宇宁', 89: '许致远', 90: '周文轩', 91: '林子谦', 92: '黄嘉文', 93: '徐一诺', 95: '马书航', 96: '陆明哲',
    97: '沈思齐', 98: '顾子辰', 99: '楚天阔', 100: '萧逸程', 101: '林向阳', 102: '何沐阳', 103: '周沐恩', 104: '韩子墨',
    105: '苏清和', 106: '叶怀安', 107: '齐景深', 108: '莫少白', 114: '江楚凡', 115: '盛以恒', 117: '梁博远', 118: '段云川',
    119: '钟子昂', 138: '谭思远', 139: '薛明扬', 140: '严知许', 141: '袁少华', 142: '汪清平', 143: '罗景天', 144: '高子涵',
    145: '潘逸辰', 146: '蔡明轩', 147: '彭博文', 149: '金承安', 150: '俞思涵', 151: '蒋依宁', 152: '范语桐', 153: '崔若汐',
    154: '乔晚晴', 155: '尹若岚', 156: '卢怀瑾', 157: '戴若尘', 158: '石浩然', 159: '雷震南', 160: '康景行', 161: '邱子默',
    162: '常思成', 163: '尹恒之', 164: '方敬尧', 165: '温子恒', 166: '邵宇辰', 167: '宋知秋', 168: '白沐川', 169: '任少峰',
    170: '贾思源', 171: '曹向晨', 172: '柴修远', 173: '胡子衿', 174: '朱明达', 175: '陶逸飞', 176: '樊星河', 177: '霍云庭'
  };


  // 院校分层池（T0 顶级名校、T1 核心 985/211/特色强校、T2 优质区域院校）
  const SCHOOL_TIERS = {
    T0: [
      '清华大学', '北京大学', '上海交通大学', '浙江大学', '复旦大学',
      '中国人民大学', '中国科学技术大学', '香港科技大学', '香港大学',
      '新加坡国立大学', '卡耐基梅隆大学'
    ],
    T1: [
      '北京邮电大学', '同济大学', '华中科技大学', '南京大学', '武汉大学',
      '中山大学', '电子科技大学', '西安交通大学', '哈尔滨工业大学',
      '北京航空航天大学', '北京理工大学', '南开大学', '东南大学', '厦门大学',
      '中国传媒大学'
    ],
    T2: [
      '江南大学', '华东理工大学', '苏州大学', '深圳大学', '暨南大学',
      '北京工业大学', '广东工业大学', '杭州电子科技大学', '上海大学',
      '西安电子科技大学', '东华大学'
    ]
  };

  // 公司层次体系（影响招募人才级别、原型倾向、薪资与开局预算）
  const COMPANY_TIERS = {
    startup: {
      id: 'startup',
      name: '无界AI实验室',
      tierName: '种子轮初创团队',
      desc: '早期车库创业，估值不高但野心勃勃。资源紧凑，顶级名校生大多看不上，但能招到接地气的实干派与极客刺头。',
      schoolWeights: { T0: 0.10, T1: 0.50, T2: 0.40 },
      archetypeWeights: {
        packaging_master: 0.8,
        hidden_genius: 1.2,
        overachiever: 1.2,
        gold_plated_hopper: 0.3,
        rebel_geek: 1.8,
        sincere_beginner: 1.8
      },
      salaryMultiplier: 0.88,
      cash: 7000,
      dailyCap: 450,
      badge: '初创',
      badgeColor: '#fa8c16',
      /* 声望联动 v0.7.1：白手起家剧本，起点低但长期加成 1.5×，1 年持平、3 年反超 */
      initialPrestige: 0,
      prestigeMultiplier: 1.5,
      prestigeLabel: '白手起家',
      prestigeFlavor: '没人认识你，但每一次突破都算数。'
    },
    unicorn: {
      id: 'unicorn',
      name: '向光科技',
      tierName: 'B轮明星独角兽',
      desc: '明星AI独角兽，赛道黑马、融资充足。在青年人才中小有名气，名校与务实梯队均衡。',
      schoolWeights: { T0: 0.35, T1: 0.45, T2: 0.20 },
      archetypeWeights: {
        packaging_master: 1,
        hidden_genius: 1,
        overachiever: 1,
        gold_plated_hopper: 1,
        rebel_geek: 1,
        sincere_beginner: 1
      },
      salaryMultiplier: 1.0,
      cash: 10000,
      dailyCap: 600,
      badge: '独角兽',
      badgeColor: '#3075fa',
      /* 声望联动 v0.7.1：中庸剧本，起步刚够档 1「初露锋芒」，加分基准 */
      initialPrestige: 30,
      prestigeMultiplier: 1.0,
      prestigeLabel: '含着银汤匙',
      prestigeFlavor: '明星独角兽，行业略有耳闻。'
    },
    bigtech: {
      id: 'bigtech',
      name: '星云互娱 AI事业群',
      tierName: '头部大厂核心AI组',
      desc: '头部互联网大厂核心业务线，名校收割机。简历金光闪闪，但求职者期望薪资高，且充斥大厂镀金党与包装大师。',
      schoolWeights: { T0: 0.65, T1: 0.30, T2: 0.05 },
      archetypeWeights: {
        packaging_master: 1.8,
        hidden_genius: 1.0,
        overachiever: 1.3,
        gold_plated_hopper: 2.2,
        rebel_geek: 0.6,
        sincere_beginner: 0.6
      },
      salaryMultiplier: 1.25,
      cash: 16000,
      dailyCap: 900,
      badge: '大厂核心',
      badgeColor: '#722ed1',
      /* 声望联动 v0.7.1：大厂光环剧本，起点接近档 2，但加分打 7 折（评委觉得理所当然） */
      initialPrestige: 80,
      prestigeMultiplier: 0.7,
      prestigeLabel: '大厂光环',
      prestigeFlavor: '简历金光闪闪，但你的成绩有多少归你？'
    }
  };

  // 互联网/AI 与转行产品经理专业池（深度加权配置）
  // 重点倾斜：建筑学（高转行主力）、心理学、产品设计，兼顾计算机科班与多学科交叉背景
  const MAJOR_CONFIG = [
    // 1. 空间、建筑与工程转行主力 (~33.3%, 权重合计 48)
    { name: '建筑学', weight: 10, category: 'architecture_design', bonusSkills: ['空间系统推演', '复杂方案汇报', '多方协同对齐', '全周期项目把控'] },
    { name: '产品设计', weight: 8, category: 'architecture_design', bonusSkills: ['人机工学定义', '实体/数字体验', '可用性测试', '快速原型迭代'] },
    { name: '工业设计', weight: 7, category: 'architecture_design', bonusSkills: ['工业人机工程', '造型结构权衡', '三维曲面建模', '用户触点分析'] },
    { name: '交互设计', weight: 6, category: 'architecture_design', bonusSkills: ['信息架构梳理', '低代码原型', '微动效交互', '设计系统规范'] },
    { name: '数字媒体艺术', weight: 5, category: 'architecture_design', bonusSkills: ['视觉叙事表达', '多模态体验设计', '动效原型验证', '数字内容策划'] },
    { name: '自动化', weight: 4, category: 'engineering', bonusSkills: ['状态机逻辑', '闭环流程设计', '系统鲁棒性分析', '硬件接口对接'] },
    { name: '机械工程', weight: 3, category: 'engineering', bonusSkills: ['工程公差权衡', '边界条件推演', '物理样机评估', '严谨逻辑归因'] },
    { name: '城乡规划', weight: 3, category: 'architecture_design', bonusSkills: ['全局系统规划', '多方博弈对齐', '空间数据洞察', '长周期路线图'] },
    { name: '土木工程', weight: 2, category: 'engineering', bonusSkills: ['甘特图排期掌控', '极限抗压推进', '风险兜底预案', '现场敏捷应变'] },

    // 2. 人因、心理学与认知数理转行主力 (~20.8%, 权重合计 30)
    { name: '心理学', weight: 9, category: 'psychology_math', bonusSkills: ['用户心智模型', '认知偏差推演', '行为上瘾闭环', '量表深度访谈'] },
    { name: '应用心理学', weight: 5, category: 'psychology_math', bonusSkills: ['人因工程分析', '促单转化机制', '眼动实验评估', '同理心走查'] },
    { name: '数学与应用数学', weight: 6, category: 'psychology_math', bonusSkills: ['数学归纳建模', '策略算法归因', '边界异常推演', '严密逻辑论证'] },
    { name: '统计学', weight: 6, category: 'psychology_math', bonusSkills: ['A/B 显著性检验', '因果推断建模', '多维漏斗归因', '核心指标监控'] },
    { name: '工业工程', weight: 4, category: 'psychology_math', bonusSkills: ['运筹优化算法', '业务流程再造', '工时效能测算', '供应链调度'] },

    // 3. 计算机与信息技术科班 (~33.3%, 权重合计 48)
    { name: '计算机科学与技术', weight: 10, category: 'tech', bonusSkills: ['代码级逻辑对齐', '底层架构拆解', '高并发容灾思考', '技术可行性评估'] },
    { name: '软件工程', weight: 9, category: 'tech', bonusSkills: ['敏捷看板管理', 'UML 用例图建模', 'CI/CD 链路理解', 'API 接口规范'] },
    { name: '人工智能', weight: 8, category: 'tech', bonusSkills: ['Agent 编排框架', 'Prompt 精细调优', '大模型评测基线', '多模态协同'] },
    { name: '信息管理与信息系统', weight: 7, category: 'tech', bonusSkills: ['业务中台规划', '数据流图设计', 'ERP/CRM 架构', '企业数字化转型'] },
    { name: '数据科学与大数据技术', weight: 6, category: 'tech', bonusSkills: ['特征工程构建', '实时数仓链路', '推荐策略规划', 'SQL 高阶调优'] },
    { name: '智能科学与技术', weight: 5, category: 'tech', bonusSkills: ['多传感器融合', '边缘计算部署', '多模态感知策略', '智能交互协议'] },
    { name: '网络工程', weight: 3, category: 'tech', bonusSkills: ['弱网体验优化', '网络拓扑理解', '长连接保活机制', '安全风控边界'] },

    // 4. 商科、传播与出海跨界转行 (~12.5%, 权重合计 18)
    { name: '金融科技', weight: 5, category: 'business_media', bonusSkills: ['支付清算链路', '合规风控边界', '动态客单价模型', 'SaaS 定价推演'] },
    { name: '传播学与新媒体', weight: 4, category: 'business_media', bonusSkills: ['社交裂变机制', '文案情感共鸣', '社区冷启动', '短视频算法获客'] },
    { name: '电子商务', weight: 4, category: 'business_media', bonusSkills: ['供需分发机制', '履约逆向流程', '促销玩法规则', 'GMV 转化拆解'] },
    { name: '英语（跨文化出海）', weight: 3, category: 'business_media', bonusSkills: ['跨文化本土化', '海外隐私合规', '多语言文案调优', '海外用户习惯走查'] },
    { name: '国际经济与贸易', weight: 2, category: 'business_media', bonusSkills: ['跨境结算架构', '关税合规规则', '多币种账单体系', '海外渠道拓展'] }
  ];

  // 映射专业名称列表，保持对旧调用的完整兼容
  const MAJORS = MAJOR_CONFIG.map(m => m.name);

  // 跨专业转行求职者专属特色履历亮点模版
  const MAJOR_HIGHLIGHT_TEMPLATES = {
    '建筑学': [
      '五年建筑学系统化训练，擅长将复杂的空间动线与空间结构思维迁移至产品业务流设计。',
      '曾多次通宵主导大型方案竞标与多方评图对齐，抗压推进与高维方案演说能力极强。',
      '深谙“形式追随功能”，既重视视觉与交互美感，又对底层工程实现约束有极高敬畏。'
    ],
    '心理学': [
      '心理学背景加持，精通用户心智模型、认知偏差与成瘾奖励回路设计。',
      '独立完成过多组眼动追踪与深度用户深访实验，善于挖掘用户未被言说的隐藏诉求。',
      '擅长结合行为经济学设计促单转化机制，通过微交互有效降低用户认知阻力。'
    ],
    '应用心理学': [
      '应用心理学人因工程方向，专精用户可用性测试量表与注意力漏斗归因。',
      '善于将心理学归因理论转化为 A/B 实验假设，实验设计严谨且归因清晰。'
    ],
    '产品设计': [
      '产品设计科班出身，具备深厚的人机工学与数字/实体双重体验定义功底。',
      '熟练把控从概念草图、快速原型到高保真设计的全链路，注重微交互质感。',
      '擅长跨职能团队沟通，能够准确把控用户体验与商业/工程诉求的折中平衡。'
    ],
    '工业设计': [
      '工业设计背景，兼具硬件美学与软件信息架构，擅长智能硬件与软硬一体场景。',
      '对造型、材质与数字界面的整体感极其苛求，注重全流程品质闭环。'
    ],
    '土木工程': [
      '传统工科转行产品，极其注重甘特图排期推进、关键路径把控与应急兜底预案。'
    ],
    '机械工程': [
      '机械工科背景，逻辑推演缜密严苛，擅长拆解复杂状态机边界与异常容灾逻辑。'
    ],
    '自动化': [
      '自动化控制理论扎实，擅长复杂业务流程编排、闭环反馈机制与状态流转设计。'
    ],
    '英语（跨文化出海）': [
      '英语与跨文化沟通流利自然，熟悉海外用户使用习惯、本土化禁忌与海外合规。'
    ]
  };

  // 根据策划比例加权抽取专业
  function pickWeightedMajor() {
    const totalWeight = MAJOR_CONFIG.reduce((sum, m) => sum + m.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const m of MAJOR_CONFIG) {
      if (roll < m.weight) return m;
      roll -= m.weight;
    }
    return MAJOR_CONFIG[0];
  }

  // 岗位角色模板与技能方向池
  const ROLE_TEMPLATES = [
    {
      role: 'AI 产品实习生',
      tag: 'AI 产品',
      skills: ['Python', '用户研究', 'Prompt 工程', 'Agent 框架', '竞品分析', 'PRD 输出']
    },
    {
      role: 'AI 架构/产品实习生',
      tag: '技术硬核',
      skills: ['Python', 'SQL', 'RAG 检索增强', '向量数据库', '大模型微调', 'LangChain']
    },
    {
      role: '商业产品实习生',
      tag: '商业包装',
      skills: ['商业分析', 'Excel 建模', 'PPT 汇报', '竞品拆解', '数据挖掘', 'ROI 测算']
    },
    {
      role: 'AI 策略产品实习生',
      tag: '策略产品',
      skills: ['模型评测', 'Bad-case 归因', 'SQL', '召回重排', 'AB 实验', 'Prompt 调优']
    },
    {
      role: '全栈/产品实习生',
      tag: '全栈极客',
      skills: ['FastAPI', 'Vue/React', 'Docker', '大模型微调', 'Git 协作', 'TypeScript']
    },
    {
      role: 'C 端产品实习生',
      tag: '高潜探索',
      skills: ['Axure', '用户访谈', '竞品调研', 'PRD 文档', '体验走查', '数据埋点']
    },
    {
      role: 'AI 工具链产品实习生',
      tag: '开发工具',
      skills: ['Rust/Python', 'Git', 'CLI 开发', '代码审查', '自动化部署', 'CI/CD']
    },
    {
      role: '产品运营实习生',
      tag: '运营增长',
      skills: ['数据运营', '增长黑客', '活动策划', '用户分层', '漏斗分析', '社群裂变']
    },
    {
      role: 'AI 商业化产品实习生',
      tag: '商业变现',
      skills: ['商业分析', 'SQL', 'Python', '金融建模', 'ROI 分析', 'SaaS 定价']
    },
    {
      role: 'NLP 产品实习生',
      tag: 'NLP 深耕',
      skills: ['NLP', 'HuggingFace', '文本分类', 'Python', '语料标注', 'Prompt 测评']
    },
    {
      role: 'AI 体验设计实习生',
      tag: '体验极客',
      skills: ['Figma', 'Framer', '动效设计', 'CSS/JS', '设计系统', '原型交互']
    },
    {
      role: '增长产品实习生',
      tag: '增长猎手',
      skills: ['A/B Test', '埋点分析', 'SQL', 'GrowingIO', '漏斗分析', '留存优化']
    }
  ];

  // 六大原型素材库（保证随机候选人具有鲜明的人物调性与暗坑逻辑）
  const ARCHETYPE_TEMPLATES = {
    packaging_master: {
      terms: ['承诺 5 个月', '承诺 6 个月', '4–6 个月', '至少 5 个月'],
      exps: [
        '2 段互联网大厂产品/战略实习',
        '头部独角兽商业产品经历',
        '大厂战略创新业务实习',
        '校园创业项目合伙人/COO'
      ],
      intros: [
        '我的核心竞争力是能把底层的技术价值翻译成 CEO 听得懂的商业故事。',
        '擅长从顶层战略与商业生态视角解构产品，打造商业飞轮。',
        '推崇敏捷高效的交付框架，用结构化思维推动多模态矩阵协同赋能。',
        '我的目标不仅是做功能，而是通过端到端的业务赋能驱动核心指标暴涨。'
      ],
      highlights: [
        '自述曾主导某核心功能改版，撬动业务线综合转化率实现超 200% 暴增。',
        '擅长撰写大厂级商业计划书与 PPT 汇报，框架逻辑严密，视觉表达极其震撼。',
        '面试表达老道成熟，频繁使用“赋能”、“底座”、“飞轮”等行业高阶方法论词汇。',
        '曾负责跨多部门产品架构对齐，自称推动跨域多方资源向核心赛道深度倾斜。',
        '在校期间主导多项商业创业大赛并斩获全国级特等奖，答辩演说极具煽动力。',
        '简历视觉排版极具美感与大厂质感，但对底层调用指标与关键代码实现语焉不详。'
      ],
      hr: {
        hr: '官网投递的高分简历，PPT 框架与商科表达极其华丽。建议面试中深度追问技术落地与具体归因细节。',
        social: '小红书职场方法论博主，个人品牌与包装意识极强，务必交叉核实其真实产出与代码把控度。',
        peer: '前同事力荐的“高潜明星”，讲演感染力极强，但需注意防范其过度包装概念而落地执行乏力。'
      },
      secretTurnoverRisks: [
        '中高（极看重团队业务光环与大厂背书，若项目过于偏向底层琐碎执行，易心浮气躁寻求跳槽）',
        '高（热衷个人品牌与汇报展示，若缺少抛头露面的业务机会，很快会物色下一家大厂跳板）',
        '中（表面顺从但心气极高，如果团队无法为其简历提供亮眼背书，留存期将大打折扣）'
      ]
    },
    hidden_genius: {
      terms: ['6 个月及以上', '至少 6 个月', '可实习 6-9 个月', '长期稳定（可转正）'],
      exps: [
        '开源项目核心贡献者 (500+ Stars)',
        '国家级重点实验室算法核心开发',
        '独立全栈开发者 / 技术博客作者',
        '头部 AI 团队大模型工程实习'
      ],
      intros: [
        '比起浮夸的大词与概念包装，我更在乎底层系统能否真正形成稳定闭环。',
        '我习惯先把 baseline 跑到 SOTA 附近再讨论产品方案，而不是反过来。',
        '善于在工程妥协与技术极致之间寻找最优解，把复杂问题拆解成优雅代码。',
        '用严谨的数据指标和真实测评驱动产品迭代，对伪需求有天然的技术抗体。'
      ],
      highlights: [
        '在 GitHub 独立开源轻量级 RAG 检索与重排工具，获数百开发者 Star 收藏。',
        '手写 BGE-Reranker 精排脚本，有效解决长文本上下文截断与模型幻觉召回。',
        '简历质朴无多余修饰，但技术细节与评测参数极其严谨，对底层架构了如指掌。',
        '独立复现多篇顶会论文核心算法，并在千万级语料集上跑通微调与剪枝。',
        '面对开放式工程难题能迅速给出可量化的妥协方案与阶段性 MVP 交付节点。',
        '技术视野前瞻且极为务实，擅长利用开源生态快速搭建低成本高可用验证管道。'
      ],
      hr: {
        hr: '校招官网投递中难得一见的纯技术派选手，简历朴实无大词，但技术附件代码质量惊人。',
        social: '技术社区与论坛深潜的极客，被团队偶然挖掘，实战代码与架构水平远超同级实习生。',
        peer: '实验室学长实名推荐的“宝藏扫地僧”，性格低调社恐，但技术压制力极强。'
      },
      secretTurnoverRisks: [
        '极低（外部诱惑极低，专注技术沉淀与务实落地，稳定性极高，转正意愿非常强烈）',
        '低（导师不限制实习时间，渴望在一个靠谱的产品团队中从 0 到 1 陪伴产品成长）',
        '极低（只要团队技术氛围纯粹且尊重客观规律，能够长期稳定留存甚至成为团队支柱）'
      ]
    },
    overachiever: {
      terms: ['整整 6 个月（随时待命）', '至少 6 个月', '全职 6 个月以上', '承诺 6 个月（课业已满）'],
      exps: [
        '国家奖学金 / 专业第一名满绩点',
        'ACM / 挑战杯全国金奖团队主力',
        '2 段高强度大厂敏捷迭代实习',
        '校级科创中心负责人'
      ],
      intros: [
        '我的字典里没有拖延，只要有紧急任务，我随时可以在企业微信秒级响应！',
        '连续通宵赶工对我来说是家常便饭，只要能保证交付节点，我愿全力以赴。',
        '喜欢高目标与极限工期的挑战，享受突破极限把不可能变成可能的成就感。',
        '做事永远提前交卷，不仅做好本职工作，还会主动梳理上下游交接文档。'
      ],
      highlights: [
        '大学四年专业绩点前 1%，多次包揽国家奖学金与国家级科创挑战赛特等奖。',
        '曾为了完成上线前全量数据清洗连续通宵两个周末，独立打标数千组测评问答。',
        '执行力极度惊人，交付物格式规整且自带详尽的排查日志与兜底应急预案。',
        '具有极强的时间管理能力，多任务并行推进时仍能保证零延期、零漏项交付。',
        '对待工作有如自律机器，面对极度枯燥重复的底层攻坚任务依然能保质保量完成。',
        '主动学习意愿极其狂热，两周内即可啃完团队内部所有业务文档与代码规范。'
      ],
      hr: {
        hr: '顶级名校综合排名第一的超级卷王，执行力爆表。需要主讲人引导其建立合理的工作负荷保护。',
        social: '社交网络上著名的自律打卡学霸，日程规划井井有条，交付节奏快到令人咋舌。',
        peer: '同门师兄力荐的“交付推土机”，随叫随到，是全团队最渴望的爆肝尖兵。'
      },
      secretTurnoverRisks: [
        '中（虽然当前展现出极致的热情与执行力，但长期单向透支精力极易迅速积攒燃尽值引发突然辞职）',
        '中高（抗压阈值虽高但容易因追求完美而自我内耗，若得不到及时的正向反馈易心力衰竭）',
        '中（自我要求极高，一旦发现团队产出效率低下或陷入低效内耗，容易产生失望心理）'
      ]
    },
    gold_plated_hopper: {
      terms: ['承诺 5 个月', '承诺 6 个月', '至少 4 个月', '承诺 5–6 个月'],
      exps: [
        '字节跳动 / 腾讯暑期产品实习',
        '知名一线独角兽核心增长实习',
        '外企咨询 / 顶级投行商业分析实习',
        '大厂战投 / 前沿实验室研究实习'
      ],
      intros: [
        '希望借助一线前沿业务的磨砺，将顶级大厂的成熟方法论在创业团队落地生根。',
        '我看重向光科技在 AI Agent 赛道的前瞻视野，期待在此产出亮眼的标杆案例。',
        '善于在大厂规整流程与创业快速试错之间找到平衡，为团队注入规范化打法。',
        '注重以数据为依托推进产品决策，坚信商业化闭环才是检验产品价值的唯一标准。'
      ],
      highlights: [
        '具备知名大厂一线核心业务段实习背书，经历真实完整，商业视野开阔。',
        '熟练运用火山引擎 / GrowingIO 等顶级 A/B 实验平台，独立主导过多组实验设计。',
        '英文口语与跨文化表达流利顺畅，能无障碍对齐跨国业务与高端行业研讨。',
        '谈吐老练圆滑，面对压力面试与场景追问对答如流，极擅长管理面试官预期。',
        '深谙大厂职场沟通之道，汇报总结提纲挈领，善于营造令人信服的个人专业形象。',
        '口头保证实习时间极其充裕，但言谈之间时常流露出对秋招顶级大厂提前批的关注。'
      ],
      hr: {
        hr: '官网投递的顶级光鲜档案，大厂履历挑不出毛病。需严密防范其 8-9 月秋招拿到意向书后立刻跑路。',
        social: '小红书高赞求职干货作者，履历与谈吐无可挑剔，但其核心诉求很可能只是积累短期履历背书。',
        peer: '同行前同事内推的精英学弟/学妹，能力与眼界极高，但需评估其实际有效在岗时长。'
      },
      secretTurnoverRisks: [
        '极高（秋招提前批主力目标为头部一线大厂，预计 2-3 个月拿到意向书后将直接提前离职）',
        '高（口头承诺 6 个月，但一旦大厂校招通道开启，将把主要精力切换至刷题与笔试面试）',
        '极高（追求履历光环最大化，把当前岗位视为秋招前的缓冲跳板，留存意愿极其脆弱）'
      ]
    },
    rebel_geek: {
      terms: ['4–6 个月', '至少 5 个月', '5 个月', '可做满一学期'],
      exps: [
        '开源工具作者 (CLI 获 600+ Stars)',
        '前沿 AI 社区核心代码架构师',
        '极客挑战赛顶级战队队长',
        '某知名开源设计系统/全栈模块贡献者'
      ],
      intros: [
        '大部分所谓的敏捷迭代都是在给拍脑袋伪需求擦屁股，我不做糊弄用户的垃圾功能。',
        '如果一个产品不能切中真实痛点，堆砌再多花哨交互和套壳概念也是在浪费生命。',
        '我更愿意用代码和真实延时数据说话，坚信极致的技术性能才能带来极致体验。',
        '研发如果说做不了，把底层架构和调用链拉出来，我写个 Demo 现场证明给他们看。'
      ],
      highlights: [
        '用 Rust / Python 编写 CLI 效率神器，开源社区数百 Stars，以严苛性能著称。',
        '极度反感没有数据支撑的虚妄假设，敢于在评审会上当面据理力争驳斥伪需求。',
        '全栈能力极为扎实，前后端工程、Docker 部署与 Agent 编排皆能一手包办。',
        '经常在社交平台或技术博客撰写犀利的架构测评，指出多款知名大厂产品的隐蔽 Bug。',
        '具备极高的技术品味，对粗制滥造的架构设计和不合规范的脏代码有生理性排斥。',
        '虽然性格棱角分明、言辞锋利，但面对真正有价值的硬骨头技术难点会通宵死磕。'
      ],
      hr: {
        hr: '个性极其鲜明的技术刺头，简历里附带犀利的技术批评，虽然难管，但技术战力极为硬核。',
        social: '技术圈小有名气的“暴躁老哥/姐”，代码水平过硬，可作为秘密武器带去研发评审会正面刚。',
        peer: '技术组同学点名想挖过来的硬核伙伴，逻辑缜密到可怕，对开发同学有天然的逻辑压制力。'
      },
      secretTurnoverRisks: [
        '中（对团队技术审美与话语权要求极高，若遭遇专断拍脑袋或被强推伪需求会愤而辞职）',
        '中高（讨厌虚伪的形式主义会议与冗长汇报，若日常工作充斥繁文缛节极易离职）',
        '中（只要给予充分的技术信任并能跟上其思考节奏，其战斗力与留存率将非常可观）'
      ]
    },
    sincere_beginner: {
      terms: ['6 个月及以上', '长期实习（可达1年）', '至少 6 个月', '直至毕业（可转正）'],
      exps: [
        '校融媒体中心 / 团委产品骨干',
        '院系科协技术部负责人',
        '初创团队产品体验实习生',
        '自发完成多份万字深度竞品调研'
      ],
      intros: [
        '我目前的经验可能还不够丰富，但我有最充沛的求知欲，愿意从最基础的琐事踏实做起！',
        '比起不懂装懂，我更愿意坦诚短板，并抓住每一个向 Mentor 请教学习的机会。',
        '我喜欢观察用户的真实使用细节，希望用真诚和共情做出真正温暖人心的产品。',
        '不挑活、不怕累，只要能学到真正做产品的真本事，哪怕做打杂工作也会全力以赴。'
      ],
      highlights: [
        '面对不懂的技术细节从不敷衍掩饰，能诚恳请教并在课后自学开源代码完整跑通。',
        '曾独立完成 12 份深度用户访谈与体验走查，记录文档详实规整，观察极其细腻。',
        '学习与吸收速度惊人，善于复盘总结，被指出问题后能迅速纠偏并形成防错手册。',
        '团队协作中极具利他精神，主动承担会议纪要整理、测试账号分发等辅助支持工作。',
        '性格温和谦逊，抗压韧性极佳，对团队给予的指导与信任抱有极高的感恩之心。',
        '具备出色的同理心，对用户体验中的卡点极其敏感，能提出许多充满灵气的人文细节。'
      ],
      hr: {
        hr: '简历朴实真挚的高潜苗子，虽无光鲜大厂背书，但诚恳与自驱力极其难得，堪称门徒首选。',
        social: '求职自荐信写得极为走心，认真体验了我们产品并提出了 10 条建设性建议，态度极佳。',
        peer: '校友群里发现的宝藏新人，人品极正、踏实肯干且完全不浮躁，适合团队长期培养。'
      },
      secretTurnoverRisks: [
        '极低（极度珍惜实习机会与导师指导，对团队忠诚度与归属感极高，几乎零跑路风险）',
        '极低（外部诱惑免疫，渴望从一而终跟完一个产品的完整生命周期，转正意向极度明确）',
        '低（只要导师愿意耐心带教并给予成长空间，会全力以赴成为团队最值得信赖的左膀右臂）'
      ]
    }
  };

  // 辅助工具函数
  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickN(arr, n) {
    const copy = [...arr];
    const result = [];
    for (let i = 0; i < n && copy.length > 0; i++) {
      const idx = Math.floor(Math.random() * copy.length);
      result.push(copy.splice(idx, 1)[0]);
    }
    return result;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // 单个候选人随机程序化组装
  function generateRandomCandidate(id, portraitId, archetypeId, channel, usedNames, companyTier = 'unicorn') {
    const compConfig = COMPANY_TIERS[companyTier] || COMPANY_TIERS.unicorn;
    const gender = PORTRAIT_GENDERS[portraitId] || (portraitId % 2 === 0 ? '女' : '男');
    
    // 物理立绘与姓名严格一一对应（152 位实习生候选人拥有专属固定姓名，绝不重名，绝不带数字编号）
    const candidateName = PORTRAIT_NAME_MAP[portraitId] || (gender === '女' ? (FEMALE_NAMES[id % FEMALE_NAMES.length] || '女生') : (MALE_NAMES[id % MALE_NAMES.length] || '男生'));
    usedNames.add(candidateName);

    // 院校抽取与层级（依据公司层次加权）
    const tierRoll = Math.random();
    const sw = compConfig.schoolWeights || { T0: 0.35, T1: 0.45, T2: 0.20 };
    let schoolTier = 'T1';
    if (tierRoll < sw.T0) schoolTier = 'T0';
    else if (tierRoll < sw.T0 + sw.T1) schoolTier = 'T1';
    else schoolTier = 'T2';
    const school = pickOne(SCHOOL_TIERS[schoolTier]);

    // 专业加权抽取与角色方向
    const majorObj = pickWeightedMajor();
    const major = majorObj.name;
    const roleTpl = pickOne(ROLE_TEMPLATES);

    // 技能抽取：从岗位模板抽取基础技能，并有机融入 1 项专业背景技能
    const roleSkills = pickN(roleTpl.skills, randomInt(3, 4));
    if (majorObj.bonusSkills && majorObj.bonusSkills.length > 0) {
      const bonus = pickOne(majorObj.bonusSkills);
      if (!roleSkills.includes(bonus)) {
        roleSkills.push(bonus);
      }
    }
    const skills = roleSkills;

    // 薪资根据高校档次微调，并受公司层次乘数调节
    let baseSalary = [200, 240];
    if (schoolTier === 'T0') {
      baseSalary = pickOne([[240, 280], [250, 300], [260, 320]]);
    } else if (schoolTier === 'T1') {
      baseSalary = pickOne([[190, 220], [200, 240], [210, 250]]);
    } else {
      baseSalary = pickOne([[160, 190], [170, 200], [180, 210]]);
    }
    const mult = compConfig.salaryMultiplier || 1.0;
    const sMin = Math.round((baseSalary[0] * mult) / 10) * 10;
    const sMax = Math.round((baseSalary[1] * mult) / 10) * 10;
    const salary = `${sMin}–${sMax} 元 / 天`;

    // 原型基准与个体离散微调
    const baseArch = ARCHETYPES[archetypeId] || ARCHETYPES.sincere_beginner;
    const tpl = ARCHETYPE_TEMPLATES[archetypeId] || ARCHETYPE_TEMPLATES.sincere_beginner;

    // 真实能力值在原型基准上随机偏移 (±8~12)
    const realAbilities = {
      product: clamp(baseArch.realAbilities.product + randomInt(-8, 10), 20, 99),
      ai: clamp(baseArch.realAbilities.ai + randomInt(-8, 10), 20, 99),
      data: clamp(baseArch.realAbilities.data + randomInt(-8, 10), 20, 99),
      execution: clamp(baseArch.realAbilities.execution + randomInt(-8, 10), 20, 99)
    };

    // 隐藏心智属性在原型基准上随机微调 (±5~8)
    const randomizedArch = {
      ...baseArch,
      honesty: clamp(baseArch.honesty + randomInt(-6, 6), 10, 99),
      ambition: clamp(baseArch.ambition + randomInt(-6, 6), 10, 99),
      stress: clamp(baseArch.stress + randomInt(-6, 6), 10, 99),
      stability: clamp(baseArch.stability + randomInt(-6, 6), 10, 99),
      realAbilities
    };

    const highlights = pickN(tpl.highlights, 3);
    // 如果该专业有转行/专业特色亮点，将第3条履历亮点替换为特色亮点，增强求职背景真实感
    if (MAJOR_HIGHLIGHT_TEMPLATES[major] && MAJOR_HIGHLIGHT_TEMPLATES[major].length > 0) {
      highlights[2] = pickOne(MAJOR_HIGHLIGHT_TEMPLATES[major]);
    }
    const intro = pickOne(tpl.intros);
    const hrComment = (tpl.hr && tpl.hr[channel]) || tpl.hr.hr;
    const secretTurnoverRisk = pickOne(tpl.secretTurnoverRisks);
    const term = pickOne(tpl.terms);
    const exp = pickOne(tpl.exps);
    const portraitSheet = PORTRAIT_SHEETS[Math.floor(portraitId / 6)];
    const age = portraitSheet === 15 || portraitSheet === 16 ? randomInt(16, 20) : randomInt(20, 24);

    return ensureRarity({
      id,
      portraitId,
      name: candidateName,
      age,
      gender,
      school,
      schoolTier,
      major,
      role: roleTpl.role,
      channel,
      archetypeId,
      archetype: randomizedArch,
      tag: roleTpl.tag,
      skills,
      term,
      salary,
      exp,
      intro,
      highlights,
      hr: hrComment,
      secretTurnoverRisk,
      state: '待面试',
      discoveries: [],
      interviewSuspicion: 0,
      ratings: null,
      notes: ''
    });
  }

  // 根据立绘槽位数量生成整局人才池，原型与渠道按公司层次权重定制分配。
  function buildTalentPool(forceRandom = true, companyTier = 'unicorn') {
    if (typeof forceRandom === 'string') {
      companyTier = forceRandom;
      forceRandom = true;
    }
    const compConfig = COMPANY_TIERS[companyTier] || COMPANY_TIERS.unicorn;

    if (!forceRandom && CANDIDATE_SEEDS && CANDIDATE_SEEDS.length) {
      return CANDIDATE_SEEDS.map((seed, idx) => {
        const arch = ARCHETYPES[seed.archetypeId] || ARCHETYPES.sincere_beginner;
        return ensureRarity({
          ...seed,
          id: idx,
          archetype: arch,
          state: '待面试',
          discoveries: [],
          interviewSuspicion: 0,
          ratings: null,
          notes: ''
        });
      });
    }

    const usedNames = new Set();
    const poolSize = CANDIDATE_PORTRAIT_IDS.length;

    // 1. 按公司层次的原型加权构建原型候选池
    const archWeights = compConfig.archetypeWeights || {};
    const weightedArchPool = [];
    for (const k of ARCHETYPE_KEYS) {
      const weight = Math.max(1, Math.round((archWeights[k] ?? 1) * 10));
      for (let w = 0; w < weight; w++) weightedArchPool.push(k);
    }
    const archetypePool = Array.from({ length: poolSize }, () => pickOne(weightedArchPool));
    const shuffledArchetypes = shuffle(archetypePool);

    // 2. 按立绘总人数均衡分配三大渠道，随机打乱。
    const channels = ['hr', 'social', 'peer'];
    const channelPool = Array.from({ length: poolSize }, (_, i) => channels[i % channels.length]);
    const shuffledChannels = shuffle(channelPool);

    // 3. 每个立绘槽位生成一位候选人，单局不重复。
    const pool = [];
    for (let i = 0; i < poolSize; i++) {
      const candidate = generateRandomCandidate(
        i,
        CANDIDATE_PORTRAIT_IDS[i], // 候选人 id 连续，立绘槽位可跳过组织 NPC
        shuffledArchetypes[i],
        shuffledChannels[i],
        usedNames,
        companyTier
      );
      pool.push(candidate);
    }

    return pool;
  }


  // ==========================================
  // 全量候选人固定种子库（保留 24 位核心初始档案作为基线参考）
  // ==========================================
  const CANDIDATE_SEEDS = [
    {
      id: 0,
      portraitId: 0,
      name: '林子涵',
      age: 22,
      gender: '女',
      school: '清华大学',
      schoolTier: 'T0',
      major: '计算机科学与技术',
      role: 'AI 产品实习生',
      channel: 'hr',
      archetypeId: 'gold_plated_hopper',
      tag: 'AI 产品',
      skills: ['Python', '用户研究', 'Prompt 工程', 'Agent 框架'],
      term: '6 个月及以上',
      salary: '220–260 元 / 天',
      exp: '1 段大厂暑期实习',
      intro: '希望把对 AI 的好奇，变成真正有人使用的顶尖产品。',
      highlights: [
        '主导校园 AI 问答 Agent 原型设计，主干链路召回率提升 22%。',
        '熟悉大模型 API 调用与微调评测，独立输出 2 份竞品深度调研。',
        '英语六级 612 分，有较好的跨团队英文技术文档阅读能力。'
      ],
      hr: '清华背景，简历无可挑剔，口头表达极佳。建议重点确认秋招精力分配与实际稳定实习期。',
      secretTurnoverRisk: '高（9月秋招提前批开启后大概率跑路，预计实际留存 2~3 个月）'
    },
    {
      id: 1,
      portraitId: 1,
      name: '张予墨',
      age: 21,
      gender: '男',
      school: '北京邮电大学',
      schoolTier: 'T1',
      major: '软件工程',
      role: 'AI 架构/产品实习生',
      channel: 'social',
      archetypeId: 'hidden_genius',
      tag: '技术硬核',
      skills: ['Python', 'SQL', 'RAG 检索增强', '向量数据库'],
      term: '至少 6 个月',
      salary: '180–200 元 / 天',
      exp: '开源项目核心贡献者',
      intro: '比起大词与漂亮的概念包装，我更在乎技术底层能否真正闭环。',
      highlights: [
        '在 GitHub 开源本地轻量级 RAG 检索工具（获 400+ Stars）。',
        '手写 BGE-Rerank 重排脚本，解决长文本上下文截断与幻觉召回。',
        '简历未写浮夸大词，但对真实业务调优极其内行。'
      ],
      hr: '小红书技术复盘帖被挖掘的野生极客，性格稍偏内向，但代码与实操能力极强。',
      secretTurnoverRisk: '低（专注技术沉淀，非常稳定，预计能干满甚至转正）'
    },
    {
      id: 2,
      portraitId: 2,
      name: '李明轩',
      age: 23,
      gender: '男',
      school: '上海交通大学',
      schoolTier: 'T0',
      major: '信息管理与工业工程',
      role: '产品实习生',
      channel: 'peer',
      archetypeId: 'packaging_master',
      tag: '商业包装',
      skills: ['Figma', '商业化分析', '多模态产品', '全栈思维'],
      term: '承诺 5 个月',
      salary: '240–280 元 / 天',
      exp: '2 段明星初创实习',
      intro: '致力于通过前沿 AI 架构赋能全链路业务场景，打造颠覆性体验。',
      highlights: [
        '号称“全栈主导某多模态 Agent 矩阵建设”，推动 MAU 翻倍。',
        '精通 PPT 汇报与高层商业宣讲，行业术语储备极其充沛。',
        '自封“懂技术的 PM”，参加过多项商业创新挑战赛并获奖。'
      ],
      hr: '隔壁组力荐，汇报非常漂亮。但有同事反映其实操任务经常推给研发，技术实现经不起追问。',
      secretTurnoverRisk: '中（极度看重团队名气，若被分配杂活或受批评易离职）'
    },
    {
      id: 3,
      portraitId: 3,
      name: '陈雨晴',
      age: 20,
      gender: '女',
      school: '同济大学',
      schoolTier: 'T1',
      major: '智能交互设计',
      role: 'UI/UX 体验实习生',
      channel: 'social',
      archetypeId: 'sincere_beginner',
      tag: '体验设计',
      skills: ['Figma', '交互原型', '可用性测试', '用户共情'],
      term: '6–8 个月',
      salary: '160–190 元 / 天',
      exp: '校内创新实验室',
      intro: '好的设计不需要用户费心思考，我很清楚自己经验尚浅，但我学得很快！',
      highlights: [
        '独立为校内失物招领系统设计完整交互流，日均访问突破 3000。',
        '经常在小红书分享“AI 时代的人机交互反思”笔记，态度极其诚恳。',
        '承认目前在大型商业项目上经验有限，但已熟练掌握设计系统规范。'
      ],
      hr: '直招私信里沟通体验极好的一位同学，态度极度端正，忠诚度极高，适合当作核心门徒培养。',
      secretTurnoverRisk: '极低（只要 Mentor 悉心指导，忠诚度拉满）'
    },
    {
      id: 4,
      portraitId: 4,
      name: '王浩然',
      age: 22,
      gender: '男',
      school: '浙江大学',
      schoolTier: 'T0',
      major: '计算机科学',
      role: 'AI Agent 研发实习生',
      channel: 'hr',
      archetypeId: 'overachiever',
      tag: '高能卷王',
      skills: ['Python', 'LangChain', 'FastAPI', '高并发压测'],
      term: '整整 6 个月',
      salary: '220–250 元 / 天',
      exp: '国家奖学金 / 竞赛金牌',
      intro: '不怕任务多，就怕成长慢。今晚的需求今晚通宵也能跑完！',
      highlights: [
        '本科期间连续三年专业第一，多次在各类算法与工程竞赛中夺金。',
        '曾在实验室连续奋战 30 天交付某重点科研数据评测流水线。',
        '随叫随到，主动承诺接受高强度加班与多线程紧急任务。'
      ],
      hr: '标准的学霸卷王，战斗力极度充沛。但需警惕情绪燃尽机制，防止过度承压导致崩溃。',
      secretTurnoverRisk: '低（但“燃尽值”过载时容易产生突发离职危机）'
    },
    {
      id: 5,
      portraitId: 5,
      name: '周子墨',
      age: 22,
      gender: '男',
      school: '南京大学',
      schoolTier: 'T1',
      major: '人工智能与电子工程',
      role: 'AI 架构与产品实习生',
      channel: 'peer',
      archetypeId: 'rebel_geek',
      tag: '极客刺头',
      skills: ['模型微调', 'Prompt 逆向', '架构评测', '技术互怼'],
      term: '4–6 个月',
      salary: '250–300 元 / 天',
      exp: '隔壁核心研发组现任实习生',
      intro: '“如果一个需求在技术上根本讲不通，那再华丽的 PRD 也只是废纸。”',
      highlights: [
        '在隔壁业务线实习 4 个月，因经常在评审会上公开反驳不合理需求闻名。',
        '技术极其硬核，曾当场指出研发架构方案中的 3 个致命逻辑死锁。',
        '愿意转组的原因是：“现在的老板根本不懂大模型，净提伪需求。”'
      ],
      hr: '隔壁组的绝对技术主力，挖他会显著降低隔壁负责人的好感度，但带他上研发评审会战力爆表。',
      secretTurnoverRisk: '中（极度看重产品决策的专业度，不耐受官僚作风）'
    },
    {
      id: 6,
      portraitId: 6,
      name: '郭一凡',
      age: 21,
      gender: '男',
      school: '华中科技大学',
      schoolTier: 'T1',
      major: '计算机科学与技术',
      role: '数据分析实习生',
      channel: 'hr',
      archetypeId: 'hidden_genius',
      tag: '数据透视',
      skills: ['SQL', 'Python', 'A/B Test', '数据清洗', '因果推断'],
      term: '5 个月',
      salary: '190–220 元 / 天',
      exp: '校园电商数据分析',
      intro: '不把数据做成装饰品，我习惯用指标归因发现隐藏的业务陷阱。',
      highlights: [
        '独立通过埋点清洗，揪出校园二手平台 38% 的虚假刷量流量。',
        '熟悉双重差分模型与因果推断，自学熟练掌握 Python 数据栈。'
      ],
      hr: '专业实力极强，表达言简意赅，对虚浮概念有天然免疫力。',
      secretTurnoverRisk: '低（作风低调务实）'
    },
    {
      id: 7,
      portraitId: 7,
      name: '沈曼宁',
      age: 22,
      gender: '女',
      school: '复旦大学',
      schoolTier: 'T0',
      major: '新闻传播/跨界产品',
      role: 'AI 社区产品实习生',
      channel: 'social',
      archetypeId: 'packaging_master',
      tag: '概念先锋',
      skills: ['用户共创', '新媒体裂变', '文案包装', '活动企划'],
      term: '承诺 6 个月',
      salary: '200–230 元 / 天',
      exp: '头部自媒体核心主笔',
      intro: '懂用户情绪的人，才能在这个 AI 狂潮里定义最性感的产品形态。',
      highlights: [
        '产出过多篇 10w+ AI 趋势深度拆解，对行业大厂动态如数家珍。',
        '自述“深度协同研发定义爆款”，但实际并未接触过真实生产环境代码。'
      ],
      hr: '自媒体影响力很大，很会造势。需要确认她能否坐冷板凳写细致的需求文档。',
      secretTurnoverRisk: '高（更热衷于打造个人 IP，易被外部挖角）'
    },
    {
      id: 8,
      portraitId: 8,
      name: '赵一鸣',
      age: 22,
      gender: '男',
      school: '卡耐基梅隆大学(CMU)',
      schoolTier: 'T0',
      major: '人工智能与人机交互',
      role: 'AI 前沿产品实习生',
      channel: 'hr',
      archetypeId: 'gold_plated_hopper',
      tag: '海归精英',
      skills: ['LLM Eval', '多智能体协同', '英文论文调研', 'Python'],
      term: '承诺 4 个月',
      salary: '280–320 元 / 天',
      exp: '硅谷 AI 初创远程实习',
      intro: '希望结合硅谷前沿技术视野，探索国内具身智能与大模型应用落地。',
      highlights: [
        '参与过斯坦福相关开源多智能体评估框架的代码适配。',
        '英文表达流畅，熟悉顶级学术会议最新论文趋势。'
      ],
      hr: '背景极度光鲜，对薪酬和团队技术栈要求极高。预计短期暑期实习后返美。',
      secretTurnoverRisk: '极高（开学前必然离职，绝无转正可能）'
    },
    {
      id: 9,
      portraitId: 9,
      name: '许青青',
      age: 21,
      gender: '女',
      school: '深圳大学',
      schoolTier: 'T2',
      major: '电子商务',
      role: '用户运营/产品实习生',
      channel: 'social',
      archetypeId: 'sincere_beginner',
      tag: '高潜务实',
      skills: ['用户访谈', '社群运营', '需求收集', 'Figma'],
      term: '能做 8 个月',
      salary: '150–180 元 / 天',
      exp: '本地初创公司社群助手',
      intro: '虽然不是名校计算机科班，但我跟过 100+ 真实用户的痛点反馈！',
      highlights: [
        '深谙本地生活与年轻用户喜好，极度耐烦，沟通共情力极强。',
        '每天主动写产品体验日记，对界面细节非常敏感。'
      ],
      hr: '深大本地学生，通勤极方便，稳定性极高，愿意从最基础打杂做起。',
      secretTurnoverRisk: '极低（非常珍惜大厂实习机会）'
    },
    {
      id: 10,
      portraitId: 10,
      name: '徐云峰',
      age: 23,
      gender: '男',
      school: '西安电子科技大学',
      schoolTier: 'T1',
      major: '网络与信息安全',
      role: 'AI 安全与评测实习生',
      channel: 'peer',
      archetypeId: 'rebel_geek',
      tag: '越狱极客',
      skills: ['大模型越狱测试', 'Red Teaming', 'Python', 'Prompt 注入'],
      term: '5 个月',
      salary: '240–280 元 / 天',
      exp: 'CTF 网络安全战队主力',
      intro: '“你们现在的模型对恶意注入防御几乎为零，我 5 分钟就能把它玩崩。”',
      highlights: [
        '曾在全国网络安全比赛中斩获特等奖，专注于大模型攻击防御。',
        '主动挑刺能力极强，在内测阶段是防范灾难性 Bug 的神级助手。'
      ],
      hr: '安全组同事转介过来的怪才，性格狂傲，但挑刺能力无人能及。',
      secretTurnoverRisk: '中（需给予充足的技术自由度）'
    },
    {
      id: 11,
      portraitId: 11,
      name: '陆家骏',
      age: 22,
      gender: '男',
      school: '哈尔滨工业大学',
      schoolTier: 'T1',
      major: '自动化',
      role: 'AI 流程自动化实习生',
      channel: 'hr',
      archetypeId: 'overachiever',
      tag: '全能战车',
      skills: ['Python', 'RPA', '工作流编排', '数据抓取'],
      term: '6 个月',
      salary: '200–240 元 / 天',
      exp: '工业互联网横向课题',
      intro: '凡是重复超过两次的事情，我都习惯写脚本把它彻底自动化。',
      highlights: [
        '曾为实验室搭建自动化数据标注管道，节省了 4 个人力工时。',
        '纪律性极强，交付代码几乎没有语法低级错误。'
      ],
      hr: '哈工大务实学风，执行力极强，是团队不可多得的基石型选手。',
      secretTurnoverRisk: '低（忠诚沉稳）'
    },
    // ======= 第二批：portraitId 12-17（男）& 18-23（女）=======
    {
      id: 12,
      portraitId: 12,
      name: '何宇轩',
      age: 20,
      gender: '男',
      school: '武汉大学',
      schoolTier: 'T1',
      major: '信息管理与信息系统',
      role: '知识管理产品实习生',
      channel: 'social',
      archetypeId: 'sincere_beginner',
      tag: '知识管理',
      skills: ['Notion', '知识图谱', '需求文档', 'Figma'],
      term: '7 个月',
      salary: '160–190 元 / 天',
      exp: '校图书馆数字化项目',
      intro: '我做过的事不算多，但每一件都是从头理清楚、认真交付的。',
      highlights: [
        '独立为武大图书馆搭建馆藏数字化检索原型，日均使用人次 800+。',
        '自学 Notion 数据库与知识图谱基础，输出过 3 份详细的竞品分析报告。',
        '承认缺乏大厂实战经验，但已经把 AI 知识助手类产品体验了个遍。'
      ],
      hr: '小红书帖子被团队注意到的勤奋男生，文字表达清晰，态度极好，适合手把手带。',
      secretTurnoverRisk: '极低（非常珍惜实习机会，且武汉通勤方便可远程）'
    },
    {
      id: 13,
      portraitId: 13,
      name: '吴启铭',
      age: 21,
      gender: '男',
      school: '中国科学技术大学',
      schoolTier: 'T0',
      major: '计算机科学与技术',
      role: 'AI 推理引擎实习生',
      channel: 'hr',
      archetypeId: 'hidden_genius',
      tag: '推理内核',
      skills: ['C++', 'ONNX', '模型量化', 'TensorRT', 'Python'],
      term: '6 个月',
      salary: '200–240 元 / 天',
      exp: '中科大先研院课题组',
      intro: '我不太会包装自己，但模型推理加速这块，我确实跑通了不少别人跑不通的东西。',
      highlights: [
        '在先研院独立完成 7B 模型的 INT4 量化部署，推理延迟降低 62%。',
        '对 CUDA 底层调度和算子融合有实操经验，非纸上谈兵型选手。',
        '简历极度朴素，GitHub 项目 README 写得比简历详细十倍。'
      ],
      hr: '典型的中科大理工闷骚天才，面试时话不多但每句都在点上，技术深度远超简历。',
      secretTurnoverRisk: '低（沉浸技术，对外部诱惑免疫）'
    },
    {
      id: 14,
      portraitId: 14,
      name: '方锐',
      age: 21,
      gender: '男',
      school: '东南大学',
      schoolTier: 'T1',
      major: '人工智能',
      role: '数据产品实习生',
      channel: 'peer',
      archetypeId: 'overachiever',
      tag: '数据引擎',
      skills: ['Python', 'SQL', '数据看板', 'Tableau', 'ETL'],
      term: '6 个月',
      salary: '190–220 元 / 天',
      exp: '东大数据科学实验室',
      intro: '交给我的指标追踪任务，我从来没有漏过一天数据更新。',
      highlights: [
        '独立为实验室搭建实时科研产出看板，覆盖 12 个课题组 200+ 指标。',
        '连续两学期满绩点，同时兼任实验室数据管理员，零失误交付。',
        '擅长把复杂数据清洗成"老板能直接看"的可视化图表。'
      ],
      hr: '隔壁数据组同事推荐的靠谱学弟，执行力强到令人发指，但建议关注其休息情况。',
      secretTurnoverRisk: '低（但高压持续 3 个月以上有燃尽风险）'
    },
    {
      id: 15,
      portraitId: 15,
      name: '廖逸凡',
      age: 20,
      gender: '男',
      school: '南方科技大学',
      schoolTier: 'T1',
      major: '计算机科学与工程',
      role: 'AI 工具链实习生',
      channel: 'social',
      archetypeId: 'rebel_geek',
      tag: '工具极客',
      skills: ['Rust', 'WebAssembly', 'CLI 工具', 'VS Code 插件开发'],
      term: '5 个月',
      salary: '220–260 元 / 天',
      exp: '独立开源工具作者',
      intro: '"大部分内部工具的 UX 烂到我想自己重写一遍。"',
      highlights: [
        '用 Rust 写了一个 CLI 版 AI 代码审查工具，GitHub 300+ Stars。',
        '极度偏执于工具链效率，对"能用就行"的开发态度有天然反感。',
        '经常在小红书发"XX 大厂内部工具有多难用"的吐槽帖，引发热议。'
      ],
      hr: '小红书技术吐槽帖流量极高被注意到的怪才，人狠话多但确实能写。',
      secretTurnoverRisk: '中（对团队工具链质量要求极高，忍受不了糙活会走人）'
    },
    {
      id: 16,
      portraitId: 16,
      name: '蒋明浩',
      age: 21,
      gender: '男',
      school: '北京理工大学',
      schoolTier: 'T1',
      major: '软件工程',
      role: '产品运营实习生',
      channel: 'hr',
      archetypeId: 'packaging_master',
      tag: '运营包装',
      skills: ['数据运营', '增长黑客', '活动策划', '用户分层'],
      term: '承诺 5 个月',
      salary: '200–230 元 / 天',
      exp: '校园创业公司 COO',
      intro: '我擅长用数据驱动增长飞轮，打造从 0 到 1 的爆款用户运营体系。',
      highlights: [
        '自称"主导某校园 App 增长，3 个月 DAU 从 500 拉到 15000"。',
        '对增长黑客、AARRR 模型如数家珍，PPT 演示能力极其出色。',
        '创业失败后表示想到大厂"系统化学习"，面试表达非常流畅。'
      ],
      hr: '校招官网投递的高颜值选手，汇报能力一流。但创业期间具体数据归因存疑。',
      secretTurnoverRisk: '中（热衷个人品牌打造，若工作内容偏执行易失去兴趣）'
    },
    {
      id: 17,
      portraitId: 17,
      name: '秦子睿',
      age: 22,
      gender: '男',
      school: '香港科技大学',
      schoolTier: 'T0',
      major: '金融科技',
      role: 'AI 商业化产品实习生',
      channel: 'peer',
      archetypeId: 'gold_plated_hopper',
      tag: '港校精英',
      skills: ['商业分析', 'SQL', 'Python', '金融建模', 'LLM 应用'],
      term: '承诺 4 个月',
      salary: '280–320 元 / 天',
      exp: '摩根士丹利暑期分析师',
      intro: '我想验证 LLM 在金融合规场景的商业化可行性，这是我的毕业论文方向。',
      highlights: [
        '摩根士丹利暑期分析师经历，熟悉金融行业 AI 合规与风控场景。',
        '英语粤语双母语，跨文化沟通极其顺畅，商业嗅觉一流。',
        '坦言暑期结束后需返港完成毕业论文，但承诺"远程也能全力输出"。'
      ],
      hr: '数据组同事的本科同学内推，背景极其光鲜，但暑期时间窗口极短。',
      secretTurnoverRisk: '极高（9月必须返港，实际可用时间仅 2-3 个月）'
    },
    {
      id: 18,
      portraitId: 18,
      name: '宋婉清',
      age: 21,
      gender: '女',
      school: '南开大学',
      schoolTier: 'T1',
      major: '智能科学与技术',
      role: 'NLP 产品实习生',
      channel: 'hr',
      archetypeId: 'hidden_genius',
      tag: 'NLP 深耕',
      skills: ['NLP', 'HuggingFace', '文本分类', 'Python', '语料标注'],
      term: '6 个月以上',
      salary: '180–210 元 / 天',
      exp: '南开 NLP 实验室',
      intro: '我习惯先把 baseline 跑到 SOTA 附近再讨论产品方案，而不是反过来。',
      highlights: [
        '在南开 NLP 实验室参与情感分析课题，独立复现 3 篇 ACL 论文。',
        '搭建了一套半自动语料清洗与标注流水线，标注效率提升 4 倍。',
        '简历朴实无华，但知乎技术回答被点赞数百次。'
      ],
      hr: '典型的学术型女生，低调但基本功极为扎实，面试时逻辑清晰到可怕。',
      secretTurnoverRisk: '低（读研意向明确但不急，愿意长期积累产品经验）'
    },
    {
      id: 19,
      portraitId: 19,
      name: '钱思语',
      age: 22,
      gender: '女',
      school: '北京航空航天大学',
      schoolTier: 'T1',
      major: '计算机科学与技术',
      role: '后端产品实习生',
      channel: 'peer',
      archetypeId: 'overachiever',
      tag: '全栈执行',
      skills: ['Java', 'Spring Boot', 'MySQL', 'Redis', '接口文档'],
      term: '6 个月',
      salary: '210–250 元 / 天',
      exp: '航天系统信息化课题',
      intro: '接口文档、数据库设计、压测报告——交给我的全都按时交付。',
      highlights: [
        '在航天系统信息化课题中负责后端微服务拆分与接口文档规范化。',
        '连续三个学期专业前三，获国家奖学金，同时兼任课程助教。',
        '凡事喜欢列清单、定 deadline，执行精度极高。'
      ],
      hr: '后端组同事的学妹内推，代码规范度和文档质量远超同龄实习生。',
      secretTurnoverRisk: '低（但连续高压超过 4 个月需关注倦怠信号）'
    },
    {
      id: 20,
      portraitId: 20,
      name: '唐诗韵',
      age: 20,
      gender: '女',
      school: '华东师范大学',
      schoolTier: 'T1',
      major: '教育技术学',
      role: 'AI 教育产品实习生',
      channel: 'social',
      archetypeId: 'sincere_beginner',
      tag: '教育创新',
      skills: ['教学设计', '用户访谈', 'Figma', '问卷设计', 'Python 基础'],
      term: '8 个月',
      salary: '140–170 元 / 天',
      exp: '校内 AI 助教系统课题',
      intro: '我觉得好的 AI 教育产品不是替代老师，而是让每个学生都能被"看见"。',
      highlights: [
        '参与华东师大 AI 助教系统设计，覆盖 3 门课程 1200+ 名学生。',
        '擅长将教育理论转化为产品需求，写过 5 份详细的用户画像报告。',
        '技术能力尚浅但学习意愿极强，已自学 Python 完成基础数据分析。'
      ],
      hr: '小红书教育科技博主，粉丝不多但内容极度真诚，是天然的用户共情型选手。',
      secretTurnoverRisk: '极低（目标明确想深耕教育科技，忠诚度极高）'
    },
    {
      id: 21,
      portraitId: 21,
      name: '韩书瑶',
      age: 21,
      gender: '女',
      school: '中山大学',
      schoolTier: 'T0',
      major: '工商管理/商业分析',
      role: '商业化产品实习生',
      channel: 'hr',
      archetypeId: 'packaging_master',
      tag: '商业包装',
      skills: ['商业分析', 'Excel 建模', 'PPT 汇报', '竞品拆解', 'SQL'],
      term: '承诺 6 个月',
      salary: '220–260 元 / 天',
      exp: '2 段互联网大厂产品实习',
      intro: '我的核心竞争力是能把技术价值翻译成 CEO 能听懂的商业语言。',
      highlights: [
        '自述曾"主导某头部产品的付费转化提升项目，ROI 提升 340%"。',
        '汇报 PPT 制作水平堪称顶级，逻辑框架和视觉表达均极其专业。',
        '面试中大量使用"赋能"、"飞轮"、"生态矩阵"等概念化表达。'
      ],
      hr: '中大商科背景，简历极度华丽，建议追问其"主导"项目中的具体执行细节。',
      secretTurnoverRisk: '中（极看重团队的行业地位，若项目不够"高大上"容易动摇）'
    },
    {
      id: 22,
      portraitId: 22,
      name: '顾晚宁',
      age: 20,
      gender: '女',
      school: '江南大学',
      schoolTier: 'T2',
      major: '数字媒体与交互设计',
      role: 'AI 体验设计实习生',
      channel: 'social',
      archetypeId: 'rebel_geek',
      tag: '体验极客',
      skills: ['Figma', 'Framer', '动效设计', 'CSS/JS', '设计系统'],
      term: '5 个月',
      salary: '180–210 元 / 天',
      exp: '独立设计师/开源设计系统贡献者',
      intro: '"大部分 AI 产品的交互设计都是在侮辱用户智商，我受不了。"',
      highlights: [
        '为某开源设计系统贡献了完整的 AI 对话组件库，被官方合并。',
        '对交互细节极度偏执，曾因按钮圆角差 2px 和产品经理争论半小时。',
        '小红书设计吐槽帖常年高互动，审美水准远超同龄设计实习生。'
      ],
      hr: '小红书设计博主，作品集质量惊人。性格直率甚至有点呛，但审美绝对在线。',
      secretTurnoverRisk: '中（对设计决策的话语权要求极高，不被尊重会立刻走人）'
    },
    {
      id: 23,
      portraitId: 23,
      name: '邓星然',
      age: 21,
      gender: '女',
      school: '电子科技大学',
      schoolTier: 'T1',
      major: '软件工程',
      role: '增长产品实习生',
      channel: 'peer',
      archetypeId: 'gold_plated_hopper',
      tag: '增长猎手',
      skills: ['A/B Test', '埋点分析', 'SQL', 'GrowingIO', '漏斗分析'],
      term: '承诺 5 个月',
      salary: '230–270 元 / 天',
      exp: '字节跳动增长实习',
      intro: '在字节做过增长后，我对数据驱动的产品决策有了完全不一样的理解。',
      highlights: [
        '字节增长团队实习 3 个月，参与某工具产品的新用户激活实验。',
        '熟练使用火山引擎 A/B 测试平台，独立完成 5 组实验方案设计。',
        '表达成熟老练，谈吐中频繁引用字节方法论和内部术语。'
      ],
      hr: '运营组同事的前同事推荐，字节背景加持，但需确认其是否只是来"镀金刷简历"。',
      secretTurnoverRisk: '高（秋招主力目标为头部大厂，拿到意向书后大概率提前离职）'
    },
    {
      id: 24,
      portraitId: 24,
      name: '姜雪迎',
      age: 21,
      gender: '女',
      school: '浙江大学',
      schoolTier: 'T0',
      major: '数字媒体技术',
      role: 'AI 体验设计实习生',
      channel: 'social',
      archetypeId: 'hidden_genius',
      tag: '体验工程',
      skills: ['Figma', 'Framer', '动效设计', 'CSS/JS', '设计系统'],
      term: '6 个月及以上',
      salary: '240–280 元 / 天',
      exp: '独立开源设计工具核心贡献者',
      intro: '好的体验设计是让人感受不到 AI 的生硬，把交互阻力降到零。',
      highlights: [
        '主导设计了一套无障碍 AI 对话设计规范，被多个开源社区采纳。',
        '手写动效渲染与原型逻辑，对微交互细节有极高的像素级追求。',
        '谈吐低调沉稳，作品集视觉逻辑严谨且完整呈现了设计决策推导。'
      ],
      hr: '小红书上发现的体验设计宝藏作者，低调但作品集完成度极高。',
      secretTurnoverRisk: '极低（专注设计工程与用户体验深耕，稳定性高，转正意愿明确）'
    },
    {
      id: 25,
      portraitId: 25,
      name: '韩牧川',
      age: 22,
      gender: '男',
      school: '华中科技大学',
      schoolTier: 'T1',
      major: '人工智能',
      role: 'AI 策略产品实习生',
      channel: 'hr',
      archetypeId: 'rebel_geek',
      tag: '策略极客',
      skills: ['模型评测', 'Bad-case 归因', 'SQL', '召回重排', 'AB 实验'],
      term: '至少 5 个月',
      salary: '200–240 元 / 天',
      exp: '开源大模型微调团队技术主力',
      intro: '不要用无脑堆 Prompt 掩盖算法选型的缺陷，用数据说话。',
      highlights: [
        '独立负责过十万级评测集上的多模型综合评分基线搭建。',
        '面对不合理的产品需求直接给出准确率测试曲线予以反驳。',
        '熟练运用 Python 与 SQL 排查恶劣 bad-case，定位底层工程瓶颈。'
      ],
      hr: '校招官网投递的硬核策略选手，逻辑极度严密，敢于直言技术真相。',
      secretTurnoverRisk: '中（反感形式主义和拍脑袋决策，需要给予充分的技术尊重）'
    },
    {
      id: 26,
      portraitId: 26,
      name: '谢承宇',
      age: 21,
      gender: '男',
      school: '北京邮电大学',
      schoolTier: 'T1',
      major: '软件工程',
      role: '全栈/产品实习生',
      channel: 'peer',
      archetypeId: 'overachiever',
      tag: '全栈推进',
      skills: ['FastAPI', 'Vue/React', 'Docker', '大模型微调', 'Git 协作'],
      term: '整整 6 个月（随时待命）',
      salary: '210–250 元 / 天',
      exp: 'ACM 省赛一等奖 / 满绩点学霸',
      intro: '只要上线节点有需要，我随时可以顶上前后端和部署全链路。',
      highlights: [
        '专业成绩连续三年第一，同时拥有多项国家级科创竞赛奖项。',
        '两周内独立重构过一个端到端 AI Agent Demo，推进速度极快。',
        '工作风格高效自律，自带详细的任务拆解清单与交接备忘。'
      ],
      hr: '研发组同学力推的大学室友，执行力和代码战力双拉满。',
      secretTurnoverRisk: '中（高能爆肝推进者，需警惕长期满负荷导致的燃尽风险）'
    },
    {
      id: 27,
      portraitId: 27,
      name: '苏慕橙',
      age: 21,
      gender: '女',
      school: '南京大学',
      schoolTier: 'T1',
      major: '信息管理与信息系统',
      role: '商业产品实习生',
      channel: 'social',
      archetypeId: 'packaging_master',
      tag: '商业包装',
      skills: ['商业分析', 'Excel 建模', 'PPT 汇报', '竞品拆解', '数据挖掘'],
      term: '承诺 6 个月',
      salary: '200–240 元 / 天',
      exp: '头部券商金融科技实习',
      intro: '我擅长把复杂的数据和模型能力，梳理成投资人与业务方秒懂的商业飞轮。',
      highlights: [
        '自述主导过金融 AI 助手商业转化率翻倍的试点项目。',
        'PPT 制作与汇报能力堪称教科书级别，框架严整气场全开。',
        '熟悉各主流商业化变现模式，善于做战略推演和商业故事包装。'
      ],
      hr: '小红书职场博主，汇报表达极其出色，但需核验其底层业务的亲历程度。',
      secretTurnoverRisk: '中高（追求光鲜的高维战略感，对琐碎的基础执行容易失去耐心）'
    },
    {
      id: 28,
      portraitId: 28,
      name: '董泽坤',
      age: 22,
      gender: '男',
      school: '西安交通大学',
      schoolTier: 'T1',
      major: '计算机科学与技术',
      role: 'AI 架构/产品实习生',
      channel: 'hr',
      archetypeId: 'sincere_beginner',
      tag: '高潜架构',
      skills: ['Python', 'SQL', 'RAG 检索增强', '向量数据库', 'LangChain'],
      term: '6 个月及以上',
      salary: '190–230 元 / 天',
      exp: '院系科研小组核心技术支持',
      intro: '我不怕做脏活累活，希望在实战中向优秀前辈学习架构设计的精髓。',
      highlights: [
        '自学搭建了本地开源知识库原型，详尽记录了 30 多条采坑笔记。',
        '遇到不懂的底层原理虚心求教，学习与复盘吸收能力极强。',
        '做事稳重细致，多次主动承担繁琐的数据对齐与接口测试工作。'
      ],
      hr: '校招简历朴实无华但态度极佳，学习欲望极为强烈的高潜门徒型选手。',
      secretTurnoverRisk: '极低（踏实求学，对团队给予的指导极具认同感，零跑路风险）'
    },
    {
      id: 29,
      portraitId: 29,
      name: '叶清欢',
      age: 22,
      gender: '女',
      school: '复旦大学',
      schoolTier: 'T0',
      major: '传播学与新媒体',
      role: 'AI 商业化产品实习生',
      channel: 'peer',
      archetypeId: 'gold_plated_hopper',
      tag: '大厂精英',
      skills: ['商业分析', 'SQL', 'Python', 'ROI 分析', 'SaaS 定价'],
      term: '承诺 5 个月',
      salary: '260–300 元 / 天',
      exp: '某头部互联网大厂商业化暑期实习',
      intro: '在大厂的商业化实战让我深刻体会到：好技术必须匹配好商业模型。',
      highlights: [
        '拥有大厂商业化体系一线实习背书，谈吐从容老道，商业敏锐度高。',
        '深度参与过多款 AI 商业化工具的客单价与转化率漏斗测算。',
        '英语流利，跨部门沟通感染力强，能迅速建立良好的合作预期。'
      ],
      hr: '运营总监推荐的学妹，背景履历无可挑剔，但需密切关注其秋招动向。',
      secretTurnoverRisk: '极高（秋招主力冲刺大厂提前批，预计拿到意向书后大概率提前撤离）'
    },
    {
      id: 30,
      portraitId: 30,
      name: '白念安',
      age: 23,
      gender: '女',
      school: '复旦大学',
      schoolTier: 'T0',
      major: '金融科技',
      role: '商业产品实习生',
      channel: 'peer',
      archetypeId: 'gold_plated_hopper',
      tag: '商业洞察',
      skills: ['商业分析', 'Excel 建模', 'PPT 汇报', 'SaaS 定价', 'ROI 测算'],
      term: '承诺 5 个月',
      salary: '260–300 元 / 天',
      exp: '头部投行金融科技分析实习',
      intro: '商业产品的核心，是用确定性的闭环模型去对冲不确定性的市场风险。',
      highlights: [
        '主导过某财富管理 AI 助手的商业化模型测算，搭建了完整的 LTV/CAC 监测体系。',
        '谈吐沉稳端庄、气场强大，擅长与高管层直接汇报并推动复杂方案落地。',
        '英语流利，拥有顶尖外企与投行实习背景，商业逻辑与战略思考极具前瞻性。'
      ],
      hr: '前同事内推的商科女神，形象出众且谈吐无可挑剔，但需防范其秋招顶级投行/外企意向。',
      secretTurnoverRisk: '高（主要目标瞄准外资大厂与头部投行校招，秋招季大概率提前离职）'
    },
    {
      id: 31,
      portraitId: 31,
      name: '肖子默',
      age: 22,
      gender: '男',
      school: '同济大学',
      schoolTier: 'T1',
      major: '软件工程',
      role: '全栈/产品实习生',
      channel: 'social',
      archetypeId: 'rebel_geek',
      tag: '全栈极客',
      skills: ['FastAPI', 'Vue/React', 'Docker', '大模型微调', 'Git 协作'],
      term: '至少 5 个月',
      salary: '210–250 元 / 天',
      exp: '开源社区活跃极客 / 独立游戏开发者',
      intro: '好的产品设计不应该让技术背锅，能自己动手写代码的产品经理才敢正面刚需求。',
      highlights: [
        '全栈开发战力极强，曾一人独揽某 AI Agent 工具的前后端开发与生产级 Docker 部署。',
        '对不符合技术逻辑的“悬空需求”极度排斥，敢于在评审会上当场写脚本反驳可行性。',
        '在 GitHub 开源数个轻量级开发者生产力插件，社区评价极高。'
      ],
      hr: '技术社区挖到的怪才极客，个性鲜明甚至有点刺头，但全栈动手能力冠绝同侪。',
      secretTurnoverRisk: '中（极度看重产品决策的合理性与团队技术品味，反感伪需求）'
    },
    {
      id: 32,
      portraitId: 32,
      name: '方皓天',
      age: 23,
      gender: '男',
      school: '清华大学',
      schoolTier: 'T0',
      major: '计算机科学与技术',
      role: 'AI 架构/产品实习生',
      channel: 'hr',
      archetypeId: 'hidden_genius',
      tag: '架构精研',
      skills: ['Python', 'SQL', 'RAG 检索增强', '向量数据库', '大模型微调'],
      term: '6 个月及以上',
      salary: '250–300 元 / 天',
      exp: '国家级重点实验室算法核心开发',
      intro: '复杂的架构往往只需要最朴实的数学直觉，把基础做扎实比什么包装都管用。',
      highlights: [
        '在长文本上下文检索领域深入钻研，手写分层向量召回与重排脚本，召回效率提升 30%。',
        '斯文谦逊、严谨低调，简历没有浮夸修饰，但每一次技术拆解都直切要害。',
        '发表过顶会 Workshop 论文，对底层模型量化与微调工程有极深的实战沉淀。'
      ],
      hr: '官网投递的纯正清华技术派，斯文儒雅但代码压制力极强，是难能可贵的基建栋梁。'
      ,
      secretTurnoverRisk: '极低（专注工程与学术积累，稳定性高，外部诱惑抗性极强）'
    },
    {
      id: 33,
      portraitId: 33,
      name: '唐芷若',
      age: 21,
      gender: '女',
      school: '中山大学',
      schoolTier: 'T1',
      major: '传播学与新媒体',
      role: '产品运营实习生',
      channel: 'social',
      archetypeId: 'overachiever',
      tag: '高能推进',
      skills: ['数据运营', '增长黑客', '活动策划', '用户分层', '漏斗分析'],
      term: '整整 6 个月（随时待命）',
      salary: '200–240 元 / 天',
      exp: '知名互联网平台新媒体运营负责人',
      intro: '执行力就是最好的产品力，只要有需要，我随时可以通宵梳理出完整的用户链路。',
      highlights: [
        '抗压推进怪物，曾连续通宵带队完成跨校级 AI 知识竞赛活动，拉新超两万人。',
        '性格开朗亲和，擅长跨部门协调沟通，多任务并发执行时能做到丝毫不乱。',
        '输出文档极其细致规范，自带详尽的排期甘特图与应急方案。'
      ],
      hr: '小红书发现的超级爆肝选手，执行力惊人且极为主动，需要主讲人提醒其防范燃尽。',
      secretTurnoverRisk: '中（习惯满负荷过载运转，若长期高压透支容易突发燃尽）'
    },
    {
      id: 34,
      portraitId: 34,
      name: '任欣然',
      age: 22,
      gender: '女',
      school: '武汉大学',
      schoolTier: 'T1',
      major: '信息管理与信息系统',
      role: 'C 端产品实习生',
      channel: 'peer',
      archetypeId: 'packaging_master',
      tag: '战略包装',
      skills: ['Axure', '用户访谈', '竞品调研', 'PRD 文档', '体验走查'],
      term: '承诺 6 个月',
      salary: '200–230 元 / 天',
      exp: '某头部独角兽产品创新组实习',
      intro: '我擅长在错综复杂的用户声音中抽丝剥茧，将其包装成打动人心的故事和清晰的商业飞轮。',
      highlights: [
        '汇报演说极具感染力，擅长利用结构化金字塔原理将零散需求包装成大厂级解决方案。',
        '多次在全国大学生产品经理大赛中获特等奖，PPT 视觉表达与逻辑叙事极其出众。',
        '善于把握会议节奏并调动团队气氛，表达老练成熟。'
      ],
      hr: '武大经管高颜值选手，表达欲极强且善于展示，建议面试深挖其方案的可落地细节。',
      secretTurnoverRisk: '中高（热衷个人品牌展示，若业务偏琐碎执行，容易寻找新机会）'
    },
    {
      id: 35,
      portraitId: 35,
      name: '温少白',
      age: 21,
      gender: '男',
      school: '东南大学',
      schoolTier: 'T1',
      major: '自动化',
      role: 'AI 策略产品实习生',
      channel: 'hr',
      archetypeId: 'sincere_beginner',
      tag: '踏实高潜',
      skills: ['模型评测', 'Bad-case 归因', 'SQL', '召回重排', 'Prompt 调优'],
      term: '6 个月及以上',
      salary: '190–220 元 / 天',
      exp: '校科协竞赛部主力',
      intro: '踏实认真做好每一次数据标定与 Bad-case 归因，不懂就诚恳请教，是我做事的底线。',
      highlights: [
        '态度极其谦虚严谨，独立整理过上千条问答评测日志，标注格式无可挑剔。',
        '主动性极强，每天下班前都会主动与导师对齐明日规划并输出今日复盘。',
        '从不敷衍任何技术短板，遇到不会的代码逻辑会自费买课并在周末彻底啃透。'
      ],
      hr: '工科出身的踏实好苗子，虽无大厂光环加持，但严谨自律、虚心好学，极具门徒特质。',
      secretTurnoverRisk: '极低（极度珍惜实习成长机会，对团队极度忠诚，零跑路风险）'
    }
  ];

  // ==========================================
  // AI 智能应答逻辑与破绽检测系统（基于性格原型驱动）
  // ==========================================
// AI 智能应答逻辑与破绽检测
  function generateInterviewAnswer(candidate, question, history) {
    const q = (question || '').trim().toLowerCase();
    const arch = candidate.archetype;
    let text = '';
    let breakthrough = null;

    // 1. 探问项目细节与真实责任（破绽核心题）
    if (/负责|具体|项目|经历|做了什么|难点|架构|prompt|实现/.test(q)) {
      if (arch.id === 'packaging_master') {
        const askCount = history.filter(m => m.mine && /负责|具体|项目/.test(m.text)).length;
        if (askCount === 0) {
          text = '我当时主要是全面主导了该项目的落地！负责从需求定义、Prompt 调优矩阵到最终多模态协同赋能的全流程，推动整体核心指标实现了全方位提升！';
        } else {
          text = '额……具体实现的话……底层代码其实主要是研发学长搭建的，我的精力主要集中在把关整体概念、编写初稿需求和整理最终的 PPT 汇报材料上……具体参数我手头一时没有。';
          breakthrough = {
            type: 'warning',
            title: '🔎 发现简历包装痕迹',
            desc: '候选人面对具体技术与归因追问含糊其辞，承认核心由他人主导，实际能力存疑！'
          };
        }
      } else if (arch.id === 'hidden_genius') {
        text = '当时最大的技术瓶颈是长文档多路召回时的幻觉问题。我把 Chunk 切分粒度从 512 降到 256，引入了带权重的 BM25 和 BGE-Reranker 做精排，Top-3 召回准确率从 61% 提到了 84%。遇到 bad-case 我会在 System Prompt 加负向约束正则。';
        breakthrough = {
          type: 'insight',
          title: '✨ 深入洞察：实操技术远超简历',
          desc: '候选人清晰给出工程参数与妥协方案，底层架构理解极为深刻，实战经验扎实！'
        };
      } else if (arch.id === 'rebel_geek') {
        text = '那个项目是我一个人写完所有的前后端和 Agent 逻辑的。其实我当时觉得产品提的需求特别智障，非要做什么拟人化闲聊，用户根本不用，我直接砍掉了那半边功能，专注做高并发查询，效率直接翻了 3 倍。';
        breakthrough = {
          type: 'battle',
          title: '⚔️ 战力发现：研发Battle特化型',
          desc: '候选人具备极强技术自尊与技术反驳能力，反感伪需求，带去研发评审会可正面刚顽固开发！'
        };
      } else if (arch.id === 'sincere_beginner') {
        text = '在这个项目里，我坦白说主要负责的是竞品体验、测试用例梳理和 12 份用户访谈。核心模型调度不是我写的，但我全程跟在学长旁边记录了每一步问题，我自己课后也独立用开源库跑通了一遍！';
        breakthrough = {
          type: 'insight',
          title: '🌱 发现潜力：门徒型高潜苗子',
          desc: '候选人诚实无隐瞒，反思与学习意愿极度强烈，非常适合从头培养成为可靠门徒！'
        };
      } else if (arch.id === 'overachiever') {
        text = '我负责了整个评测数据集的清洗和全量指标追踪！连续通宵了两个周末，把 3000 个问答对的准确度挨个打分标注并完成了代码集成，保证了项目在截止日前顺利交付。';
        breakthrough = {
          type: 'insight',
          title: '⚡ 发现执行力怪物',
          desc: '执行力拉满，能顶着极限工期产出，是绝对的爆肝推进器！'
        };
      } else {
        text = '我主要主导了需求文档的输出和用户体验流程。当时我们发现用户交互路径过长，后来我重新梳理了界面分发逻辑，保证了首屏交互在 2 秒内完成。';
      }
    }

    // 2. 探问实习时长、到岗与秋招跑路风险（留存核心题）
    else if (/多久|时间|实习|到岗|秋招|考研|毕业|离开/.test(q)) {
      if (arch.id === 'gold_plated_hopper') {
        const askHopper = history.filter(m => m.mine && /秋招|考研|课业/.test(m.text)).length;
        if (askHopper === 0 && !/秋招|考研/.test(q)) {
          text = '只要团队需要，我目前时间非常充裕，稳定实习 6 个月甚至更久都没问题，目前没有任何课业负担！';
        } else {
          text = '嗯……实话说，秋招提前批我大概 8、9 月份会稍微看两家大厂的机会，如果流程比较多可能需要稍微请几天假……但日常工作我一定会尽力兼顾好的！';
          breakthrough = {
            type: 'danger',
            title: '⚠️ 留存预警：秋招跳槽风险极高',
            desc: '候选人口头承诺半年的真实意图为短期镀金，预计 2~3 个月后拿到秋招意向书即刻跑路！'
          };
        }
      } else if (arch.id === 'overachiever') {
        text = '我能实习整整 6 个月！大四课程基本已经修满，哪怕导师偶尔有课题，我也会在晚上和周末全部补回来，绝不耽误公司产品上线进度！';
      } else if (arch.id === 'hidden_genius') {
        text = '我可以做满 6 个月。我导师不管我们实习，只要每周能按时交组会汇报就行。我个人更希望能在一个稳定的团队里把一个产品从设计跟到实际上线。';
        breakthrough = {
          type: 'insight',
          title: '🛡️ 稳定性极高',
          desc: '外部诱惑低，渴望长期技术产品积累，极大概率能履约甚至转正。'
        };
      } else {
        text = `我承诺可以实习 ${candidate.term}，预计两周内即可全职到岗，每周可保证出勤 4-5 天。`;
      }
    }

    // 3. 探问加班与抗压态度
    else if (/加班|压力|强度|周末|紧急|晚上/.test(q)) {
      if (arch.id === 'overachiever') {
        text = '没问题！之前在校队打比赛时连续通宵一个礼拜都是常态。如果有紧急需求或者线上故障，我随时在企业微信待命！';
        breakthrough = {
          type: 'warning',
          title: '🔥 预警：易燃尽体质',
          desc: '虽然当下承诺极度热忱，但长期高压将迅速积累“燃尽值”，需要建立合理的负荷保护。'
        };
      } else if (arch.id === 'rebel_geek') {
        text = '如果是为了解决真正的技术瓶颈或者紧急线上 Bug，通宵我都没意见；但如果是为了赶那些拍脑袋决定的伪需求无意义加班，我接受不了。';
      } else if (arch.id === 'packaging_master') {
        text = '哈哈，我一直非常推崇敏捷高效的工作方式，我相信通过合理的项目排期和敏捷迭代，完全可以在正常工作时间内赋能交付，非必要加班反而影响心流状态嘛。';
      } else {
        text = '只要是为了推进项目关键节点，适度加班我是完全可以配合的，最重要的是大家齐心协力把事情做成。';
      }
    }

    // 4. 探问与研发冲突（研发Battle模拟题）
    else if (/研发|说做不了|冲突|开发|不同意|争执|推脱/.test(q)) {
      if (arch.id === 'rebel_geek') {
        text = '研发如果说做不了，我先看他们的技术选型和调用延时数据。如果是工程链路限制，我帮他们拆成两期改逻辑；如果纯粹是他们嫌麻烦、觉得风险高想偷懒，我就用真实测试集直接在会上跟他们理论！';
        breakthrough = {
          type: 'battle',
          title: '⚔️ 核心战斗力：具备技术压制力',
          desc: '入职后可作为重要战斗辅助带去研发评审会，有效化解研发的【技术不可行】反驳！'
        };
      } else if (arch.id === 'packaging_master') {
        text = '我觉得还是要在更高维度的业务协同视角看待这个问题，多做沟通拉齐，如果研发同学确实有困难，我们可以先找老板寻求资源倾斜。';
        breakthrough = {
          type: 'warning',
          title: '🚩 缺乏一线攻坚能力',
          desc: '遇到阻力习惯向上打小报告或拉大旗，无法在一线有效解决业务分歧。'
        };
      } else if (arch.id === 'hidden_genius') {
        text = '我会拿竞品的技术拆解和调用成本数据摆在桌上。先退一步砍掉次要分支，把最核心的 MVP 闭环链路做出来，帮研发把最难跑通的那段脚本写好再给他们。';
        breakthrough = {
          type: 'insight',
          title: '💡 务实产品思维',
          desc: '懂得用 MVP 拆解与技术妥协破局，具备高级产品经理的解决问题素养！'
        };
      } else {
        text = '我会先倾听研发同学的技术顾虑，搞清楚是时间不够还是底层框架限制，然后尝试通过裁剪非核心功能来达成双方都能接受的折中方案。';
      }
    }

    // 5. 探问为什么来本公司 / 动机
    else if (/为什么|加入|想来|动机|规划|发展/.test(q)) {
      if (arch.id === 'gold_plated_hopper') {
        text = '我看重的是我们向光科技在 AI Agent 赛道的前沿布局与大厂口碑背书，我希望在顶级平台上做出一流的成果。';
      } else if (arch.id === 'sincere_beginner') {
        text = '我之前一直在看你们公开的产品复盘，我很喜欢你们团队务实做产品的风格！我特别希望能有一位愿意指导我的 Mentor，带我真正走一遍从需求到上线的全周期。';
      } else if (arch.id === 'hidden_genius') {
        text = '我体验了你们的 V0.1 知识助手，觉得检索模块的 RAG 准确率还有很大优化空间，我想把我自己验证过的算法模型在你们真实的十万级数据上跑跑看。';
      } else {
        text = `我对我们产品的 ${candidate.tag} 方向非常向往，希望能将我所学的技能真正转化为用户每天都在用的产品功能。`;
      }
    }

    // 6. 默认通用应答
    else {
      text = `关于“${question}”这个问题，我个人的理解是：在学校或过往实践中，我更倾向于先对齐目标，再通过快速迭代来验证假设。在真实商业环境里，我也非常渴望能向您和团队的资深前辈多请教学习！`;
    }

    return { text, breakthrough };
  }

  // 挂载到全局 window.InternPool (支持浏览器与 Node.js 测试环境)
  const InternPoolExport = {
    recruitmentAbilities,
    RARITIES,
    rarityOf,
    ensureRarity,
    ensureRarities,
    COMPANY_TIERS,
    MAJOR_CONFIG,
    MAJORS,
    MAJOR_HIGHLIGHT_TEMPLATES,
    pickWeightedMajor,
    ARCHETYPES,
    ARCHETYPE_KEYS,
    PORTRAIT_GENDERS,
    PORTRAIT_SHEETS,
    CANDIDATE_PORTRAIT_IDS,
    PORTRAIT_NAME_MAP,
    CANDIDATE_SEEDS,
    generateRandomCandidate,
    buildTalentPool,
    generateInterviewAnswer
  };

  if (typeof window !== 'undefined') {
    window.InternPool = InternPoolExport;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = InternPoolExport;
  }

})(typeof window !== 'undefined' ? window : global);
