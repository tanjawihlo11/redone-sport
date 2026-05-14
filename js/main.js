/* ── REDONE — Main JS ───────────────────────────────────────────────────── */

// ── Loader ───────────────────────────────────────────────────────────────────
(function () {
  const bar = document.querySelector('.ld-bar');
  const pct = document.querySelector('.ld-pct');
  const loader = document.getElementById('loader');
  let p = 0;
  const iv = setInterval(() => {
    p += Math.random() * 14;
    if (p >= 100) { p = 100; clearInterval(iv); }
    bar.style.width = p + '%';
    pct.textContent = Math.floor(p) + '%';
    if (p === 100) setTimeout(() => loader.classList.add('out'), 500);
  }, 70);
})();

// ── Cursor ───────────────────────────────────────────────────────────────────
(function () {
  const dot = document.querySelector('.cursor');
  const ring = document.querySelector('.cursor-ring');
  if (!dot || !ring) return;
  let mx = -100, my = -100, rx = -100, ry = -100;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
  document.querySelectorAll('a,button,.work-card,.b-cube-wrap,.btile,.venture-card,.player-card').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('big'));
    el.addEventListener('mouseleave', () => ring.classList.remove('big'));
  });
  (function loop() {
    dot.style.transform = `translate(${mx - 4}px,${my - 4}px)`;
    rx += (mx - rx) * 0.1; ry += (my - ry) * 0.1;
    ring.style.transform = `translate(${rx - 17}px,${ry - 17}px)`;
    requestAnimationFrame(loop);
  })();
})();

// ── Concert Canvas ────────────────────────────────────────────────────────────
(function () {
  const canvas = document.getElementById('concert-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H;

  function resize() { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight; }
  resize();
  window.addEventListener('resize', resize);

  // Spotlight beams from top corners + centre top
  const spots = [
    { ox: 0.05, oy: 0, tx: 0.42, ty: 0.88, spread: 0.10, phase: 0 },
    { ox: 0.95, oy: 0, tx: 0.58, ty: 0.88, spread: 0.10, phase: 1.2 },
    { ox: 0.28, oy: 0, tx: 0.46, ty: 0.92, spread: 0.07, phase: 2.4 },
    { ox: 0.72, oy: 0, tx: 0.54, ty: 0.92, spread: 0.07, phase: 0.8 },
    { ox: 0.5,  oy: 0, tx: 0.50, ty: 0.80, spread: 0.12, phase: 1.6 },
  ];

  // Equaliser bars at bottom
  const EQ_COUNT = 48;
  const eqBars = Array.from({ length: EQ_COUNT }, (_, i) => ({
    h: Math.random(),
    target: Math.random(),
    speed: 0.04 + Math.random() * 0.06,
    phase: (i / EQ_COUNT) * Math.PI * 2,
  }));

  // Floating particles
  const particles = Array.from({ length: 180 }, () => ({
    x: Math.random(), y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0002,
    vy: -Math.random() * 0.0003 - 0.0001,
    size: Math.random() * 2 + 0.5,
    alpha: Math.random() * 0.5 + 0.1,
    pulse: Math.random() * Math.PI * 2,
  }));

  let t = 0;
  let mouseX = 0.5, mouseY = 0.5;
  document.addEventListener('mousemove', e => {
    mouseX = e.clientX / window.innerWidth;
    mouseY = e.clientY / window.innerHeight;
  });

  function drawBG() {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.5, H);
    g.addColorStop(0, '#181818');
    g.addColorStop(0.6, '#0c0c0c');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function drawSpots() {
    spots.forEach(s => {
      const swing = Math.sin(t * 0.4 + s.phase) * 0.04;
      const ox = s.ox * W, oy = s.oy * H;
      const tx = (s.tx + swing) * W, ty = s.ty * H;
      const angle = Math.atan2(ty - oy, tx - ox);
      const len = Math.hypot(tx - ox, ty - oy);
      const pulse = 0.25 + 0.15 * Math.sin(t * 0.7 + s.phase);

      const g = ctx.createLinearGradient(ox, oy, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${pulse})`);
      g.addColorStop(0.5, `rgba(255,255,255,${pulse * 0.12})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      const hw = Math.tan(s.spread) * len;
      ctx.lineTo(tx + Math.cos(angle + Math.PI / 2) * hw, ty + Math.sin(angle + Math.PI / 2) * hw);
      ctx.lineTo(tx + Math.cos(angle - Math.PI / 2) * hw, ty + Math.sin(angle - Math.PI / 2) * hw);
      ctx.closePath();
      ctx.fillStyle = g; ctx.fill();

      // Lens flare
      const fg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 20);
      fg.addColorStop(0, `rgba(255,255,255,${pulse * 0.8})`);
      fg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.beginPath(); ctx.arc(ox, oy, 20, 0, Math.PI * 2);
      ctx.fillStyle = fg; ctx.fill();
      ctx.restore();
    });
  }

  function drawEQ() {
    const barW = W / EQ_COUNT;
    const maxH = H * 0.22;
    const baseY = H * 0.96;
    eqBars.forEach((b, i) => {
      b.target = 0.15 + 0.85 * Math.abs(Math.sin(t * (1.5 + i * 0.05) + b.phase));
      b.h += (b.target - b.h) * b.speed;
      const bh = b.h * maxH;
      const x = i * barW;
      const alpha = 0.06 + b.h * 0.14;
      const g = ctx.createLinearGradient(x, baseY - bh, x, baseY);
      g.addColorStop(0, `rgba(255,255,255,${alpha * 1.5})`);
      g.addColorStop(1, `rgba(255,255,255,${alpha * 0.2})`);
      ctx.fillStyle = g;
      ctx.fillRect(x + 1, baseY - bh, barW - 2, bh);
    });
  }

  function drawParticles() {
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.pulse += 0.02;
      if (p.y < -0.01) { p.y = 1.01; p.x = Math.random(); }
      const alpha = p.alpha * (0.4 + 0.6 * Math.abs(Math.sin(p.pulse)));
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fill();
    });
  }

  function drawStage() {
    // Stage floor glow
    const sg = ctx.createRadialGradient(W * 0.5, H * 0.95, 0, W * 0.5, H * 0.95, W * 0.5);
    sg.addColorStop(0, 'rgba(255,255,255,0.07)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, H * 0.7, W, H * 0.3);

    // Stage edge line
    ctx.beginPath(); ctx.moveTo(W * 0.1, H * 0.88); ctx.lineTo(W * 0.9, H * 0.88);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.stroke();
  }

  function drawScanlines() {
    ctx.fillStyle = 'rgba(0,0,0,0.025)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
  }

  (function animate() {
    requestAnimationFrame(animate);
    drawBG(); drawSpots(); drawStage(); drawParticles(); drawEQ(); drawScanlines();
    t += 0.016;
  })();
})();

