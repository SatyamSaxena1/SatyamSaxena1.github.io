/* Night-sky background for the grand hotel theme.
   Dark theme: a seeded star field (the same sky on every page) that twinkles and drifts a little with scroll,
   a moon with a soft halo, a warm city glow low on the horizon and the odd shooting star.
   Light theme: cream paper with a faint Art Deco sunburst, drawn once.
   Plain 2D canvas, no libraries. Holds still for reduced-motion users and pauses when the tab is hidden. */
(function () {
  var canvas = document.getElementById('bg');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1, stars = [], base = null, raf = 0, last = 0, shoot = null, nextShoot = 0;

  function isDark() { return root.getAttribute('data-theme') !== 'light'; }

  // small seeded PRNG so every page shows the same constellation
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function makeStars() {
    var r = rng(1931), n = Math.min(460, Math.round(W * H / 5200));
    stars = [];
    for (var i = 0; i < n; i++) {
      var size = .35 + Math.pow(r(), 3) * 1.35, hue = r();
      stars.push({
        x: r(), y: r(), s: size, a: .3 + r() * .65, sp: .4 + r() * 1.8, ph: r() * 6.283, d: .02 + size * .03,
        c: hue < .12 ? '255,222,170' : hue < .22 ? '205,222,255' : '255,250,238'
      });
    }
  }

  function moonPos() {
    var small = W < 760;
    return { x: W * (small ? .80 : .84), y: H * (small ? .12 : .16), r: Math.max(20, Math.min(46, Math.min(W, H) * (small ? .055 : .045))) };
  }

  // everything that does not move is painted once into an offscreen canvas
  function paintBase() {
    base = document.createElement('canvas');
    base.width = canvas.width; base.height = canvas.height;
    var b = base.getContext('2d');
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (isDark()) {
      var g = b.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#04060e'); g.addColorStop(.45, '#0a1024'); g.addColorStop(1, '#19203f');
      b.fillStyle = g; b.fillRect(0, 0, W, H);
      // warm city glow along the bottom edge, cool haze across the middle
      var h1 = b.createRadialGradient(W * .5, H * 1.18, 0, W * .5, H * 1.18, Math.max(W, H) * .75);
      h1.addColorStop(0, 'rgba(255,150,90,.13)'); h1.addColorStop(.5, 'rgba(255,120,110,.04)'); h1.addColorStop(1, 'rgba(255,120,110,0)');
      b.fillStyle = h1; b.fillRect(0, 0, W, H);
      var h2 = b.createRadialGradient(W * .15, H * .55, 0, W * .15, H * .55, W * .6);
      h2.addColorStop(0, 'rgba(90,110,190,.10)'); h2.addColorStop(1, 'rgba(90,110,190,0)');
      b.fillStyle = h2; b.fillRect(0, 0, W, H);
      // moon
      var m = moonPos();
      var halo = b.createRadialGradient(m.x, m.y, m.r * .8, m.x, m.y, m.r * 6);
      halo.addColorStop(0, 'rgba(255,244,214,.22)'); halo.addColorStop(.35, 'rgba(255,244,214,.06)'); halo.addColorStop(1, 'rgba(255,244,214,0)');
      b.fillStyle = halo; b.fillRect(m.x - m.r * 6, m.y - m.r * 6, m.r * 12, m.r * 12);
      var disc = b.createRadialGradient(m.x - m.r * .3, m.y - m.r * .3, m.r * .1, m.x, m.y, m.r);
      disc.addColorStop(0, '#fffbea'); disc.addColorStop(.7, '#efe6c8'); disc.addColorStop(1, '#d9cfae');
      b.beginPath(); b.arc(m.x, m.y, m.r, 0, 6.283); b.fillStyle = disc; b.fill();
      var cr = [[-.28, -.12, .22], [.22, .18, .16], [.05, -.38, .1], [-.1, .32, .12], [.36, -.22, .08]];
      b.save(); b.beginPath(); b.arc(m.x, m.y, m.r, 0, 6.283); b.clip();
      cr.forEach(function (c) { b.beginPath(); b.arc(m.x + c[0] * m.r, m.y + c[1] * m.r, c[2] * m.r, 0, 6.283); b.fillStyle = 'rgba(176,164,132,.28)'; b.fill(); });
      b.restore();
    } else {
      var p = b.createLinearGradient(0, 0, 0, H);
      p.addColorStop(0, '#f8f2e4'); p.addColorStop(1, '#f0e4cc');
      b.fillStyle = p; b.fillRect(0, 0, W, H);
      // Art Deco sunburst fanning out of the top-right corner
      var cx = W * .86, cy = -H * .05, R = Math.hypot(W, H) * 1.1, rays = 36;
      for (var i = 0; i < rays; i++) {
        var a0 = Math.PI * .5 + (i / rays) * Math.PI * .75, a1 = a0 + (Math.PI * .75 / rays) * .5;
        b.beginPath(); b.moveTo(cx, cy); b.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); b.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); b.closePath();
        b.fillStyle = 'rgba(185,138,60,.045)'; b.fill();
      }
      var sun = b.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * .5);
      sun.addColorStop(0, 'rgba(240,195,106,.22)'); sun.addColorStop(1, 'rgba(240,195,106,0)');
      b.fillStyle = sun; b.fillRect(0, 0, W, H);
    }
  }

  function drawStars(t) {
    var sy = window.scrollY || 0;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = reduce ? 1 : .55 + .45 * Math.sin(t * .001 * s.sp + s.ph);
      var y = ((s.y * H - sy * s.d) % H + H) % H, x = s.x * W;
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = 'rgb(' + s.c + ')';
      if (s.s < .9) ctx.fillRect(x, y, s.s * 1.4, s.s * 1.4);
      else {
        ctx.beginPath(); ctx.arc(x, y, s.s, 0, 6.283); ctx.fill();
        if (s.s > 1.35) { ctx.globalAlpha *= .35; ctx.fillRect(x - s.s * 3, y - .4, s.s * 6, .8); ctx.fillRect(x - .4, y - s.s * 3, .8, s.s * 6); }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawShoot(t) {
    if (!shoot) {
      if (t < nextShoot) return;
      shoot = { t0: t, x: W * (.25 + Math.random() * .6), y: H * (.05 + Math.random() * .3), len: 140 + Math.random() * 120, ang: Math.PI * (.78 + Math.random() * .1) };
    }
    var p = (t - shoot.t0) / 900;
    if (p > 1) { shoot = null; nextShoot = t + 9000 + Math.random() * 11000; return; }
    var dist = p * shoot.len * 2.2, hx = shoot.x + Math.cos(shoot.ang) * dist, hy = shoot.y + Math.sin(shoot.ang) * dist;
    var tx = hx - Math.cos(shoot.ang) * shoot.len, ty = hy - Math.sin(shoot.ang) * shoot.len;
    var g = ctx.createLinearGradient(hx, hy, tx, ty), fade = Math.sin(p * Math.PI);
    g.addColorStop(0, 'rgba(255,250,235,' + (.9 * fade) + ')'); g.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
  }

  function frame(t) {
    raf = 0;
    if (t - last >= 33 || !last) {   // about 30 fps is plenty for a twinkle
      last = t;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStars(t);
      drawShoot(t);
    }
    if (!document.hidden) raf = requestAnimationFrame(frame);
  }

  function render() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    paintBase();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    if (!isDark()) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStars(performance.now());
    if (!reduce) { last = 0; nextShoot = performance.now() + 4000; raf = requestAnimationFrame(frame); }
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, Math.min(W, H) < 700 ? 1.5 : 1.25);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    makeStars(); render();
  }

  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (window.innerWidth !== W || Math.abs(window.innerHeight - H) > 120) resize(); }, 150); });
  window.addEventListener('themechange', render);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && isDark() && !reduce && !raf) raf = requestAnimationFrame(frame); });
  // with motion reduced the sky is still, but the stars still shift with scroll
  if (reduce) window.addEventListener('scroll', function () { if (!isDark()) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawStars(0); }, { passive: true });
  resize();
})();
