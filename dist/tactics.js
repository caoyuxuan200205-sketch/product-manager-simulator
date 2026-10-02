/*
 * 战术系统 tactics.js · v0.1.0
 *
 * 骨架占位：提供空的 ensure / handleAction / page 接口。
 * 等待策划内容填充后，在此实现战术配置、保存与读取。
 *
 * 当前职责：
 *   1. 暴露 Tactics.ensure(c) 幂等接口，保证存档结构存在
 *   2. 暴露 Tactics.handleAction(action,data) 路由占位
 *   3. root.Tactics 全局挂载，供 app.js / career.js 调用
 *
 * 不做：
 *   - 任何业务逻辑（等策划填充）
 *   - 任何存档迁移（确保函数预留但暂不写入数据）
 */
(function(root){
  'use strict';

  function ensure(c){
    c = c || root.state?.career || {};
    if(!c.tactics) c.tactics = { version:1, setup:null, slots:{} };
    return c.tactics;
  }

  function handleAction(action/*, data*/){
    if(!action?.startsWith('tactics-')) return false;
    // 等待填充：根据 action 处理战术配置变更
    return true;
  }

  const api = { ensure, handleAction };
  root.Tactics = api;
  if(typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
