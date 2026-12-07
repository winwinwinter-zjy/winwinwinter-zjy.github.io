/* ============================================================================
   公共交互脚本
   1) 滚动渐入 + 导航状态
   2) 像素小人背景装饰（随机均匀分布 + 漂浮动画）
   3) 横评页的六维雷达图
   ========================================================================== */
(function () {
  'use strict';

  /* ==========================================================================
     1. 滚动渐入 & 导航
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
     2. 像素小人背景装饰
     网格分区 + 格内随机偏移：保证整体均匀、局部随机；大小/旋转/动画相位均随机
     ========================================================================== */
  function initDeco() {
    var host = document.getElementById('deco');
    if (!host) return;

    var mobile = window.innerWidth < 640;
    var cols = mobile ? 2 : 4;
    var rows = 2;
    var count = cols * rows; // 桌面 8 个（每个角色 2 次），移动端 4 个
    var sources = ['assets/deco/winter-1.png', 'assets/deco/winter-2.png', 'assets/deco/winter-3.png', 'assets/deco/winter-4.png'];
    var rand = function (min, max) { return min + Math.random() * (max - min); };

    // 角色顺序打乱后循环取用，保证四个角色都出现且分布不扎堆
    var pool = [];
    for (var i = 0; i < count; i++) pool.push(sources[i % 4]);
    pool.sort(function () { return Math.random() - 0.5; });

    for (var k = 0; k < count; k++) {
      var col = k % cols, row = Math.floor(k / cols);
      var img = document.createElement('img');
      img.src = pool[k];
      img.alt = '';
      img.loading = 'lazy';
      // 格内随机落点（留出边距，避免出界或贴边）
      img.style.left = (col * 100 / cols + rand(3, 100 / cols - 16)) + '%';
      img.style.top = (row * 100 / rows + rand(6, 100 / rows - 32)) + '%';
      img.style.width = Math.round(mobile ? rand(40, 72) : rand(56, 120)) + 'px';
      img.style.setProperty('--rot', rand(-10, 10).toFixed(1) + 'deg');
      img.style.animationDuration = rand(7, 12).toFixed(1) + 's';
      img.style.animationDelay = (-rand(0, 12)).toFixed(1) + 's';
      host.appendChild(img);
    }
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
        key: 'rae', name: 'Trae CN', color: '#0e9a88',
        scores: [5.0, 3.5, 3.0, 4.0, 4.0, 4.5],
        note: '把「写代码 + 自动化 + 本机操作」串起来的一把好手'
      },
      {
        key: 'qwen', name: '千问', color: '#6353c9',
        scores: [3.5, 4.5, 3.5, 4.5, 3.5, 4.5],
        note: '长文档与规划类任务稳，简历、生涯规划都能直接交付'
      },
      {
        key: 'doubao', name: '豆包', color: '#b9791b',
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
        ctx.strokeStyle = ring === 4 ? 'rgba(20,24,32,0.22)' : 'rgba(20,24,32,0.10)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (var a = 0; a < n; a++) {
        var angle = -Math.PI / 2 + a * 2 * Math.PI / n;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * R, cy + Math.sin(angle) * R);
        ctx.strokeStyle = 'rgba(20,24,32,0.12)';
        ctx.stroke();

        // 轴标签
        var lx = cx + Math.cos(angle) * (R + 26);
        var ly = cy + Math.sin(angle) * (R + 26);
        ctx.fillStyle = 'rgba(70,78,90,0.95)';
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
      ctx.fillStyle = 'rgba(70,78,90,0.6)';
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
    initReveal();
    initNav();
    initDeco();
    initRadar();

    // 页脚年份
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });
})();
