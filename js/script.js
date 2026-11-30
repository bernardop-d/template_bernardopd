/* ============================================================
   PORTFÓLIO BERNARDO DUTRA — script.js
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1. MENU MOBILE ------------------------------------------------- */
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');

  function setMenu(open) {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Fechar' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  toggle.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* 2. REVEAL AO ROLAR -------------------------------------------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(function (el) {
    // linhas da mesma lista entram em cascata
    var list = el.parentElement;
    if (list && list.classList.contains('rows')) {
      el.style.transitionDelay = (Array.prototype.indexOf.call(list.children, el) * 70) + 'ms';
    }
    io.observe(el);
  });

  /* 3. PARALLAX DA FOTO DO HERO ----------------------------------- */
  var heroImg = document.querySelector('.hero-photo img');
  if (heroImg && !reduceMotion) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, window.innerHeight);
        heroImg.style.transform = 'translateY(' + (y * 0.12) + 'px) scale(' + (1 + y * 0.0002) + ')';
        ticking = false;
      });
    }, { passive: true });
  }

  /* 4. PRÉVIA DO PROJETO SEGUINDO O CURSOR ------------------------ */
  var preview = document.getElementById('preview');
  if (preview && canHover) {
    var text = preview.querySelector('p');
    var x = 0, y = 0, px = 0, py = 0, running = false;

    function loop() {
      px += (x - px) * 0.18;
      py += (y - py) * 0.18;
      preview.style.left = px + 'px';
      preview.style.top = py + 'px';
      if (running) requestAnimationFrame(loop);
    }

    document.querySelectorAll('#projectRows .row').forEach(function (row) {
      row.addEventListener('mouseenter', function (e) {
        text.textContent = row.getAttribute('data-desc');
        if (!running) { px = e.clientX; py = e.clientY; running = true; requestAnimationFrame(loop); }
        preview.classList.add('on');
      });
      row.addEventListener('mousemove', function (e) { x = e.clientX + 170; y = e.clientY; });
      row.addEventListener('mouseleave', function () { preview.classList.remove('on'); });
    });
    document.getElementById('projectRows').addEventListener('mouseleave', function () {
      setTimeout(function () { if (!preview.classList.contains('on')) running = false; }, 400);
    });
  }

  /* 5. FAIXA DE TEXTO: duplica para o loop ------------------------ */
  if (!reduceMotion) {
    document.querySelectorAll('.band-row').forEach(function (row) {
      var track = row.querySelector('.band-track');
      row.appendChild(track.cloneNode(true));
    });
  }

  /* 6. NOME DO RODAPÉ OCUPA A LARGURA TODA ------------------------ */
  var word = document.querySelector('.footer-word');
  function fitWord() {
    if (!word) return;
    var cs = getComputedStyle(word.parentElement);
    var avail = word.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    word.style.fontSize = '100px';
    var w = word.getBoundingClientRect().width;
    if (w) word.style.fontSize = (100 * avail / w * 0.995) + 'px';
  }
  fitWord();
  window.addEventListener('resize', fitWord);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWord);

  /* 7. ANO -------------------------------------------------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();

/* ================================================================
   RETRATO PONTILHADO — a foto vira 1-bit (dithering Atkinson) sobre
   preto, e o topo da cabeça se desfaz em caracteres que flutuam.
   ================================================================ */
