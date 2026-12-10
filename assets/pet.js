/* ============================================================================
   桌宠「咖喱狗」网页版：点击卡片打开，可拖动、点击互动、右键菜单、滚轮缩放
   ========================================================================== */
(function () {
  'use strict';

  var card = document.getElementById('petCard');
  var modal = document.getElementById('petModal');
  if (!card || !modal) return;

  var stage = document.getElementById('petStage');
  var pet = document.getElementById('pet');
  var bubble = document.getElementById('petBubble');
  var zzz = document.getElementById('petZzz');
  var hearts = document.getElementById('petHearts');
  var menu = document.getElementById('petMenu');
  var closeBtn = document.getElementById('petClose');
  var menuBtn = document.getElementById('petMenuBtn');
  var bone = document.getElementById('petBone');

  var BASE = 170;
  var MIN_SCALE = 0.35;
  var MAX_SCALE = 2.5;
  var scale = 1;
  var pos = { x: 0, y: 0 };
  var drag = null;
  var moved = 0;
  var sleeping = false;
  var following = false;
  var walking = false;
  var followRaf = 0;
  var walkTimer = 0;
  var bubbleTimer = 0;
  var mouse = null;

  var CHAT_LINES = [
    '汪！今天也要一起加油',
    '我在桌面上等你很久啦',
    '要不要摸摸头？',
    '冬天到了，记得多穿点',
    '我会一直陪着你的哦'
  ];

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

  function wake() {
    if (!sleeping) return;
    sleeping = false;
    pet.classList.remove('sleeping');
    say('唔…被你叫醒啦');
  }

  function stopFollow() {
    if (!following) return;
    following = false;
    cancelAnimationFrame(followRaf);
    pet.classList.remove('following');
  }

  function stopWalk() {
    if (!walking) return;
    walking = false;
    clearInterval(walkTimer);
    pet.classList.remove('walking');
  }

  function startWalk() {
    stopFollow();
    wake();
    walking = true;
    pet.classList.add('walking');
    say('跑起来啦～');
    var turn = function () {
      if (!walking) return;
      var s = stageSize();
      var tx = s.w * (0.15 + Math.random() * 0.7);
      var ty = s.h * (0.45 + Math.random() * 0.35);
      var body = pet.querySelector('.pet-body');
      if (body) body.classList.toggle('flip', tx < pos.x);
      setPos(tx, ty, true);
    };
    turn();
    clearInterval(walkTimer);
    walkTimer = setInterval(turn, 1500);
  }

  function startFollow() {
    wake();
    stopWalk();
    following = true;
    pet.classList.add('following');
    say('跟着你走～');
    var step = function () {
      if (!following || !mouse) { followRaf = requestAnimationFrame(step); return; }
      var s = stageSize();
      var tx = mouse.x, ty = mouse.y - 40;
      var nx = pos.x + (tx - pos.x) * 0.09;
      var ny = pos.y + (ty - pos.y) * 0.09;
      var body = pet.querySelector('.pet-body');
      if (body) body.classList.toggle('flip', tx < pos.x);
      setPos(nx, ny);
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

  function feed() {
    wake();
    pet.classList.add('eating');
    bone.classList.remove('drop');
    void bone.offsetWidth;
    bone.classList.add('drop');
    say('真香！还有吗？');
    setTimeout(function () { pet.classList.remove('eating'); }, 1600);
  }

  function togglePin() {
    var on = pet.classList.toggle('pinned');
    say(on ? '已经置顶啦，谁也挡不住我' : '取消置顶，那我就随便待着');
  }

  function openMenu(x, y) {
    var s = stageSize();
    menu.classList.add('show');
    var mw = menu.offsetWidth || 156;
    var mh = menu.offsetHeight || 320;
    var left = Math.min(Math.max(x, 10), s.w - mw - 10);
    var top = Math.min(Math.max(y, 10), s.h - mh - 10);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function closeMenu() {
    menu.classList.remove('show');
  }

  function openPet() {
    wake();
    stopWalk();
    stopFollow();
    closeMenu();
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('pet-open');
    scale = 1;
    pet.style.setProperty('--s', '1');
    var s = stageSize();
    setPos(s.w / 2, s.h * 0.62);
    say('汪！我是咖喱狗，右键或点「菜单」试试～', 3200);
    setTimeout(function () { closeBtn.focus(); }, 30);
  }

  function closePet() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('pet-open');
    stopWalk();
    stopFollow();
    clearInterval(walkTimer);
    clearTimeout(bubbleTimer);
    sleeping = false;
    pet.classList.remove('sleeping', 'eating', 'pinned');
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

  /* ---------------- 拖动 / 点击 ---------------- */
  pet.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var r = stage.getBoundingClientRect();
    drag = { dx: e.clientX - r.left - pos.x, dy: e.clientY - r.top - pos.y };
    moved = 0;
    closeMenu();
    stopFollow();
    stopWalk();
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
    setPos(nx, ny);
  });

  pet.addEventListener('pointerup', function (e) {
    if (!drag) return;
    drag = null;
    pet.classList.remove('dragging');
    if (moved < 6) {
      if (sleeping) { wake(); return; }
      var actions = ['jump', 'squash', 'shake'];
      var action = actions[Math.floor(Math.random() * actions.length)];
      flash(action, action === 'jump' ? 620 : 520);
      say(['汪！', '嘿嘿，痒痒的', '再点我一下试试'][Math.floor(Math.random() * 3)], 1200);
    } else {
      flash('squash', 420);
    }
  });

  pet.addEventListener('pointercancel', function () {
    drag = null;
    pet.classList.remove('dragging');
  });

  /* ---------------- 右键菜单 ---------------- */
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
    if (act === 'chat') { wake(); say(CHAT_LINES[Math.floor(Math.random() * CHAT_LINES.length)]); }
    else if (act === 'pet') { wake(); var body = pet.querySelector('.pet-body'); if (body) body.classList.add('happy'); spawnHearts(); say('呜～好舒服'); setTimeout(function () { if (body) body.classList.remove('happy'); }, 1200); }
    else if (act === 'feed') { feed(); }
    else if (act === 'walk') { if (walking) { stopWalk(); say('那就歇一会儿'); } else { startWalk(); } }
    else if (act === 'sleep') { stopWalk(); stopFollow(); sleeping = true; pet.classList.add('sleeping'); say('晚安… Z z z', 2600); }
    else if (act === 'follow') { if (following) { stopFollow(); say('不跟啦，我自己玩'); } else { startFollow(); } }
    else if (act === 'size-up') { applyScale(scale + 0.15); say('变大一点！'); }
    else if (act === 'size-down') { applyScale(scale - 0.15); say('变小一点～'); }
    else if (act === 'pin') { togglePin(); }
    else if (act === 'exit') { closePet(); }
  });

  /* ---------------- 滚轮缩放 ---------------- */
  stage.addEventListener('wheel', function (e) {
    var overPet = pet.contains(e.target);
    if (!overPet) return;
    e.preventDefault();
    applyScale(scale + (e.deltaY < 0 ? 0.08 : -0.08));
  }, { passive: false });

  /* ---------------- 跟随鼠标 ---------------- */
  stage.addEventListener('pointermove', function (e) {
    var r = stage.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  });

  /* ---------------- 其他关闭方式 ---------------- */
  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('show')) return;
    if (e.key === 'Escape') closePet();
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target === stage) closeMenu();
  });
})();
