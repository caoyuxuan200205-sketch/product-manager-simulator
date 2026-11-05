/* 产品经理模拟器 ·「人的下游」系统 M1
 * 让招聘阶段造好的隐藏心智（honesty/ambition/stress/stability + secretTurnoverRisk + term + discoveries）
 * 在入职后真正作用：士气/忠诚漂移、摸鱼、实习期到期、镀金党秋招违约、离职与挽留、加薪/谈心干预。
 * 纯消费 internPool 数据，不新建人才库；每日结算挂 Career.next，产出走消息流（c.events）。
 */
(function (root) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const AUTUMN_MIN = 30;          // 镀金党秋招违约最早触发的工作天数（约 6 周）
  const NOTICE_WINDOW = 2;        // 离职挽留窗口（工作日）
  const WORKDAYS_PER_MONTH = 21;

  /* ===== P4 人才市场行情（通胀对冲：工资侧） =====
   * 入职时锚定市场价 market（=期望薪资），每满一个月按「行情自然通胀 + 能力成长」重估。
   * 士气/提薪判定用动态行情：中期成员变强、市场价上涨，低于行情 → 士气流失 + 提薪申请，
   * 工资支出随游戏进程自然增长，对冲比赛奖金池的滚雪球。 */
  const MARKET_DRIFT = 0.03;      // 行情自然通胀：+3%/月
  const MARKET_GROWTH_W = 0.5;    // 能力成长的行情传导系数
  function abilityMean(p){const a=p.archetype?.realAbilities||{};const v=['product','ai','data','execution'].map(k=>Number(a[k])||0);return v.reduce((s,x)=>s+x,0)/v.length;}
  function marketOf(p){return Math.round(p.mindset?.market ?? expectedSalary(p));}

  function archOf(p) { return p.archetype || {}; }

  function expectedSalary(p) {
    if (root.Career && typeof root.Career.expected === 'function') {
      try { return root.Career.expected(p); } catch (e) { /* fall through */ }
    }
    const values = (String(p.salary || '').match(/\d+/g) || []).map(Number);
    return values.length ? Math.max(...values) : 200;
  }

  // 解析可实习时长为工作日上限；“及以上/以上”或无法解析 → null（不设硬性到期）
  function termWorkdays(p) {
    const text = String(p.term || '');
    if (/及以上|以上|长期|不限/.test(text)) return null;
    const m = text.match(/(\d+)\s*个?\s*月/);
    if (!m) return null;
    return Number(m[1]) * WORKDAYS_PER_MONTH;
  }

  function isHopper(p) {
    if (p.archetypeId === 'gold_plated_hopper') return true;
    return /秋招|提前批|大厂意向/.test(String(p.secretTurnoverRisk || ''));
  }

  // —— 入职当天锚定初始心态 ——
  function onJoin(c, p) {
    const a = archOf(p);
    const stability = a.stability ?? 60, honesty = a.honesty ?? 70;
    const exp = expectedSalary(p);
    const pay = (p.offer && p.offer.salary) || exp;
    const ratio = exp ? pay / exp : 1;
    let payBonus = 0;
    if (ratio >= 1.1) payBonus = 12;        // 溢价招进来，起点高
    else if (ratio >= 0.98) payBonus = 5;   // 正常匹配
    else payBonus = -10;                     // 压价省钱的代价，从第一天埋下
    const morale = clamp(Math.round(50 + (stability - 50) * 0.3 + payBonus), 20, 95);
    const intelBonus = (p.discoveries && p.discoveries.length) ? 0 : 10; // 面试没挖出情报，忠诚略高（未被起疑）
    const loyalty = clamp(Math.round(stability * 0.5 + honesty * 0.3 + intelBonus), 10, 90);
    p.mindset = {
      morale, burnout: 0, loyalty,
      workedDays: 0, lastRaiseDay: c.day, guidedTotal: 0,
      slacking: false, talkDay: -1,
      mentorId: null, mentees: [],
      market: exp, abilityAtHire: Math.round(abilityMean(p)), marketDay: c.day,   // P4：入职锚定市场行情
      flags: { noticeGiven: false, noticeDay: 0, noticePressure: 0, noticeReason: '' }
    };
  }

  // 旧档迁移：已入职但没有 mindset 的成员补初始化（幂等）
  function ensure(c, people) {
    if (!c || !Array.isArray(people)) return;
    for (const p of people) {
      if (p && p.state === '已入职') {
        if (!p.mindset) onJoin(c, p);
        else {
          p.mindset.mentorId ??= null;
          p.mindset.mentees ??= [];
        }
      }
    }
  }

  // 清空离职成员在各项目里占用的任务，进度保留、可重新指派
  function releaseTasks(c, id) {
    if (!c.projects) return;
    for (const pr of c.projects) {
      for (const t of pr.tasks) {
        if (t.owner === id && ['进行中', '待验收'].includes(t.status)) t.owner = null;
      }
    }
  }

  function leave(c, p, reason) {
    p.state = '已离职';
    p.leftDay = c.day;
    p.leaveReason = reason;
    releaseTasks(c, p.id);
    const extraLines = [];
    if (p.mindset) {
      if (p.mindset.mentorId != null) {
        const mentor = (c.people || root.people || [])[p.mindset.mentorId];
        if (mentor?.mindset?.mentees) {
          mentor.mindset.mentees = mentor.mindset.mentees.filter(id => id !== p.id);
        }
        p.mindset.mentorId = null;
      }
      if (Array.isArray(p.mindset.mentees) && p.mindset.mentees.length) {
        for (const mid of p.mindset.mentees) {
          const mentee = (c.people || root.people || [])[mid];
          if (mentee?.mindset) {
            mentee.mindset.mentorId = null;
            extraLines.push(`${p.name} 离职，其带教的学员 ${mentee.name} 导师关系已自动解除。`);
          }
        }
        p.mindset.mentees = [];
      }
    }
    const spineLines = (root.Spine && root.Spine.onMemberLeft) ? (root.Spine.onMemberLeft(c, p) || []) : [];
    return [...extraLines, ...spineLines];
  }

  function beginNotice(c, p, pressure, reason) {
    const f = p.mindset.flags;
    f.noticeGiven = true; f.noticeDay = c.day; f.noticePressure = pressure; f.noticeReason = reason;
  }

  // 离职触发判定（未进入挽留期时）
  function rollTurnover(c, p, lines) {
    const a = archOf(p), m = p.mindset;
    const stability = a.stability ?? 60;
    const termEnd = termWorkdays(p);

    // 1) 镀金党秋招违约
    if (isHopper(p) && m.workedDays >= AUTUMN_MIN) {
      const P = clamp((m.workedDays - AUTUMN_MIN) * 3 + (100 - stability) * 0.5 - m.loyalty * 0.4, 5, 85) / 100;
      if (Math.random() < P) {
        beginNotice(c, p, 70, '拿到了大厂意向书（秋招提前批）');
        lines.push(`${p.name} 私下透露：拿到了大厂意向书，去意已决（挽留窗口 ${NOTICE_WINDOW} 个工作日）。${m.workedDays >= AUTUMN_MIN ? '' : ''}`);
        return;
      }
    }

    // 2) 实习期到期
    if (termEnd && m.workedDays >= termEnd) {
      beginNotice(c, p, 55, '约定的实习期已到');
      lines.push(`${p.name} 提醒：约定的实习期（${p.term}）已到，若无转正安排将按期离开（挽留窗口 ${NOTICE_WINDOW} 个工作日）。`);
      return;
    }
    if (termEnd && m.workedDays === termEnd - 3) {
      lines.push(`${p.name} 的实习期还有约 3 个工作日到期（${p.term}），可提前考虑去留。`);
    }

    // 3) 长期士气低迷导致的主动离职
    const quitIntent = (100 - stability) * 0.4 + (100 - m.morale) * 0.7 - m.loyalty * 0.5;
    if (quitIntent > 25) {
      const P = clamp((quitIntent - 25) * 0.8, 0, 40) / 100;
      if (Math.random() < P) {
        beginNotice(c, p, 30, '长期士气低迷、缺乏认同');
        lines.push(`${p.name} 递交了离职申请：长期士气低迷（士气 ${Math.round(m.morale)}）。挽留窗口 ${NOTICE_WINDOW} 个工作日，可通过加薪 / 谈心挽留。`);
      }
    }
  }

  // 挽留窗口结算
  function resolveNotice(c, p, lines) {
    const m = p.mindset, f = m.flags;
    const daysInNotice = c.day - f.noticeDay;
    if (daysInNotice < NOTICE_WINDOW) {
      lines.push(`${p.name} 仍在离职挽留窗口内（还剩 ${NOTICE_WINDOW - daysInNotice} 个工作日）：${f.noticeReason}。`);
      return;
    }
    const stayChance = clamp((m.morale - 35) * 1.2 + m.loyalty * 0.6 - f.noticePressure * 0.5, 5, 92) / 100;
    if (Math.random() < stayChance) {
      f.noticeGiven = false; f.noticePressure = 0; f.noticeReason = '';
      m.morale = clamp(m.morale - 3, 0, 100); // 折腾一场，情绪略耗
      lines.push(`${p.name} 决定留下（挽留成功）。士气 ${Math.round(m.morale)}、忠诚 ${Math.round(m.loyalty)}。`);
    } else {
      const spineLines = leave(c, p, f.noticeReason);
      lines.push(`${p.name} 正式离职：${f.noticeReason}。其进行中的任务已释放，需重新指派；培养投入随人沉没。`);
      if (spineLines && spineLines.length) lines.push(...spineLines);
    }
  }

  // 摸鱼判定（当日产出打折，由 Project.tick 消费）
  function rollSlacking(c, p, lines) {
    const a = archOf(p), m = p.mindset;
    const stability = a.stability ?? 60;
    m.slacking = false;
    if (m.morale < 45) {
      const P = clamp((45 - m.morale) * 2, 0, 70) / 100;
      if (Math.random() < P) m.slacking = true;
    } else if (stability < 40 && Math.random() < 0.25) {
      m.slacking = true;
    }
    if (m.slacking) {
      lines.push(`${p.name} 今日在"对齐颗粒度"，产出与交付质量下降（士气 ${Math.round(m.morale)}）。`);
      // A8：首次摸鱼时研发通报（每成员只通报一次）
      if (!m._slackReported) { m._slackReported = true; root.Spine?.onMemberSlacking(c, p); }
    }
  }

  // 每日结算主入口：在 Career.next 中、Project.tick 之前调用
  function tick(c, people) {
    const lines = [];
    if (!c || !Array.isArray(people)) return lines;
    for (const p of people) {
      if (!p || p.state !== '已入职' || !p.mindset) continue;
      const a = archOf(p), m = p.mindset;
      const stability = a.stability ?? 60;
      const prevMorale = m.morale;

      m.workedDays += 1;

      // P4 市场行情重估：每满一个月（行情自然通胀 + 能力成长传导），工资侧通胀对冲
      if (c.day - (m.marketDay || c.day) >= WORKDAYS_PER_MONTH) {
        const hireA = m.abilityAtHire || abilityMean(p), nowA = abilityMean(p);
        const growth = hireA > 0 ? Math.max(0, (nowA - hireA) / hireA) : 0;
        const drift = MARKET_DRIFT + growth * MARKET_GROWTH_W;
        const prev = m.market ?? expectedSalary(p);
        m.market = clamp(Math.round(prev * (1 + drift)), 100, 600);
        m.marketDay = c.day;
        const pay = (p.offer && p.offer.salary) || 0;
        if (m.market > prev) lines.push(`${p.name} 的市场行情上涨：约 ¥${m.market}/天${pay < m.market * 0.95 ? '（当前薪资已低于行情）' : ''}。`);
      }

      // 士气向稳定性基线漂移（判定用动态行情：低于行情掉士气、溢价回暖）
      m.morale += (stability - m.morale) * 0.08;
      const exp = marketOf(p), pay = (p.offer && p.offer.salary) || exp;
      if (pay < exp * 0.95) m.morale -= 3;        // 长期低于行情，持续掉士气
      else if (pay >= exp * 1.15) m.morale += 1;   // 溢价对待，略微回暖
      m.morale = clamp(m.morale, 0, 100);

      // 忠诚缓慢沉淀 / 侵蚀
      if (m.morale > 65) m.loyalty += 0.5;
      else if (m.morale < 35) m.loyalty -= 0.8;
      m.loyalty = clamp(m.loyalty, 0, 100);

      // 显著士气变化才播报（避免每日刷屏）
      const drop = prevMorale - m.morale;
      const crossed = (prevMorale >= 45 && m.morale < 45) || (prevMorale >= 35 && m.morale < 35);
      if (drop >= 6 || crossed) {
        const reason = pay < exp * 0.95 ? '薪资长期低于市场行情' : (stability < 45 ? '稳定性偏低' : '状态起伏');
        lines.push(`${p.name} 士气 ${Math.round(prevMorale)} → ${Math.round(m.morale)}（−${Math.round(drop)}）：${reason}。`);
      }

      // 离职 / 挽留
      if (m.flags.noticeGiven) resolveNotice(c, p, lines);
      else rollTurnover(c, p, lines);
      if (p.state === '已离职') continue; // 已离开则不再判定摸鱼

      // B4：薪资长期低于行情且士气低 → 主动提涨薪申请（每成员最多一次；P4 起按动态行情判定）
      if (pay < exp * 0.9 && m.morale < 40 && (c.day - (m.lastRaiseDay || 0)) >= 10 && !m._raiseRequested) {
        m._raiseRequested = true;
        root.Spine?.onRaiseRequest(c, p);
      }

      // 导师带教日常效果结算
      if (m.mentorId != null) {
        const mentor = people[m.mentorId];
        if (mentor && mentor.state === '已入职') {
          const growthBefore=root.BenefitFeedback?.capture(p),mentorBefore=root.BenefitFeedback?.capture(mentor),source=[{id:'mentor:'+mentor.id,name:mentor.name+' · 导师带教'}];
          // 导师专项技能言传身教点拨（每日传授学员 +0.5 XP）
          const mentorAbilities = mentor.archetype?.realAbilities || {};
          let topSkill = 'product', topScore = -1;
          for (const [sk, sc] of Object.entries(mentorAbilities)) {
            if (sc > topScore) { topScore = sc; topSkill = sk; }
          }
          const changes=root.Project?.grow(p,{[topSkill]:1},.5,c.day,`导师带教（${mentor.name}指导）`)||[];
          if(changes.length)lines.push(`【带教升级】${p.name} 升至 Lv.${p.development.level}：${changes.join('、')}。`);
          // 学员低士气兜底
          if (m.morale < 50) {
            m.morale = clamp(m.morale + 2, 0, 100);
          }
          // 导师为人师表增加责任感与忠诚
          mentor.mindset.loyalty = clamp((mentor.mindset.loyalty || 50) + 0.5, 0, 100);
          root.BenefitFeedback?.growth(c,p,growthBefore,'导师带教',{mode:'daily',sources:source});
          root.BenefitFeedback?.mindset(c,p,growthBefore,'导师关怀',source,'daily');
          root.BenefitFeedback?.mindset(c,mentor,mentorBefore,'带教回馈',source,'daily');
        } else if (mentor && mentor.state !== '已入职') {
          m.mentorId = null;
        }
      }

      // 摸鱼（供 Project.tick 消费）
      rollSlacking(c, p, lines);
    }
    return lines;
  }

  // —— 玩家干预 ——
  function assignMentor(c, people, menteeId, mentorId) {
    root.Tasks?.sync(c,people,root.state);
    if(root.Tasks&&!root.Tasks.can(c,'mentor'))throw Error('导师结对尚未解锁：需要两位自己招聘的实习生同时在岗。');
    menteeId = Number(menteeId);
    mentorId = Number(mentorId);
    const mentee = people[menteeId];
    const mentor = people[mentorId];
    if (!mentee || mentee.state !== '已入职' || !mentee.mindset) throw Error('只能为已入职成员安排导师。');
    if (!mentor || mentor.state !== '已入职' || !mentor.mindset) throw Error('导师必须是已入职的团队成员。');
    if (menteeId === mentorId) throw Error('不能指定自己作为导师。');
    if (mentor.mindset.mentorId === menteeId) throw Error('两位成员不能互为导师。');

    const mCA = abilityMean(mentor), sCA = abilityMean(mentee);
    if (mCA < sCA) throw Error(`${mentor.name}（CA ${Math.round(mCA)}）综合能力未及学员 ${mentee.name}（CA ${Math.round(sCA)}），暂无法担任导师。`);

    const mentorMentees = (mentor.mindset.mentees || []).filter(id => people[id]?.state === '已入职');
    if (mentorMentees.length >= 2 && !mentorMentees.includes(menteeId)) {
      throw Error(`${mentor.name} 当前已带教 2 位学员，精力有限无法兼顾更多。`);
    }

    root.Career?.spend?.(c, 1);

    // 若此前已有其他导师，从原导师带教名单中解除
    if (mentee.mindset.mentorId != null && mentee.mindset.mentorId !== mentorId) {
      const oldMentor = people[mentee.mindset.mentorId];
      if (oldMentor?.mindset?.mentees) {
        oldMentor.mindset.mentees = oldMentor.mindset.mentees.filter(id => id !== menteeId);
      }
    }

    const feedbackMentee=root.BenefitFeedback?.capture(mentee),feedbackMentor=root.BenefitFeedback?.capture(mentor),feedbackSource=[{id:'mentor:'+mentor.id,name:mentor.name+' · 导师结对'}];
    mentee.mindset.mentorId = mentorId;
    mentor.mindset.mentees = [...new Set([...(mentor.mindset.mentees || []), menteeId])];

    mentee.mindset.morale = clamp(mentee.mindset.morale + 6, 0, 100);
    mentee.mindset.loyalty = clamp(mentee.mindset.loyalty + 3, 0, 100);
    mentor.mindset.loyalty = clamp(mentor.mindset.loyalty + 4, 0, 100);
    mentor.mindset.morale = clamp(mentor.mindset.morale + 3, 0, 100);
    root.BenefitFeedback?.mindset(c,mentee,feedbackMentee,'导师结对',feedbackSource);
    root.BenefitFeedback?.mindset(c,mentor,feedbackMentor,'导师结对',feedbackSource);
    root.BenefitFeedback?.emit(c,mentee,[{type:'text',key:'mentor-xp',label:'实践经验',value:'+50%'}],'导师结对',feedbackSource);

    root.Tasks?.record(c,'mentors',`${mentee.id}:${mentor.id}`);
    return `已为 ${mentee.name} 安排导师 ${mentor.name}（CA ${Math.round(mCA)}）！学员士气 +6，导师忠诚 +4。结对期间实践经验 +50% 加速并获每日言传身教。`;
  }

  function removeMentor(c, people, menteeId) {
    menteeId = Number(menteeId);
    const mentee = people[menteeId];
    if (!mentee || !mentee.mindset) throw Error('成员不存在。');
    const oldMentorId = mentee.mindset.mentorId;
    if (oldMentorId == null) throw Error('该成员当前没有安排导师。');
    const oldMentor = people[oldMentorId];
    mentee.mindset.mentorId = null;
    if (oldMentor?.mindset?.mentees) {
      oldMentor.mindset.mentees = oldMentor.mindset.mentees.filter(id => id !== menteeId);
    }
    return `已解除 ${mentee.name}${oldMentor ? ' 与导师 ' + oldMentor.name : ''} 的带教关系。`;
  }

  function talk(c, p) {
    if (!p || p.state !== '已入职' || !p.mindset) throw Error('只能与已入职成员谈心。');
    if (p.mindset.talkDay === c.day) throw Error(`今天已经和 ${p.name} 谈过心了。`);
    root.Career.spend(c, 1);
    const feedbackBefore=root.BenefitFeedback?.capture(p);
    p.mindset.talkDay = c.day;
    const before = p.mindset.morale;
    p.mindset.morale = clamp(p.mindset.morale + 8, 0, 100);
    p.mindset.loyalty = clamp(p.mindset.loyalty + 3, 0, 100);
    p.mindset.slacking = false; // 谈心当天振作
    root.BenefitFeedback?.mindset(c,p,feedbackBefore,'谈心回应');
    // 黑客松赛后休整：谈心提前唤醒（产能恢复全额）
    const wasRecovering = (p.recoveringUntil || 0) >= c.day;
    if (p.recoveringUntil) delete p.recoveringUntil;
    return `与 ${p.name} 一对一谈心：士气 ${Math.round(before)} → ${Math.round(p.mindset.morale)}（+${Math.round(p.mindset.morale - before)}）。${wasRecovering ? '一番长谈后，赛后的疲惫一扫而空，明天起满状态归队。' : ''}`;
  }

  function raise(c, p, newSalary) {
    if (!p || p.state !== '已入职' || !p.mindset) throw Error('只能给已入职成员加薪。');
    const current = (p.offer && p.offer.salary) || 0;
    if (!Number.isInteger(newSalary) || newSalary <= current || newSalary > 600) {
      throw Error(`新日薪需为 ${current + 10}–600 元之间、且高于当前 ¥${current}。`);
    }
    const oneTime = (newSalary - current) * 2; // 一次性补发
    if (c.cash < oneTime) throw Error(`余额不足以支付一次性补发 ¥${oneTime}。`);
    const feedbackBefore=root.BenefitFeedback?.capture(p);
    root.Career.spend(c, 1);
    c.cash -= oneTime;
    p.offer.salary = newSalary;
    p.mindset.lastRaiseDay = c.day;
    const before = p.mindset.morale;
    p.mindset.morale = clamp(p.mindset.morale + 15, 0, 100);
    p.mindset.loyalty = clamp(p.mindset.loyalty + 8, 0, 100);
    p.mindset.slacking = false;
    root.BenefitFeedback?.mindset(c,p,feedbackBefore,'加薪回应');
    return `给 ${p.name} 加薪至 ¥${newSalary}/天（一次性补发 ¥${oneTime}）：士气 ${Math.round(before)} → ${Math.round(p.mindset.morale)}（+${Math.round(p.mindset.morale - before)}）、忠诚 +8。`;
  }

  root.Mindset = { onJoin, ensure, tick, talk, raise, assignMentor, removeMentor, leave, termWorkdays, isHopper, expectedSalary, marketOf, WORKDAYS_PER_MONTH, AUTUMN_MIN, NOTICE_WINDOW };
})(typeof window !== 'undefined' ? window : globalThis);
