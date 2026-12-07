/* Bridge between OfficeUI / OfficeDecor / OfficeActor and the Three.js 3D pixel backdrop. */
(function (root) {
  'use strict';

  let modPromise = null;
  let mod = null;
  let ticket = 0;
  let currentDoors = { mensRoom: 0, womensRoom: 0 };

  function loadModule() {
    if (!modPromise) {
      modPromise = import('./office-pixel-3d-main.js')
        .then(m => {
          mod = m;
          return m;
        })
        .catch(err => {
          modPromise = null;
          console.warn('[office-pixel-3d] fallback to 2D pixel backdrop:', err);
          return null;
        });
    }
    return modPromise;
  }

  function readDecorState(floor) {
    if (floor !== 3) return null;
    if (root.OfficeDecor?.currentState) return root.OfficeDecor.currentState();
    const c = root.state?.career;
    const saved = root.OfficeDecor?.saved;
    if (!c || !saved) return null;
    const desks = {};
    for (const p of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) {
      desks[p] = saved(c, 3, 'desk', p);
    }
    return {
      floor: saved(c, 3, 'floor'),
      carpet: saved(c, 3, 'carpet'),
      desks,
      editing: false,
      category: 'floor',
      selectedPod: 'D'
    };
  }

  function sync(shell, floor, visualStyle) {
    const myTicket = ++ticket;
    const canvasWrap = shell?.querySelector('.office-canvas');
    if (!shell?.isConnected || !canvasWrap || visualStyle !== 'pixel') {
      mod?.unmountScene?.();
      canvasWrap?.removeAttribute('data-pixel-3d');
      return;
    }
    if (mod) {
      try {
        mod.mountScene(canvasWrap, floor, readDecorState(floor), currentDoors);
      } catch (err) {
        canvasWrap.removeAttribute('data-pixel-3d');
        console.warn('[office-pixel-3d] render error:', err);
      }
      return;
    }
    loadModule().then(m => {
      if (!m || myTicket !== ticket || !canvasWrap.isConnected) return;
      if (shell.dataset.visualStyle !== 'pixel') return;
      try {
        m.mountScene(canvasWrap, floor, readDecorState(floor), currentDoors);
      } catch (err) {
        canvasWrap.removeAttribute('data-pixel-3d');
        console.warn('[office-pixel-3d] mount error:', err);
      }
    });
  }

  function syncDecor() {
    if (!mod) return;
    const state = readDecorState(3);
    if (state) mod.updateDecor(state);
  }

  function syncDoors(mensOpen = 0, womensOpen = 0) {
    currentDoors.mensRoom = mensOpen;
    currentDoors.womensRoom = womensOpen;
    mod?.updateDoors?.(mensOpen, womensOpen);
  }

  function resize() {
    mod?.resizeScene?.();
  }

  function unmount() {
    ++ticket;
    mod?.unmountScene?.();
  }

  // Pre-warm module if user already saved pixel style
  if (root.document?.documentElement?.getAttribute('data-workspace-style') === 'pixel') {
    loadModule();
  }

  root.OfficePixelBackdrop = {
    sync,
    syncDecor,
    syncDoors,
    resize,
    unmount,
    isReady: () => !!root.document?.querySelector('.office-canvas[data-pixel-3d="ready"]')
  };
})(window);