// ── Brand canvas (Three-like particle field) ──────────────────────────────────
(function () {
  const canvas = document.getElementById('brand-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H;
  function resize() { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight; }
  resize(); window.addEventListener('resize', resize);

  const pts = Array.from({ length: 120 }, () => ({
    x: Math.random() * 2 - 0.5, y: Math.random() * 2 - 0.5,
    vx: (Math.random() - 0.5) * 0.0003, vy: (Math.random() - 0.5) * 0.0003,
  }));

  let t = 0;
  (function loop() {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, W, H);
    pts.forEach(p => { p.x += p.vx; p.y += p.vy; if (p.x < -0.1) p.x = 1.1; if (p.x > 1.1) p.x = -0.1; if (p.y < -0.1) p.y = 1.1; if (p.y > 1.1) p.y = -0.1; });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = (pts[i].x - pts[j].x) * W, dy = (pts[i].y - pts[j].y) * H;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 140) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x * W, pts[i].y * H);
          ctx.lineTo(pts[j].x * W, pts[j].y * H);
          ctx.strokeStyle = `rgba(255,255,255,${0.04 * (1 - dist / 140)})`;
          ctx.lineWidth = 0.5; ctx.stroke();
        }
      }
      ctx.beginPath(); ctx.arc(pts[i].x * W, pts[i].y * H, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
    }
    t += 0.01;
  })();
})();

// ── 3D Tilt effect on btile cards ────────────────────────────────────────────
(function () {
  document.querySelectorAll('.btile').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(600px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(6px)`;
      const glow = card.querySelector('.btile-glow');
      if (glow) { glow.style.left = (e.clientX - r.left - 100) + 'px'; glow.style.top = (e.clientY - r.top - 100) + 'px'; }
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
})();

// ── Navbar ────────────────────────────────────────────────────────────────────
(function () {
  const nav = document.querySelector('nav');
  const links = document.querySelectorAll('.nav-links a');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('sticky', window.scrollY > 60);
    // Active link highlight
    const sections = document.querySelectorAll('section[id]');
    let current = '';
    sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s.id; });
    links.forEach(a => { a.classList.toggle('active-link', a.getAttribute('href') === '#' + current); });
  });
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');
  if (hamburger) {
    hamburger.addEventListener('click', () => {
      const open = navLinks.style.display === 'flex';
      Object.assign(navLinks.style, { display: open ? 'none' : 'flex', flexDirection: 'column', position: 'absolute', top: '100%', left: '0', right: '0', background: 'rgba(0,0,0,0.97)', padding: '24px 30px', borderBottom: '1px solid #1a1a1a' });
      if (open) navLinks.style.display = 'none';
    });
  }
})();

// ── Reveal ────────────────────────────────────────────────────────────────────
(function () {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
})();

// ── Counters ──────────────────────────────────────────────────────────────────
(function () {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals) : 0;
      let cur = 0; const step = target / 70;
      const iv = setInterval(() => {
        cur = Math.min(cur + step, target);
        el.textContent = (decimals ? cur.toFixed(decimals) : Math.floor(cur)) + suffix;
        if (cur >= target) clearInterval(iv);
      }, 16);
      obs.unobserve(el);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach(n => obs.observe(n));
})();

// ── Contact form ──────────────────────────────────────────────────────────────
(function () {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('.btn-submit');
    const msg = document.getElementById('form-msg');
    btn.textContent = 'SENDING...';
    const payload = { name: form.querySelector('#name').value, email: form.querySelector('#email').value, message: form.querySelector('#inquiry').value + ' — ' + form.querySelector('#message').value };
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      msg.style.display = 'block'; msg.className = 'form-msg ' + (data.success ? 'ok' : 'err');
      msg.textContent = data.message || data.error;
      if (data.success) form.reset();
    } catch { msg.style.display = 'block'; msg.className = 'form-msg err'; msg.textContent = 'Server offline. Run: python3 server.py'; }
    btn.textContent = 'SEND →';
  });
})();

// ── Parallax hero ─────────────────────────────────────────────────────────────
(function () {
  const c = document.querySelector('.hero-content');
  window.addEventListener('scroll', () => { if (c && window.scrollY < window.innerHeight) c.style.transform = `translateY(${window.scrollY * 0.22}px)`; }, { passive: true });
})();

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
