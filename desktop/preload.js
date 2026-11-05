// 最小 preload：游戏本体是纯前端，不需要 Node 能力。
// 仅暴露一个标识，方便未来在游戏内判断是否运行于桌面壳。
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('desktop', { isDesktop: true });