(function () {
  var fig = document.getElementById('portrait');
  if (!fig) return;
  var img = fig.querySelector('img');
  var cvD = fig.querySelector('.dither');
  var cvG = fig.querySelector('.glyphs');
  if (!img || !cvD || !cvG) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 300, H = Math.round(W * 940 / 800);
  var INK = [232, 230, 225];
  var CHARS = 'abcdefghijklmnopqrstuvwxyz{}[]<>;:=/01$#@&*';
  var spawn = [];          // pontos (normalizados) de onde nascem as letras
  var particles = [];

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function build() {
    var off = document.createElement('canvas');
    off.width = W; off.height = H;
    var cx = off.getContext('2d');
    cx.drawImage(img, 0, 0, W, H);
    var px;
    try { px = cx.getImageData(0, 0, W, H).data; }
    catch (e) { return false; }   // file:// ou cross-origin: fica a foto normal

    var N = W * H, lum = new Float32Array(N), bg = new Uint8Array(N);
    for (var k = 0; k < N; k++) lum[k] = (0.299 * px[k * 4] + 0.587 * px[k * 4 + 1] + 0.114 * px[k * 4 + 2]) / 255;

    // fundo cinza claro: flood fill a partir das bordas
    var stack = [], T = 0.7;
    function push(i) { if (!bg[i] && lum[i] > T) { bg[i] = 1; stack.push(i); } }
    for (var x = 0; x < W; x++) { push(x); }
    for (var y = 0; y < H * 0.7; y++) { push(y * W); push(y * W + W - 1); }
    while (stack.length) {
      var i = stack.pop(), ix = i % W;
      if (ix > 0) push(i - 1);
      if (ix < W - 1) push(i + 1);
      if (i >= W) push(i - W);
      if (i < N - W) push(i + W);
    }

    // tons: contraste forte + contorno claro na silhueta (luz de recorte)
    var v = new Float32Array(N);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x;
      if (bg[i]) { v[i] = 0; continue; }
      var t = clamp((lum[i] - 0.12) / 0.7);
      t = Math.pow(t, 1.15);
      var edge = 0;
      for (var d = 1; d <= 3 && !edge; d++) {
        if ((x - d >= 0 && bg[i - d]) || (x + d < W && bg[i + d]) || (y - d >= 0 && bg[i - d * W])) edge = d;
      }
      if (edge) t = Math.max(t, 0.75 - edge * 0.15);
      // desfaz o canto superior direito da cabeça
      var nx = x / W, ny = y / H;
      var diss = clamp((nx - 0.42) / 0.3) * clamp((0.42 - ny) / 0.28);
      if (diss > 0 && Math.random() < diss * 1.15) {
        v[i] = 0;
        if (Math.random() < 0.08) spawn.push([nx, ny, diss]);
        continue;
      }
      v[i] = t;
    }
    // esmaece a base (camisa) para o preto
    for (y = Math.floor(H * 0.8); y < H; y++) for (x = 0; x < W; x++) v[y * W + x] *= 1 - (y / H - 0.8) / 0.2;

    // dithering Atkinson
    var out = cx.createImageData(W, H), o = out.data;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x;
      var on = v[i] > 0.5 ? 1 : 0, err = (v[i] - on) / 8;
      if (x + 1 < W) v[i + 1] += err;
      if (x + 2 < W) v[i + 2] += err;
      if (y + 1 < H) {
        if (x > 0) v[i + W - 1] += err;
        v[i + W] += err;
        if (x + 1 < W) v[i + W + 1] += err;
      }
      if (y + 2 < H) v[i + 2 * W] += err;
      var j = i * 4;
      o[j] = INK[0]; o[j + 1] = INK[1]; o[j + 2] = INK[2]; o[j + 3] = on ? 255 : 0;
    }
    cvD.width = W; cvD.height = H;
    cvD.getContext('2d').putImageData(out, 0, 0);
    return true;
  }

  /* ---- letras flutuando -------------------------------------------- */
  var g = cvG.getContext('2d'), gw = 0, gh = 0, dpr = 1, running = false, visible = true;

  function sizeGlyphs() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    gw = cvG.clientWidth; gh = cvG.clientHeight;
    cvG.width = gw * dpr; cvG.height = gh * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // a camada de letras é maior que a foto (120% x 125%), converte coordenadas
  function toLayer(nx, ny) { return [(nx * 1 + 0.1) / 1.2 * gw, (ny * 1 + 0.25) / 1.25 * gh]; }

  function newParticle(settled) {
    var s = spawn[(Math.random() * spawn.length) | 0];
    var p = toLayer(s[0], s[1]), scale = fig.clientWidth / 640;
    return {
      x: p[0], y: p[1],
      vx: (0.15 + Math.random() * 0.55) * scale, vy: -(0.2 + Math.random() * 0.6) * scale,
      life: 0, max: 220 + Math.random() * 320,
      size: (9 + Math.random() * 10 * (1 + s[2])) * Math.max(scale, 0.6),
      ch: CHARS[(Math.random() * CHARS.length) | 0],
      rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 0.01,
      age0: settled ? Math.random() : 0
    };
  }

  function drawFrame() {
    g.clearRect(0, 0, gw, gh);
    g.fillStyle = 'rgb(' + INK.join(',') + ')';
    g.textBaseline = 'middle'; g.textAlign = 'center';
    for (var n = 0; n < particles.length; n++) {
      var q = particles[n], k = q.life / q.max;
      var a = k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9;
      g.globalAlpha = Math.max(0, a) * 0.95;
      g.font = q.size + "px 'Courier Prime', 'Courier New', monospace";
      g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.fillText(q.ch, 0, 0); g.restore();
    }
    g.globalAlpha = 1;
  }

  function tick() {
    if (!visible) { running = false; return; }
    while (particles.length < 110) particles.push(newParticle(false));
    for (var n = particles.length - 1; n >= 0; n--) {
      var q = particles[n];
      q.x += q.vx; q.y += q.vy; q.vy *= 0.997; q.vx *= 1.002; q.rot += q.vr; q.life++;
      if (q.life > q.max) particles.splice(n, 1);
    }
    drawFrame();
    requestAnimationFrame(tick);
  }

  function start() {
    if (!build() || !spawn.length) return;
    fig.classList.add('ready');
    sizeGlyphs();
    // estado inicial já "espalhado", para não começar vazio
    for (var n = 0; n < 110; n++) {
      var q = newParticle(true), steps = (Math.random() * q.max * 0.8) | 0;
      q.x += q.vx * steps; q.y += q.vy * steps; q.life = steps;
      particles.push(q);
    }
    if (reduce) { drawFrame(); return; }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !running) { running = true; requestAnimationFrame(tick); }
    }).observe(fig);
  }

  function go() {
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(start);
  }
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go);

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { if (fig.classList.contains('ready')) { sizeGlyphs(); if (reduce) drawFrame(); } }, 150);
  });
})();

