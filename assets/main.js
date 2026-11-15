/* ============================================================================
   公共交互脚本
   1) 神经网络粒子背景
   2) 滚动渐入 + 导航状态
   3) 横评页的六维雷达图
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================================
     1. 神经网络粒子背景
     每个粒子缓慢漂移，距离足够近时连一条不断变淡的线，模拟神经元连接
     ========================================================================== */
  function initParticles() {
    var canvas = document.getElementById('net');
    if (!canvas || reduceMotion) return;

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var points = [];
    var mouse = { x: -9999, y: -9999 };
    var LINK_DIST = 132; // 连线的最大距离

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 依据屏幕面积决定粒子数量，移动端更少
      var count = Math.min(96, Math.max(34, Math.round(W * H / 19000)));
      points = [];
      for (var i = 0; i < count; i++) {
        points.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.5 + 0.8
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        p.x += p.vx;
        p.y += p.vy;

        // 撞到边缘就反向，保证粒子始终在画面内
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;

        // 鼠标附近的粒子轻微排斥，增加一点互动感
        var dxm = p.x - mouse.x, dym = p.y - mouse.y;
        var dm = Math.hypot(dxm, dym);
        if (dm < 110) {
          p.x += dxm / dm * 0.6;
          p.y += dym / dm * 0.6;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(140, 200, 255, 0.55)';
        ctx.fill();
      }

      // 两两连线：距离越近越亮
      for (var a = 0; a < points.length; a++) {
        for (var b = a + 1; b < points.length; b++) {
          var dx = points[a].x - points[b].x;
          var dy = points[a].y - points[b].y;
          var d = Math.hypot(dx, dy);
          if (d < LINK_DIST) {
            ctx.beginPath();
            ctx.moveTo(points[a].x, points[a].y);
            ctx.lineTo(points[b].x, points[b].y);
            ctx.strokeStyle = 'rgba(94, 225, 193, ' + (0.16 * (1 - d / LINK_DIST)).toFixed(3) + ')';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    window.addEventListener('mouseout', function () {
      mouse.x = -9999;
      mouse.y = -9999;
    });

    resize();
    requestAnimationFrame(tick);
  }

  /* ==========================================================================
     2. 滚动渐入 & 导航
     ========================================================================== */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target); // 只触发一次，避免来回闪烁
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    items.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 6, 5) * 0.06 + 's';
      io.observe(el);
    });
  }

  function initNav() {
    var nav = document.querySelector('.nav');
    if (!nav) return;

    function onScroll() {
      nav.classList.toggle('scrolled', window.scrollY > 24);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 首页：根据当前可见区块高亮导航项
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    var map = {};
    links.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      var sec = document.getElementById(id);
      if (sec) map[id] = link;
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) { l.classList.remove('active'); });
        var active = map[entry.target.id];
        if (active) active.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    Object.keys(map).forEach(function (id) {
      io.observe(document.getElementById(id));
    });
  }

  /* ==========================================================================
     3. 六维雷达图（仅横评详情页使用）
     ========================================================================== */
  function initRadar() {
    var canvas = document.getElementById('radar');
    if (!canvas) return;

    var AXES = ['编程自动化', '文档办公', '创意生产', '易上手', '生态联动', '性价比'];

    var TOOLS = [
      {
        key: 'rae', name: 'Trae CN', color: '#5ee1c1',
        scores: [5.0, 3.5, 3.0, 4.0, 4.0, 4.5],
        note: '把「写代码 + 自动化 + 本机操作」串起来的一把好手'
      },
      {
        key: 'qwen', name: '千问', color: '#8b7bff',
        scores: [3.5, 4.5, 3.5, 4.5, 3.5, 4.5],
        note: '长文档与规划类任务稳，简历、生涯规划都能直接交付'
      },
      {
        key: 'doubao', name: '豆包', color: '#ffc46b',
        scores: [3.0, 4.5, 5.0, 5.0, 4.0, 4.5],
        note: '办公全家桶：PPT、剪辑、调色、定时清理一应俱全'
      }
    ];

    var active = 0;
    var ctx = canvas.getContext('2d');

    function draw() {
      var size = canvas.clientWidth || 380;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      var cx = size / 2;
      var cy = size * 0.53;        // 稍微下移，给顶部轴标签留出空间
      var R = size * 0.31;
      var n = AXES.length;
      var tool = TOOLS[active];

      // ---- 背景网：4 圈同心多边形 + 6 条轴线 ----
      for (var ring = 1; ring <= 4; ring++) {
        var rr = R * ring / 4;
        ctx.beginPath();
        for (var i = 0; i < n; i++) {
          var ang = -Math.PI / 2 + i * 2 * Math.PI / n;
          var x = cx + Math.cos(ang) * rr;
          var y = cy + Math.sin(ang) * rr;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = ring === 4 ? 'rgba(140,175,230,0.28)' : 'rgba(140,175,230,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (var a = 0; a < n; a++) {
        var angle = -Math.PI / 2 + a * 2 * Math.PI / n;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * R, cy + Math.sin(angle) * R);
        ctx.strokeStyle = 'rgba(140,175,230,0.14)';
        ctx.stroke();

        // 轴标签
        var lx = cx + Math.cos(angle) * (R + 26);
        var ly = cy + Math.sin(angle) * (R + 26);
        ctx.fillStyle = 'rgba(147,163,196,0.95)';
        ctx.font = '11.5px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = Math.abs(Math.cos(angle)) < 0.25 ? 'center' : (Math.cos(angle) > 0 ? 'left' : 'right');
        ctx.textBaseline = 'middle';
        ctx.fillText(AXES[a], lx, ly);
      }

      // ---- 当前工具的得分多边形 ----
      var pts = tool.scores.map(function (s, i) {
        var ang = -Math.PI / 2 + i * 2 * Math.PI / n;
        var r = R * (s / 5);
        return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
      });

      // 填充
      var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      grad.addColorStop(0, hexA(tool.color, 0.34));
      grad.addColorStop(1, hexA(tool.color, 0.06));
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = tool.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 顶点小圆点
      pts.forEach(function (p) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 3.4, 0, Math.PI * 2);
        ctx.fillStyle = tool.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p[0], p[1], 6.5, 0, Math.PI * 2);
        ctx.strokeStyle = hexA(tool.color, 0.35);
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 中心说明
      ctx.fillStyle = 'rgba(147,163,196,0.6)';
      ctx.font = '10px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SCORE / 5', cx, cy + R + 40);
    }

    // #rrggbb → rgba(...)，用于透明渐变
    function hexA(hex, alpha) {
      var r = parseInt(hex.slice(1, 3), 16);
      var g = parseInt(hex.slice(3, 5), 16);
      var b = parseInt(hex.slice(5, 7), 16);
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }

    // ---- 图例：点击切换工具 ----
    var legend = document.getElementById('radarLegend');
    var bars = document.getElementById('scoreBars');
    var note = document.getElementById('radarNote');

    function syncPanel() {
      var tool = TOOLS[active];
      if (legend) {
        Array.prototype.forEach.call(legend.querySelectorAll('.legend-item'), function (btn, i) {
          btn.classList.toggle('on', i === active);
        });
      }
      if (bars) {
        bars.innerHTML = '';
        tool.scores.forEach(function (s, i) {
          var row = document.createElement('div');
          row.className = 'score-row';
          row.innerHTML =
            '<span>' + AXES[i] + '</span>' +
            '<span class="bar"><i style="width:' + (s / 5 * 100) + '%;background:' + tool.color + '"></i></span>' +
            '<b>' + s.toFixed(1) + '</b>';
          bars.appendChild(row);
        });
      }
      if (note) note.textContent = tool.note;
      draw();
    }

    if (legend) {
      Array.prototype.forEach.call(legend.querySelectorAll('.legend-item'), function (btn, i) {
        btn.addEventListener('click', function () {
          active = i;
          syncPanel();
        });
      });
    }

    window.addEventListener('resize', draw);
    syncPanel();
  }

  /* ==========================================================================
     启动
     ========================================================================== */
  document.addEventListener('DOMContentLoaded', function () {
    initParticles();
    initReveal();
    initNav();
    initRadar();

    // 页脚年份
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });
})();
