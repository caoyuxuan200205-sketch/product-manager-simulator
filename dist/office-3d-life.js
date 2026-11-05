/* Renderer-independent office routines. Time is seconds; no career-save mutations. */
(function (root) {
  'use strict';
  const ACTIONS = { water: '接水', meeting: '开会', lounge: '休息', printer: '打印', reception: '前台', restroom: '洗手间', stroll: '散步', eat: '去 2F 用餐', commute: '电梯往返', leave: '下班', return: '回工位' };
  const STATES = { socialDrinking:'一起喝水', socialGuiding:'一对一指导', socialHoldingHands:'牵手', socialHugging:'拥抱', socialKissing:'亲吻', idle: '在电梯厅等候', socialWaiting: '等候对方到场', socialTalking: '交流中', offsite: '尚未到公司', arriving: '乘电梯到达', moving: '行走中', sitting: '走到椅侧', settling: '正在坐下', working: '专注工作', rising: '正在起身', leaving: '离开座位', queued: '等候使用', drinking: '喝水', meeting: '会议讨论', resting: '休息', printing: '取打印件', receiving: '前台接待', strolling: '散步', glass: '会议室参观', opening: '等待开门', entering: '进入', closing: '关门中', using: '使用洗手间', openingExit: '等待出门', exiting: '走出', closingExit: '关门中', eating: '2F 餐厅用餐', away: '已下班', riding: '乘电梯', returning: '返回工位', openingStall: '打开隔间门', enteringStall: '走进隔间', closingStall: '关闭隔间门', openingStallExit: '打开隔间门', exitingStall: '走出隔间', closingStallExit: '关闭隔间门', washing: '洗手中' };
  const point = (x, z) => ({ x, z });
  function facilities(config = null) {
    const rooms = config?.restrooms || [], offset = config?.pantryOffsetZ || 0;
    const restroom = (id, x) => {
      const r = rooms.find(r => r.id === id);
      return r ? [{ ...r, room: true, duration: 9 }] : [{ id, point: point(x, -10.7), inside: point(x, -11.92), duration: 9 }];
    };
    return {
      water: [{ id: 'water', point: point(10.8, -9.65 + offset), face: 3, stay: 'drinking', duration: 6 }],
      meeting: [-11.25, -10.1, -8.95].map((x, i) => ({ id: `meeting${i}`, point: point(x, -7.35), seat: { x, z: -8.25, rotation: 0, height: .55 }, stay: 'meeting', duration: 14 })),
      lounge: [{ id: 'lounge', point: point(11.05, 6.4), seat: { x: 12.1, z: 6.4, rotation: 0, height: .55 }, stay: 'resting', duration: 10 }],
      printer: [{ id: 'printer', point: point(-11.3, 7), face: 0, stay: 'printing', duration: 5 }],
      reception: [{ id: 'reception', point: point(11, 9.4), face: 1, stay: 'receiving', duration: 7 }],
      mensRoom: restroom('mensRoom', 4.2),
      womensRoom: restroom('womensRoom', 5.8),
      lifts: [-4.1, -2.4, -.7].map((x, i) => ({ id: `lift${i}`, point: point(x, -10.65), inside: point(x, -11.92), duration: 5 }))
    };
  }
  class Simulation {
    constructor(layoutAPI, actors, layout, options = {}) {
      this.L = layoutAPI; this.actors = actors; this.layout = layout; this.auto = options.auto !== false; this.floor = options.floor || 3;
      this.facilities = facilities(layoutAPI.config); this.time = 0; this.events = []; this.sequence = 0;
      this.reset(layout);
    }
    reset(layout = this.layout) {
      this.layout = layout; this.owners = new Map(); this.waiters = []; this.doors = {}; this.events = []; this.meeting = null;
      for (const f of [...this.facilities.lifts, ...this.facilities.mensRoom, ...this.facilities.womensRoom]) this.doors[f.id] = 0;
      for (const f of [...this.facilities.mensRoom, ...this.facilities.womensRoom]) if (f.room) this.doors[`${f.id}-stall`] = 0;
      this.actors.forEach((a, index) => {
        Object.assign(a, { index, position: { ...this.facilities.lifts[index % 3].inside }, state: 'offsite', hidden: true, inRestroom: false, routePoints: [], routeVersion: (a.routeVersion || 0) + 1, transition: null, seatTarget: null, seated: false, pending: null, afterStand: null, invitation: false, activity: 'commute', slot: null, elapsed: 0, remaining: index * 2.5 + .5, visits: 0, blocked: 0, bubble: '', error: null, resumeStay: null, emote: null });
      });
    }
    log(a, text) { this.events.unshift({ id: ++this.sequence, time: Math.floor(this.time), person: a.name, text }); this.events.length = Math.min(this.events.length, 24); }
    state(a, state, duration = 0) { a.state = state; a.elapsed = 0; a.remaining = a.resumeStay?.stay===state ? Math.max(.1,a.resumeStay.remaining) : duration; if(a.resumeStay?.stay===state)a.resumeStay=null; a.bubble = ''; }
    status(a) {
      if(a.state==='travelling')return '在公共楼层活动';
      if (a.state === 'meeting' && a.invitation && !this.meeting?.end) return '等候同事入座';
      if (a.state === 'moving' && a.inRestroom) return a.next === 'sink' ? '走向洗手台' : a.next === 'restroomExit' ? '走向出口' : '前往隔间';
      if (a.state === 'moving') return a.next === 'work' ? '返回工位' : a.next === 'queue' ? '前往排队' : `前往${ACTIONS[a.activity] || '目的地'}`;
      if (a.state === 'queued') return `等候${ACTIONS[a.activity] || '设施'}`;
      if (a.state === 'using') return '隔间使用中';
      return STATES[a.state] || a.state;
    }
    release(a) {
      if (a.slot && this.owners.get(a.slot.id) === a.index) this.owners.delete(a.slot.id);
      this.waiters = this.waiters.filter(w => w.actor !== a.index); a.slot = null;
    }
    route(a, points, next, state = 'moving') {
      a.routePoints = points.slice(1).map(p => ({ ...p })); a.destination = { ...points.at(-1) }; a.routeVersion++; a.next = next; a.blocked = 0; this.state(a, state);
      if (!a.routePoints.length) this.arrive(a);
    }
    go(a, destination, next) {
      const points = this.L.path(a.position, destination, this.layout);
      if (!points) { a.error = '目的地通路被挡住'; this.log(a, a.error); this.release(a); this.state(a, 'queued', 2); a.next = 'retry'; return false; }
      a.error = null; this.route(a, points, next); return true;
    }
    work(a) {
      this.release(a); a.activity = 'return'; a.seatTarget = null;
      const desk = this.layout.find(d => d.id === a.desk);
      this.go(a, desk ? this.L.anchor(desk) : this.L.ENTRY, desk ? 'work' : 'idle');
    }
    depart(a, callback) {
      const d = this.layout.find(d => d.id === a.desk), target = a.seatTarget;
      const exit = target ? a.slot.point : this.L.accessPath(d).at(-1);
      a.afterStand = callback; a.transition = { elapsed: 0, duration: .55, from: { ...a.position }, to: { ...exit } }; this.state(a, 'rising');
    }
    command(index, action) {
      const a = this.actors[index]; if (!a || !ACTIONS[action]) return false;
      a.pending = action; this.log(a, `安排：${ACTIONS[action]}`);
      if (a.inRestroom) { if (['using', 'washing'].includes(a.state)) a.remaining = Math.min(a.remaining, 1); return true; }
      // Door sequences must complete before a new command can change destinations.
      if (['opening', 'entering', 'closing', 'using', 'openingExit', 'exiting', 'closingExit', 'riding', 'eating', 'arriving'].includes(a.state)) { if (['using', 'eating', 'riding'].includes(a.state)) a.remaining = Math.min(a.remaining, 1); return true; }
      if (a.transition || a.state === 'leaving' || a.state === 'sitting') return true;
      if (a.hidden) { a.pending = action === 'leave' ? null : action; if (action !== 'leave') { this.state(a, 'offsite', 0); } return true; }
      if (a.seated || a.state === 'working') this.depart(a, () => this.dispatch(a));
      else this.dispatch(a);
      return true;
    }
    dispatch(a) {
      const action = a.pending || 'return'; a.pending = null; this.release(a); a.routePoints = []; a.transition = null; a.seated = false; a.seatTarget = null; a.activity = action;
      if (action === 'return') return this.work(a);
      if (['commute', 'leave', 'eat'].includes(action)) return this.acquire(a, 'lifts');
      if (action === 'restroom') return this.acquire(a, a.gender === '女' ? 'womensRoom' : 'mensRoom');
      if (action === 'stroll') {
        const choices = [point(-3, .1), point(4, 5.4), point(-6, 5.5), point(8.8, -2.8)];
        const end = choices[(a.index + a.visits) % choices.length];
        return this.go(a, end, 'stroll');
      }
      this.acquire(a, action);
    }
    queuePoint(a, kind) {
      if (kind === 'water') {
        const occupied = this.waiters.filter(w => w.kind === kind).map(w => w.parking);
        for (let i = 0; i < 8; i++) {
          const p = point(9.95 - i * .65, this.facilities.water[0].point.z);
          if (!occupied.some(q => this.L.distance(p, q) < .4) && this.L.walkable(p, this.layout)) return p;
        }
      }
      return { ...a.position };
    }
    acquire(a, kind) {
      const slots = kind === 'lifts' ? [this.facilities.lifts[a.index % 3]] : this.facilities[kind];
      const slot = slots.find(s => !this.owners.has(s.id));
      if (slot && !this.waiters.some(w => w.kind === kind && (kind !== 'lifts' || w.actor % 3 === a.index % 3))) {
        this.owners.set(slot.id, a.index); a.slot = slot; return this.go(a, slot.point, 'facility');
      }
      const parking = this.queuePoint(a, kind); this.waiters.push({ actor: a.index, kind, parking });
      this.go(a, parking, 'queue');
    }
    promote() {
      for (const w of [...this.waiters]) {
        const a = this.actors[w.actor]; if (a.socialOwner || a.state !== 'queued' || a.next !== 'queue') continue;
        const slots = w.kind === 'lifts' ? [this.facilities.lifts[a.index % 3]] : this.facilities[w.kind];
        const slot = slots.find(s => !this.owners.has(s.id)); if (!slot) continue;
        // Preserve FIFO even while the head is still walking to its queue spot.
        const head = this.waiters.find(q => q.kind === w.kind && (w.kind !== 'lifts' || q.actor % 3 === a.index % 3)); if (head !== w) continue;
        this.waiters = this.waiters.filter(q => q !== w); this.owners.set(slot.id, a.index); a.slot = slot; this.go(a, slot.point, 'facility');
      }
    }
    arrive(a) {
      const next = a.next;
      if (next === 'social') { this.state(a, 'socialWaiting'); return; }
      if (next === 'idle') { this.state(a, 'idle'); return; }
      if (next === 'work') { const d = this.layout.find(d => d.id === a.desk); this.route(a, [a.position, ...this.L.accessPath(d).slice(1)], 'sitWork', 'sitting'); return; }
      if (next === 'sitWork' || next === 'sitFacility') {
        const destination = next === 'sitWork' ? this.L.anchor(this.layout.find(d => d.id === a.desk), 'seat') : a.slot.seat;
        a.transition = { elapsed: 0, duration: .6, from: { ...a.position }, to: { x: destination.x, z: destination.z } };
        a.next = next === 'sitWork' ? 'working' : a.slot.stay; this.state(a, 'settling'); return;
      }
      if (next === 'stood') { a.seated = false; a.seatTarget = null; const cb = a.afterStand; a.afterStand = null; cb(); return; }
      if (next === 'queue') { this.state(a, 'queued'); return; }
      if (next === 'stroll') { this.state(a, 'strolling', 4); return; }
      if (next === 'facility') {
        if (a.slot.inside) { this.state(a, 'opening', .55); return; }
        if (a.slot.seat) { a.seatTarget = { ...a.slot.seat }; a.next = 'sitFacility'; this.arrive(a); return; }
        a.facing = a.slot.face; this.state(a, a.slot.stay, a.slot.duration); this.log(a, this.status(a)); return;
      }
      if (next === 'inside') { a.hidden = !a.slot.room; a.inRestroom = !!a.slot.room; this.state(a, 'closing', .55); return; }
      if (next === 'outside') { this.state(a, 'closingExit', .55); return; }
      if (next === 'stall') { this.state(a, 'openingStall', .45); return; }
      if (next === 'insideStall') { a.hidden = true; this.state(a, 'closingStall', .45); return; }
      if (next === 'outsideStall') { this.state(a, 'closingStallExit', .45); return; }
      if (next === 'sink') { a.facing = a.slot.sinkFace; this.state(a, 'washing', 3.5); a.bubble = '洗个手，再回工位。'; this.log(a, '在洗手台洗手'); return; }
      if (next === 'restroomExit') { this.state(a, 'openingExit', .55); return; }
    }
    enterFromLift(a) {
      const slot = this.facilities.lifts[a.index % 3]; if (this.owners.has(slot.id)) { a.remaining = .2; return; }
      this.owners.set(slot.id, a.index); a.slot = slot; a.position = { ...slot.inside }; this.state(a, 'openingExit', .55); this.log(a, `电梯到达 ${this.floor}F`);
    }
    nextAuto(a) {
      const cycle = ['water', 'meeting', 'restroom', 'printer', 'lounge', 'reception', 'stroll', 'eat'];
      return cycle[(a.index + a.visits++) % cycle.length];
    }
    gather(indices) {
      if (this.meeting) return false;
      const members = [...new Set(indices)].filter(i => this.actors[i] && !this.actors[i].hidden).slice(0, 3);
      if (members.length < 2) return false;
      this.meeting = { members, invited: this.time, end: null };
      for (const i of members) { this.actors[i].invitation = true; this.command(i, 'meeting'); }
      return true;
    }
    updateMeeting() {
      const meeting = this.meeting; if (!meeting) return;
      meeting.members = meeting.members.filter(i => {
        const a = this.actors[i], participating = (a.activity === 'meeting' && (!a.pending || a.pending === 'meeting')) || a.pending === 'meeting';
        if (!participating) a.invitation = false; return participating;
      });
      if (!meeting.members.length) { this.meeting = null; return; }
      const present = meeting.members.map(i => this.actors[i]).filter(a => a.state === 'meeting');
      if (!meeting.end && (present.length === meeting.members.length || this.time - meeting.invited > 90)) {
        meeting.end = this.time + 14;
        for (const i of meeting.members) if (this.actors[i].state !== 'meeting') this.command(i, 'return');
        present.forEach(a => this.log(a, '同事就座，开始会议'));
      }
      for (const a of present) { a.remaining = meeting.end ? meeting.end - this.time : Infinity; if (!meeting.end) a.bubble = '等其他同事就座，再一起开始。'; }
    }
    step(dt) {
      this.time += dt; this.promote(); this.updateMeeting();
      for (const a of this.actors) {
        a.elapsed += dt; a.remaining -= dt;
        if (a.transition) {
          const t = a.transition; t.elapsed = Math.min(t.duration, t.elapsed + dt); const p = t.elapsed / t.duration, q = p * p * (3 - 2 * p);
          a.position = point(t.from.x + (t.to.x - t.from.x) * q, t.from.z + (t.to.z - t.from.z) * q);
          if (p >= 1) {
            a.transition = null;
            if (a.state === 'settling') { a.seated = true; this.state(a, a.next, a.next === 'working' ? 18 + a.index * 2 : a.slot.duration); this.log(a, this.status(a)); if (a.pending) this.depart(a, () => this.dispatch(a)); }
            else if (a.seatTarget) { a.next = 'stood'; this.arrive(a); }
            else { a.seated = false; const path = this.L.accessPath(this.layout.find(d => d.id === a.desk)); this.route(a, [a.position, ...path.slice(0, -1).reverse()], 'stood', 'leaving'); }
          }
          continue;
        }
        if (a.routePoints.length) { this.move(a, dt); continue; }
        const slot = a.slot;
        if (a.state === 'offsite' && a.remaining <= 0) this.enterFromLift(a);
        else if (a.state === 'opening') { this.doors[slot.id] = Math.min(1, a.elapsed / .55); if (a.remaining <= 0) this.route(a, [a.position, slot.inside], 'inside', 'entering'); }
        else if (a.state === 'closing') {
          this.doors[slot.id] = Math.max(0, 1 - a.elapsed / .55);
          if (a.remaining <= 0) {
            if (a.activity === 'restroom') {
              if (slot.room) { this.go(a, slot.stallApproach, 'stall'); this.log(a, '进入洗手间，前往隔间'); }
              else { this.state(a, 'using', slot.duration); this.log(a, '进入洗手间'); }
            }
            else { this.release(a); this.state(a, a.activity === 'eat' ? 'eating' : a.activity === 'leave' ? 'away' : 'riding', a.activity === 'eat' ? 22 : 5); this.log(a, this.status(a)); }
          }
        } else if (['using', 'eating', 'riding'].includes(a.state) && a.remaining <= 0) {
          if (a.state === 'using') this.state(a, slot.room ? 'openingStallExit' : 'openingExit', slot.room ? .45 : .55); else this.state(a, 'offsite', 0);
        } else if (a.state === 'openingExit') { this.doors[slot.id] = Math.min(1, a.elapsed / .55); if (a.remaining <= 0) { a.hidden = false; this.route(a, [slot.inside, slot.point], 'outside', 'exiting'); } }
        else if (a.state === 'closingExit') {
          this.doors[slot.id] = Math.max(0, 1 - a.elapsed / .55);
          if (a.remaining <= 0) { a.inRestroom = false; this.release(a); this.dispatch(a); }
        } else if (a.state === 'openingStall') {
          this.doors[`${slot.id}-stall`] = Math.min(1, a.elapsed / .45);
          if (a.remaining <= 0) this.route(a, [a.position, slot.stallInside], 'insideStall', 'enteringStall');
        } else if (a.state === 'closingStall') {
          this.doors[`${slot.id}-stall`] = Math.max(0, 1 - a.elapsed / .45);
          if (a.remaining <= 0) { this.state(a, 'using', slot.duration); this.log(a, '隔间使用中'); }
        } else if (a.state === 'openingStallExit') {
          this.doors[`${slot.id}-stall`] = Math.min(1, a.elapsed / .45);
          if (a.remaining <= 0) { a.hidden = false; this.route(a, [a.position, slot.stallApproach], 'outsideStall', 'exitingStall'); }
        } else if (a.state === 'closingStallExit') {
          this.doors[`${slot.id}-stall`] = Math.max(0, 1 - a.elapsed / .45);
          if (a.remaining <= 0) this.go(a, slot.sink, 'sink');
        } else if (a.state === 'washing' && a.remaining <= 0) {
          this.go(a, slot.inside, 'restroomExit');
        } else if (a.state === 'working' && (a.pending || (this.auto && a.remaining <= 0))) {
          a.pending ||= this.nextAuto(a); this.depart(a, () => this.dispatch(a));
        } else if (['drinking', 'meeting', 'resting', 'printing', 'receiving', 'strolling', 'glass'].includes(a.state) && a.remaining <= 0) {
          a.pending ||= 'return'; if (a.seated) this.depart(a, () => this.dispatch(a)); else this.dispatch(a);
        } else if (a.state === 'queued' && a.next === 'retry' && a.remaining <= 0) this.work(a);
        if (a.state === 'meeting' && (!a.invitation || this.meeting?.end)) a.bubble = ['这次先确认用户需求。', '我补充一下关键路径。', '好的，会后同步行动项。'][Math.floor(a.elapsed / 4 + a.index) % 3];
      }
    }
    move(a, dt) {
      const goal = a.routePoints[0], dx = goal.x - a.position.x, dz = goal.z - a.position.z, distance = Math.hypot(dx, dz), travel = Math.min(distance, dt * (['sitting', 'leaving', 'entering', 'exiting'].includes(a.state) ? .95 : 1.35));
      const next = distance < .0001 ? { ...goal } : point(a.position.x + dx / distance * travel, a.position.z + dz / distance * travel);
      const ordinary = a.state === 'moving';
      const blocker = ordinary && this.actors.find(b => {
        if (b === a || b.hidden || b.seated || b.state === 'working') return false;
        const before = this.L.distance(a.position, b.position), after = this.L.distance(next, b.position);
        return after < .36 && (before >= .36 || after <= before + .0001);
      });
      if (blocker) {
        a.blocked += dt;
        // Deterministic side steps break head-on waits; never cross furniture.
        if (a.blocked > (a.index > blocker.index ? .7 : 1.5) && distance > .001) {
          const people = this.actors.filter(b => b !== a && !b.hidden && !b.seated).map(b => ({ ...b.position, radius: Math.min(.42, Math.max(.05, this.L.distance(a.position, b.position) - .001)) }));
          const detour = this.L.path(a.position, a.destination, this.layout, people);
          if (detour) { a.routePoints = detour.slice(1); a.routeVersion++; a.blocked = 0; return; }
          for (const sign of [1, -1]) {
            const side = point(a.position.x - dz / distance * .6 * sign, a.position.z + dx / distance * .6 * sign);
            const onward = this.L.path(side, a.destination, this.layout, people);
            if (onward && this.L.clear(a.position, side, this.layout) && !this.actors.some(b => b !== a && !b.hidden && this.L.distance(side, b.position) < .45)) { a.routePoints = [side, ...onward.slice(1)]; a.routeVersion++; break; }
          }
          a.blocked = 0;
        }
        return;
      }
      a.blocked = 0; a.position = next;
      const sx = dx - dz, sy = dx + dz; if (distance > .001) a.facing = sy >= 0 ? (sx >= 0 ? 1 : 0) : (sx >= 0 ? 3 : 2);
      if (distance <= travel + .0001) { a.routePoints.shift(); if (!a.routePoints.length) this.arrive(a); }
    }
    snapshot() { return { time: this.time, auto: this.auto, doors: { ...this.doors }, owners: Object.fromEntries(this.owners), waiters: this.waiters.map(w => ({ ...w })), events: this.events.slice(0, 8), actors: this.actors.map(a => ({ index: a.index, name: a.name, state: a.state, status: this.status(a), activity: a.activity, hidden: a.hidden, inRestroom: a.inRestroom, pending: a.pending, slot: a.slot?.id, seated: a.seated, position: { ...a.position }, error: a.error })) }; }
  }
  const api = { Simulation, facilities, ACTIONS, STATES }; root.Office3DLife = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
