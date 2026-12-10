/* ============================================================================
   桌宠「咖喱狗」网页版（真实素材版）
   素材：偷窥 / 问好 / 聊天 / 摸头 / 恰饭 / 散步 / 睡觉 / 跟随 / mj / 工作
   ========================================================================== */
(function () {
  'use strict';

  var card = document.getElementById('petCard');
  var modal = document.getElementById('petModal');
  if (!card || !modal) return;

  var stage = document.getElementById('petStage');
  var pet = document.getElementById('pet');
  var body = pet.querySelector('.pet-body');
  var img = document.getElementById('petImg');
  var bubble = document.getElementById('petBubble');
  var hearts = document.getElementById('petHearts');
  var menu = document.getElementById('petMenu');
  var closeBtn = document.getElementById('petClose');
  var menuBtn = document.getElementById('petMenuBtn');

  var ASSETS = 'assets/pet/';
  var IMG = {
    peek: ASSETS + 'peek.png',
    greet: ASSETS + 'greet.png',
    chat: ASSETS + 'chat.png',
    pet: ASSETS + 'pet.png',
    feed: ASSETS + 'feed.png',
    walk: ASSETS + 'walk.png',
    sleep: ASSETS + 'sleep.png',
    follow: ASSETS + 'follow.png',
    mj: ASSETS + 'mj.png',
    work: ASSETS + 'work.png'
  };
  Object.keys(IMG).forEach(function (k) { var i = new Image(); i.src = IMG[k]; });

  var BASE = 200;
  var MIN_SCALE = 0.35;
  var MAX_SCALE = 2.5;
  var IDLE_MS = 30000;

  var scale = 1;
  var pos = { x: 0, y: 0 };
  var state = 'peek';
  var drag = null;
  var moved = 0;
  var hovering = false;
  var sleeping = false;
  var following = false;
  var walking = false;
  var busy = false;

  var followRaf = 0;
  var walkTimer = 0;
  var bubbleTimer = 0;
  var idleTimer = 0;
  var actionTimer = 0;
  var chatTimer = 0;
  var workTimer = 0;
  var mouse = null;

  var CHAT_LINES = [
    '今天也要元气满满哦！',
    '你在干嘛呀？陪我玩嘛～',
    '摸摸头，长高高！',
    '我饿了，想吃小蛋糕…',
    '嘿嘿，被你抓到啦！',
    '我是桌宠小精灵，专治不开心！',
    '偷偷告诉你，我其实会飞哦（并不会）'
  ];
  var WORK_LINES = ['这个 bug 好难啊…', '敲敲敲，代码快出来', '今天也要好好干活', '改完这版就下班！'];
  var MJ_LINES = ['能力越大，责任越大！'];

  function stageSize() {
    return { w: stage.clientWidth, h: stage.clientHeight };
  }

  function half() {
    return BASE * scale / 2;
  }

  function clampPos(x, y) {
    var s = stageSize();
    var hx = Math.min(half(), s.w / 2);
    var hy = Math.min(half(), s.h / 2);
    return {
      x: Math.min(Math.max(x, hx + 4), s.w - hx - 4),
      y: Math.min(Math.max(y, hy + 4), s.h - hy - 4)
    };
  }

  function setPos(x, y, animate) {
    pos = clampPos(x, y);
    pet.style.transition = animate ? 'left .9s ease-in-out, top .9s ease-in-out' : 'none';
    pet.style.left = pos.x + 'px';
    pet.style.top = pos.y + 'px';
  }

  function applyScale(next) {
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
    pet.style.setProperty('--s', scale.toFixed(2));
    setPos(pos.x, pos.y);
  }

  function setState(name) {
    if (!IMG[name] || state === name) return;
    state = name;
    pet.setAttribute('data-state', name);
    img.src = IMG[name];
  }

  function say(text, ms) {
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.classList.remove('show'); }, ms || 2400);
  }

  function flash(cls, ms) {
    pet.classList.remove(cls);
    void pet.offsetWidth;
    pet.classList.add(cls);
    setTimeout(function () { pet.classList.remove(cls); }, ms || 700);
  }

  function clearActionTimer() {
    clearTimeout(actionTimer);
    clearInterval(chatTimer);
    clearInterval(workTimer);
    pet.classList.remove('chatting', 'working', 'wiggling', 'chewing', 'mj-show');
    body.classList.remove('mj-flip');
    busy = false;
  }

  function restoreState() {
    if (sleeping) { setState('sleep'); return; }
    if (walking) { setState('walk'); return; }
    if (following) { setState('follow'); return; }
    setState(hovering ? 'greet' : 'peek');
  }

  function endAction() {
    clearActionTimer();
    restoreState();
  }

  function startAction(name, duration) {
    stopWalk();
    stopFollow();
    wake(false);
    clearActionTimer();
    busy = true;
    setState(name);
    if (duration) actionTimer = setTimeout(endAction, duration);
  }

  function wake(speak) {
    if (!sleeping) return;
    sleeping = false;
    pet.classList.remove('sleeping');
    setState(hovering ? 'greet' : 'peek');
    if (speak !== false) say('唔…被你叫醒啦');
  }

  function stopFollow() {
    if (!following) return;
    following = false;
    cancelAnimationFrame(followRaf);
    pet.classList.remove('following');
    if (!busy) restoreState();
  }

  function stopWalk() {
    if (!walking) return;
    walking = false;
    clearInterval(walkTimer);
    pet.classList.remove('walking', 'walk-pause');
    if (!busy) restoreState();
  }

  function startWalk() {
    wake(false);
    stopFollow();
    clearActionTimer();
    walking = true;
    setState('walk');
    pet.classList.add('walking');
    say('妈妈带我出门散步啦～');
    var turn = function () {
      if (!walking) return;
      var s = stageSize();
      var tx = s.w * (0.15 + Math.random() * 0.7);
      var ty = s.h * (0.35 + Math.random() * 0.4);
      if (tx < pos.x) body.classList.add('flip'); else body.classList.remove('flip');
      setPos(tx, ty, true);
      pet.classList.add('walk-pause');
      setTimeout(function () { pet.classList.remove('walk-pause'); }, 700);
    };
    turn();
    clearInterval(walkTimer);
    walkTimer = setInterval(turn, 1700);
  }

  function startFollow() {
    wake(false);
    stopWalk();
    clearActionTimer();
    following = true;
    setState('follow');
    pet.classList.add('following');
    say('戴上墨镜，走到哪跟到哪～');
    var step = function () {
      if (!following) return;
      if (mouse) {
        var tx = mouse.x;
        var ty = mouse.y - 40;
        var nx = pos.x + (tx - pos.x) * 0.09;
        var ny = pos.y + (ty - pos.y) * 0.09;
        if (tx < pos.x) body.classList.add('flip'); else body.classList.remove('flip');
        setPos(nx, ny);
      }
      followRaf = requestAnimationFrame(step);
    };
    followRaf = requestAnimationFrame(step);
  }

  function spawnHearts() {
    for (var i = 0; i < 5; i++) {
      var h = document.createElement('span');
      h.className = 'heart';
      h.style.left = (Math.random() * 70 + 15) + '%';
      h.style.animationDelay = (i * 0.08).toFixed(2) + 's';
      hearts.appendChild(h);
      (function (node) {
        setTimeout(function () { node.remove(); }, 1400);
      })(h);
    }
  }

  function doChat() {
    startAction('chat', 7000);
    pet.classList.add('chatting');
    var lines = CHAT_LINES.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4);
    var i = 0;
    var next = function () {
      if (!busy || state !== 'chat') return;
      say(lines[i % lines.length], 1800);
      i++;
      chatTimer = setTimeout(next, 1750);
    };
    next();
  }

  function doPet() {
    startAction('pet', 2600);
    pet.classList.add('wiggling');
    spawnHearts();
    say('呜～好舒服');
  }

  function doFeed() {
    startAction('feed', 4200);
    pet.classList.add('chewing');
    say('啊呜啊呜，真好吃！');
    setTimeout(function () {
      if (busy) say('还有吗？再来一碗！', 1800);
    }, 2100);
  }

  function doMj() {
    startAction('mj', 2400);
    body.classList.add('mj-flip');
    pet.classList.add('mj-show');
    say(MJ_LINES[0], 2200);
  }

  function doWork() {
    startAction('work', 9000);
    pet.classList.add('working');
    var i = 0;
    say(WORK_LINES[0], 2000);
    workTimer = setInterval(function () {
      if (!busy) return;
      i++;
      say(WORK_LINES[i % WORK_LINES.length], 2000);
    }, 2200);
  }

  function doSleep() {
    clearActionTimer();
    stopWalk();
    stopFollow();
    sleeping = true;
    setState('sleep');
    pet.classList.add('sleeping');
    say('晚安… Z z z', 2600);
  }

  function togglePin() {
    var on = pet.classList.toggle('pinned');
    say(on ? '已经置顶啦，谁也挡不住我' : '取消置顶，那我就随便待着');
  }

  function openMenu(x, y) {
    var s = stageSize();
    menu.classList.add('show');
    var mw = menu.offsetWidth || 156;
    var mh = menu.offsetHeight || 340;
    menu.style.left = Math.min(Math.max(x, 10), s.w - mw - 10) + 'px';
    menu.style.top = Math.min(Math.max(y, 10), s.h - mh - 10) + 'px';
  }

  function closeMenu() {
    menu.classList.remove('show');
  }

  function openPet() {
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('pet-open');
    scale = 1;
    pet.style.setProperty('--s', '1');
    sleeping = false;
    following = false;
    walking = false;
    busy = false;
    clearActionTimer();
    stopWalk();
    stopFollow();
    closeMenu();
    pet.classList.remove('sleeping', 'pinned');
    body.classList.remove('flip', 'mj-flip');
    var s = stageSize();
    setPos(s.w / 2, s.h * 0.62);
    setState('peek');
    say('汪！我是咖喱狗，靠近我试试～', 3200);
    setTimeout(function () { closeBtn.focus(); }, 30);
  }

  function closePet() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('pet-open');
    clearActionTimer();
    clearInterval(walkTimer);
    clearTimeout(bubbleTimer);
    clearTimeout(idleTimer);
    clearInterval(workTimer);
    cancelAnimationFrame(followRaf);
    sleeping = following = walking = false;
    pet.classList.remove('sleeping', 'pinned', 'walking');
    bubble.classList.remove('show');
    closeMenu();
  }

  /* ---------------- 卡片入口 ---------------- */
  card.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    openPet();
  });
  card.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPet();
    }
  });

  closeBtn.addEventListener('click', closePet);
  menuBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (menu.classList.contains('show')) { closeMenu(); return; }
    var r = menuBtn.getBoundingClientRect();
    var s = stage.getBoundingClientRect();
    openMenu(r.left - s.left, r.top - s.top - 8);
  });

  /* ---------------- 悬停问好 / 30 秒回偷窥 ---------------- */
  pet.addEventListener('pointerenter', function () {
    hovering = true;
    clearTimeout(idleTimer);
    if (!busy && !sleeping && !walking && !following) setState('greet');
  });
  pet.addEventListener('pointerleave', function () {
    hovering = false;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (!busy && !sleeping && !walking && !following) setState('peek');
    }, IDLE_MS);
  });

  /* ---------------- 拖动 / 点击 ---------------- */
  pet.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var r = stage.getBoundingClientRect();
    drag = { dx: e.clientX - r.left - pos.x, dy: e.clientY - r.top - pos.y };
    moved = 0;
    closeMenu();
    stopFollow();
    stopWalk();
    if (!sleeping) clearActionTimer();
    pet.classList.add('dragging');
    if (pet.setPointerCapture && e.pointerId !== undefined) {
      try { pet.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    e.preventDefault();
  });

  pet.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var r = stage.getBoundingClientRect();
    var nx = e.clientX - r.left - drag.dx;
    var ny = e.clientY - r.top - drag.dy;
    moved += Math.abs(nx - pos.x) + Math.abs(ny - pos.y);
    if (nx < pos.x) body.classList.add('flip'); else body.classList.remove('flip');
    setPos(nx, ny);
  });

  pet.addEventListener('pointerup', function () {
    if (!drag) return;
    drag = null;
    pet.classList.remove('dragging');
    if (moved < 6) {
      if (sleeping) { wake(); return; }
      var actions = ['jump', 'squash', 'shake'];
      var action = actions[Math.floor(Math.random() * actions.length)];
      flash(action, action === 'jump' ? 640 : 540);
      say(['汪！', '嘿嘿，痒痒的', '再点我一下试试'][Math.floor(Math.random() * 3)], 1300);
    } else {
      flash('squash', 440);
      if (!busy) restoreState();
    }
  });

  pet.addEventListener('pointercancel', function () {
    drag = null;
    pet.classList.remove('dragging');
  });

  /* ---------------- 右键菜单 / 顶部按钮 ---------------- */
  stage.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    var r = stage.getBoundingClientRect();
    openMenu(e.clientX - r.left, e.clientY - r.top);
  });

  menu.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    closeMenu();
    if (act === 'chat') doChat();
    else if (act === 'pet') doPet();
    else if (act === 'feed') doFeed();
    else if (act === 'walk') { if (walking) { stopWalk(); say('散步结束，歇一会儿～'); } else startWalk(); }
    else if (act === 'sleep') { if (sleeping) { wake(); } else doSleep(); }
    else if (act === 'follow') { if (following) { stopFollow(); say('不跟啦，我自己玩'); } else startFollow(); }
    else if (act === 'mj') doMj();
    else if (act === 'work') doWork();
    else if (act === 'size-up') { applyScale(scale + 0.15); say('变大一点！'); }
    else if (act === 'size-down') { applyScale(scale - 0.15); say('变小一点～'); }
    else if (act === 'pin') togglePin();
    else if (act === 'exit') closePet();
  });

  /* ---------------- 滚轮缩放 ---------------- */
  stage.addEventListener('wheel', function (e) {
    if (!pet.contains(e.target)) return;
    e.preventDefault();
    applyScale(scale + (e.deltaY < 0 ? 0.08 : -0.08));
  }, { passive: false });

  stage.addEventListener('pointermove', function (e) {
    var r = stage.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  });

  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('show')) return;
    if (e.key === 'Escape') closePet();
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target === stage) closeMenu();
  });
})();