/* ================================================================
   LIVRO DE PROJETOS — abre a capa e vira as folhas.
   Clique na página da direita (ou → / arraste) avança; na da
   esquerda (ou ← / arraste) volta. Sem abas, só passar a página.
   ================================================================ */
(function () {
  var book = document.getElementById('book');
  if (!book) return;
  var stage = document.getElementById('bookStage');
  var base = book.querySelector('.book-base');
  var leaves = Array.prototype.slice.call(book.querySelectorAll('.leaf'));
  var count = document.getElementById('bookCount');
  var prevB = document.querySelector('[data-book="prev"]');
  var nextB = document.querySelector('[data-book="next"]');
  var mobile = window.matchMedia('(max-width: 760px)');
  var N = leaves.length, PROJ = N - 3, cur = 0, bump = 0;   // capa, ex libris e destaque não contam

  function restZ(i) { return i < cur ? i + 1 : 2 * N - i; }

  function render(moving) {
    leaves.forEach(function (leaf, i) {
      leaf.classList.toggle('flipped', i < cur);
      leaf.style.zIndex = i === moving ? 3 * N + (++bump) : (leaf.dataset.moving ? leaf.style.zIndex : restZ(i));
      if (i === moving) leaf.dataset.moving = '1';
      // só a frente/verso visível recebe foco de teclado (links dentro das páginas)
      var visibleFront = i === cur, visibleBack = i === cur - 1;
      leaf.querySelectorAll('.front a, .front button').forEach(function (el) { el.tabIndex = visibleFront && cur > 0 ? 0 : -1; });
      leaf.querySelectorAll('.back a, .back button').forEach(function (el) { el.tabIndex = visibleBack ? 0 : -1; });
    });
    base.querySelectorAll('a, button').forEach(function (el) { el.tabIndex = cur === N ? 0 : -1; });
    book.style.setProperty('--l', cur);
    book.style.setProperty('--r', N - cur);
    book.classList.toggle('open', cur > 0);
    book.classList.toggle('at-end', cur === N);
    stage.classList.toggle('is-open', cur > 0);
    prevB.disabled = cur === 0;
    nextB.disabled = cur === N;
    count.textContent =
      cur === 0 ? '[ clique para abrir ]' :
      cur === 1 ? 'Índice' :
      cur === 2 ? 'Entrada I · em destaque' :
      cur === N ? 'Ainda em alto-mar' :
      'Entrada ' + ('0' + (cur - 2)).slice(-2) + ' / ' + ('0' + PROJ).slice(-2);
  }

  leaves.forEach(function (leaf, i) {
    leaf.addEventListener('transitionend', function (e) {
      if (e.target !== leaf || e.propertyName !== 'transform') return;
      delete leaf.dataset.moving;
      leaf.style.zIndex = restZ(i);
    });
  });

  function next() { if (cur < N) { cur++; render(cur - 1); } }
  function prev() { if (cur > 0) { cur--; render(cur); } }
  function close() { goTo(0); }
  // folheia rápido até a página pedida (usado pelos portos da carta)
  function goTo(target) {
    (function step() {
      if (cur === target) return;
      if (cur > target) prev(); else next();
      setTimeout(step, 110);
    })();
  }

  book.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    if (e.target.closest('[data-book="close"]')) { close(); return; }
    var port = e.target.closest('[data-goto]');
    if (port) {
      var dest = port.getAttribute('data-goto');
      if (dest.charAt(0) === '#') {
        var el = document.querySelector(dest);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else goTo(parseInt(dest, 10));
      return;
    }
    if (cur === 0) { next(); return; }
    var r = base.getBoundingClientRect();
    var edge = r.left + (mobile.matches ? r.width * 0.3 : 0);
    if (e.clientX < edge) prev(); else next();
  });
  prevB.addEventListener('click', prev);
  nextB.addEventListener('click', next);

  book.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if ((e.key === 'Enter' || e.key === ' ') && e.target === book) { e.preventDefault(); next(); }
  });

  // arrastar no celular
  var sx = null, sy = null;
  book.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  book.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) next(); else prev();
  });

  // o diário abre sozinho quando entra na tela (uma vez), mostrando o índice
  var touched = false;
  ['click', 'keydown', 'touchstart'].forEach(function (ev) { book.addEventListener(ev, function () { touched = true; }); });
  prevB.addEventListener('click', function () { touched = true; });
  nextB.addEventListener('click', function () { touched = true; });
  var autoIO = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    autoIO.disconnect();
    setTimeout(function () { if (!touched && cur === 0) next(); }, 700);
  }, { threshold: 0.6 });
  autoIO.observe(book);

  render(-1);
})();
