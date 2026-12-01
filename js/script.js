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
  var N = leaves.length, PROJ = N - 4, cur = 0, bump = 0;   // capa, carta, índice e destaque não contam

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
    book.classList.toggle('at-chart', cur === 1);
    stage.classList.toggle('is-open', cur > 0);
    prevB.disabled = cur === 0;
    nextB.disabled = cur === N;
    count.textContent =
      cur === 0 ? '[ clique para abrir ]' :
      cur === 1 ? 'Carta de navegação' :
      cur === 2 ? 'Índice' :
      cur === 3 ? 'Entrada I · em destaque' :
      cur === N ? 'Ainda em alto-mar' :
      'Entrada ' + ('0' + (cur - 3)).slice(-2) + ' / ' + ('0' + PROJ).slice(-2);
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
  book.goTo = function (t) { goTo(t); };   // usado pelo terminal
  book.pages = N;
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

  // abertura sozinha, em três tempos: capa à mostra → capa "respira" → abre devagar folheando.
  // Se a pessoa mexer no livro antes, a sequência para.
  var touched = false;
  ['click', 'keydown', 'touchstart'].forEach(function (ev) { book.addEventListener(ev, function () { touched = true; }); });
  [prevB, nextB].forEach(function (bt) { bt.addEventListener('click', function () { touched = true; }); });
  var reduceBook = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var introIO = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    introIO.disconnect();
    if (reduceBook) return;
    setTimeout(function () { if (!touched && cur === 0) book.classList.add('peek'); }, 900);
    setTimeout(function () {
      if (touched || cur !== 0) return;
      book.classList.add('opening', 'riffle');
      next();
      setTimeout(function () { book.classList.remove('opening', 'riffle'); }, 2600);
    }, 900 + 1500 + 300);
  }, { threshold: 0.6 });
  introIO.observe(book);
  leaves[0].addEventListener('animationend', function (e) { if (e.animationName === 'peek') book.classList.remove('peek'); });

  render(-1);
})();

/* ================================================================
   ANTES / DEPOIS DO LEGADO — o range invisível controla o corte.
   Na primeira vez que aparece, o divisor "balança" pra mostrar
   que dá pra arrastar.
   ================================================================ */
(function () {
  var fig = document.getElementById('beforeAfter');
  if (!fig) return;
  var range = fig.querySelector('.ba-range');
  var touched = false;
  function set(v) { fig.style.setProperty('--x', v + '%'); }
  range.addEventListener('input', function () { touched = true; set(range.value); });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    var t0 = null, dur = 1800;
    function frame(t) {
      if (touched) return;
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / dur, 1);
      var v = 50 + Math.sin(k * Math.PI * 2) * 22 * (1 - k);   // 50 → 72 → 28 → 50
      set(v.toFixed(2)); range.value = v;
      if (k < 1) requestAnimationFrame(frame);
    }
    setTimeout(function () { requestAnimationFrame(frame); }, 500);
  }, { threshold: 0.6 });
  io.observe(fig);
})();

/* ================================================================
   CONTATO EM TELEGRAMA — mostra como a mensagem "chega" (caixa
   alta, STOP no lugar do ponto) e abre o e-mail com o texto pronto.
   ================================================================ */
(function () {
  var form = document.getElementById('telegram');
  if (!form) return;
  var from = document.getElementById('tgFrom');
  var text = document.getElementById('tgText');
  var preview = document.getElementById('tgPreview');
  var count = document.getElementById('tgCount');
  var EMAIL = 'contato.bernardopd@gmail.com';
  function isEN() { return document.documentElement.lang === 'en'; }

  function telegraph(str) {
    var t = str.trim().replace(/\s+/g, ' ').toUpperCase();
    if (!t) return '';
    t = t.replace(/\s*[.!?;]+\s*/g, ' STOP ').replace(/\s*,\s*/g, ' ').trim();
    if (!/STOP$/.test(t)) t += ' STOP';
    return t;
  }
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  function update() {
    var t = telegraph(text.value || (isEN() ? 'Hi Bernardo. I saw your logbook.' : 'Olá, Bernardo. Vi seu diário de bordo.'));
    preview.innerHTML = esc(t).replace(/STOP/g, '<b>STOP</b>');
    var words = text.value.trim() ? text.value.trim().split(/\s+/).length : 0;
    count.textContent = words + (isEN() ? (words === 1 ? ' word' : ' words') : (words === 1 ? ' palavra' : ' palavras'));
    form.classList.remove('sent');
  }
  text.addEventListener('input', function () { text.parentElement.classList.remove('is-error'); update(); });
  from.addEventListener('input', function () { from.parentElement.classList.remove('is-error'); form.classList.remove('sent'); });
  update();
  document.addEventListener('langchange', update);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    [from, text].forEach(function (f) {
      var bad = !f.value.trim();
      f.parentElement.classList.toggle('is-error', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) return;
    var body = telegraph(text.value) + '\n\n— ' + from.value.trim();
    var href = 'mailto:' + EMAIL +
      '?subject=' + encodeURIComponent((isEN() ? 'Telegram from ' : 'Telegrama de ') + from.value.trim()) +
      '&body=' + encodeURIComponent(body);
    form.classList.remove('sent'); void form.offsetWidth; form.classList.add('sent');
    setTimeout(function () { window.location.href = href; }, 450);
  });
})();

/* ================================================================
   ABERTURA DATILOGRAFADA — só na primeira visita; clique pula.
   ================================================================ */
(function () {
  var intro = document.getElementById('intro');
  if (!intro) return;
  var line = document.getElementById('introLine');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = !!localStorage.getItem('bpd-intro'); localStorage.setItem('bpd-intro', '1'); } catch (e) {}
  if (seen || reduce) { intro.classList.add('gone'); return; }

  var TEXT = 'Bernardo P. Dutra', i = 0, done = false, timer;
  document.documentElement.style.overflow = 'hidden';
  function finish() {
    if (done) return;
    done = true; clearTimeout(timer);
    line.textContent = TEXT;
    intro.classList.add('out');
    document.documentElement.style.overflow = '';
    setTimeout(function () { intro.classList.add('gone'); }, 1000);
  }
  function type() {
    if (done) return;
    line.textContent = TEXT.slice(0, ++i);
    if (i < TEXT.length) timer = setTimeout(type, 45 + Math.random() * 55);
    else timer = setTimeout(finish, 420);
  }
  intro.addEventListener('click', finish);
  window.addEventListener('keydown', finish, { once: true });
  timer = setTimeout(type, 250);
})();

/* ================================================================
   TERMINAL ESCONDIDO — aperte "/" em qualquer lugar do site.
   ================================================================ */
(function () {
  var term = document.getElementById('term');
  if (!term) return;
  var out = document.getElementById('termOut');
  var form = document.getElementById('termForm');
  var input = document.getElementById('termInput');
  var closeB = document.getElementById('termClose');
  var history = [], hi = 0, lastFocus = null;
  var CV = 'assets/Curriculo_Bernardopd.pdf';

  function go(sel) {
    var el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function openBook(page) {
    var book = document.getElementById('book');
    go('#projetos');
    if (book && book.goTo) setTimeout(function () { book.goTo(page); }, 600);
  }
  function link(href, label) { return '<a href="' + href + '" target="_blank" rel="noopener">' + label + '</a>'; }
  function T(pt, en) { return document.documentElement.lang === 'en' ? en : pt; }
  var EMAIL = 'contato.bernardopd@gmail.com';

  var CMDS = {
    help: function () {
      return T([
        'comandos disponíveis:',
        '  whoami        quem sou eu',
        '  ls            o que tem aqui',
        '  sobre         vai para "Sobre"',
        '  projetos      lista rápida dos projetos',
        '  diario        abre o diário de bordo',
        '  carta         abre a carta de navegação',
        '  experiencia   Bradesco, Elcano e Hércules',
        '  stack         tecnologias que uso',
        '  email         copia meu e-mail',
        '  whatsapp · linkedin · github · cv',
        '  clear · exit'
      ], [
        'available commands:',
        '  whoami        who I am',
        '  ls            what is here',
        '  sobre         go to "About"',
        '  projetos      quick list of projects',
        '  diario        open the logbook',
        '  carta         open the sea chart',
        '  experiencia   Bradesco, Elcano and Hércules',
        '  stack         tech I use',
        '  email         copy my e-mail',
        '  whatsapp · linkedin · github · cv',
        '  clear · exit'
      ]).join('\n');
    },
    whoami: function () { return T('Bernardo P. Dutra — dev full stack na Bradesco Seguros.\nRio de Janeiro. Antes: 11 navios na Navegação Elcano.', 'Bernardo P. Dutra — full stack dev at Bradesco Seguros.\nRio de Janeiro, Brazil. Before that: 11 ships at Navegação Elcano.'); },
    ls: function () { return 'sobre/  projetos/  diario/  carta/  experiencia/  contato/  curriculo.pdf'; },
    sobre: function () { close(); go('#sobre'); return 'indo para sobre/ ...'; },
    diario: function () {
      close(); var bk = document.querySelector('[data-view="book"]'); if (bk) bk.click(); openBook(2);
      return T('abrindo o diário de bordo ...', 'opening the logbook ...');
    },
    projetos: function () {
      close(); var ls = document.querySelector('[data-view="list"]'); if (ls) ls.click(); go('#projetos');
      return T('lista rápida dos projetos ...', 'quick list of projects ...');
    },
    carta: function () {
      close(); var bk = document.querySelector('[data-view="book"]'); if (bk) bk.click(); openBook(1);
      return 'desenrolando a carta de navegação ...';
    },
    experiencia: function () { close(); go('#experiencia'); return 'abrindo a papelada ...'; },
    contato: function () { close(); go('#contato'); return T('abrindo os canais de contato ...', 'opening contact channels ...'); },
    email: function () {
      try { navigator.clipboard.writeText(EMAIL); } catch (e) {}
      return T('copiado: ', 'copied: ') + '<a href="mailto:' + EMAIL + '">' + EMAIL + '</a>';
    },
    whatsapp: function () { window.open('https://wa.me/5521976758520', '_blank', 'noopener'); return link('https://wa.me/5521976758520', '(21) 97675-8520'); },
    stack: function () { return 'java · spring boot · angular · python · sql (postgresql, mysql)\nfastapi · selenium · google adk · git · jira'; },
    cv: function () { window.open(CV, '_blank', 'noopener'); return 'abrindo ' + link(CV, 'curriculo.pdf'); },
    github: function () { window.open('https://github.com/bernardop-d', '_blank', 'noopener'); return link('https://github.com/bernardop-d', 'github.com/bernardop-d'); },
    linkedin: function () { window.open('https://www.linkedin.com/in/bernardop-d', '_blank', 'noopener'); return link('https://www.linkedin.com/in/bernardop-d', 'linkedin.com/in/bernardop-d'); },
    date: function () { return new Date().toLocaleString('pt-BR'); },
    clear: function () { out.innerHTML = ''; return null; },
    exit: function () { close(); return null; }
  };
  CMDS.cat = function (arg) { return arg === 'curriculo.pdf' ? CMDS.cv() : 'cat: ' + arg + ': arquivo não encontrado'; };
  CMDS.cd = function (arg) {
    var k = arg.replace(/\/$/, '');
    return CMDS[k] && ['cd', 'cat', 'echo', 'sudo'].indexOf(k) < 0 ? CMDS[k]() : 'cd: ' + arg + ': diretório não encontrado';
  };
  CMDS.sudo = function () { return 'permissão negada. boa tentativa.'; };
  CMDS.echo = function (arg) { return arg; };

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function print(cmd, res) {
    var c = document.createElement('div'); c.className = 't-cmd'; c.textContent = cmd; out.appendChild(c);
    if (res !== null && res !== undefined) {
      var r = document.createElement('div'); r.className = 't-res'; r.innerHTML = res; out.appendChild(r);
    }
    out.scrollTop = out.scrollHeight;
  }
  function run(line) {
    var parts = line.trim().split(/\s+/), name = (parts.shift() || '').toLowerCase(), arg = esc(parts.join(' '));
    if (!name) return;
    history.push(line); hi = history.length;
    var fn = Object.prototype.hasOwnProperty.call(CMDS, name) ? CMDS[name] : null;
    var res = fn ? fn(arg) : T('comando não encontrado: ', 'command not found: ') + esc(name) + T('. digite <b>help</b>', '. type <b>help</b>');
    if (name !== 'clear') print(line, res);
  }
  // usado pelo terminal do contato: mesmos comandos, saída devolvida em vez de impressa aqui
  window.bpdTerm = {
    open: function () { open(); },
    exec: function (line) {
      var parts = line.trim().split(/\s+/), name = (parts.shift() || '').toLowerCase(), arg = esc(parts.join(' '));
      if (!name) return null;
      if (name === 'clear' || name === 'exit') return { cmd: name };
      var fn = Object.prototype.hasOwnProperty.call(CMDS, name) ? CMDS[name] : null;
      return { html: fn ? fn(arg) : T('comando não encontrado: ', 'command not found: ') + esc(name) + T('. digite <b>help</b>', '. type <b>help</b>') };
    }
  };

  function open() {
    if (!term.hidden) return;
    lastFocus = document.activeElement;
    term.hidden = false;
    document.body.classList.add('term-open');
    try { localStorage.setItem('bpd-tip', '1'); } catch (e) {}
    var tip = document.getElementById('termTip'); if (tip) tip.hidden = true;
    if (!out.childElementCount) print('help', CMDS.help());
    setTimeout(function () { input.focus(); }, 30);
  }
  function close() {
    if (term.hidden) return;
    term.hidden = true; input.value = ''; document.body.classList.remove('term-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && hi > 0) { e.preventDefault(); input.value = history[--hi]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, history.length); input.value = history[hi] || ''; }
    else if (e.key === 'Tab') {
      e.preventDefault();
      var v = input.value.trim().toLowerCase();
      var hit = Object.keys(CMDS).filter(function (k) { return k.indexOf(v) === 0; });
      if (v && hit.length === 1) input.value = hit[0] + ' ';
    }
  });
  closeB.addEventListener('click', close);
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-term-open]')) { e.preventDefault(); open(); }
  });
  term.addEventListener('click', function (e) { if (e.target === term) close(); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    e.preventDefault(); open();
  });
})();

/* ================================================================
   EXPERIÊNCIA COMO ROTA — a linha se pinta com o scroll e o
   diário é lido de trás pra frente: o barquinho fica ancorado
   no porto atual (Bradesco, no topo) e a linha desce até a partida.
   ================================================================ */
(function () {
  var voy = document.getElementById('voyage');
  if (!voy) return;
  var now = voy.querySelector('.stop-now .stop-dot');
  var ticking = false;

  function update() {
    ticking = false;
    var r = voy.getBoundingClientRect();
    if (!r.height) return;
    var max = 1;
    if (now) {
      var d = now.getBoundingClientRect();
      max = (d.top + d.height / 2 - r.top) / r.height;
    }
    var p = (window.innerHeight * 0.55 - r.top) / r.height;
    p = Math.max(0, Math.min(1, p));
    voy.style.setProperty('--p', p.toFixed(4));
    voy.style.setProperty('--ship', max.toFixed(4));   // barquinho ancorado no porto atual (topo)
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

/* ================================================================
   ILUSTRAÇÕES PONTILHADAS — desenhadas em tons de cinza num canvas
   escondido e passadas pelo mesmo dithering 1-bit do retrato.
   Quando entram na tela, "revelam" como foto em banho químico.
   ================================================================ */
(function () {
  var canvases = document.querySelectorAll('canvas[data-illus]');
  if (!canvases.length) return;
  var S = 200, INK = [232, 230, 225];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function g(l) { var v = Math.round(Math.max(0, Math.min(1, l)) * 255); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
  function lin(c, x0, y0, x1, y1, a, b) { var gr = c.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, g(a)); gr.addColorStop(1, g(b)); return gr; }
  function rad(c, x, y, r0, r1, a, b) { var gr = c.createRadialGradient(x, y, r0, x, y, r1); gr.addColorStop(0, g(a)); gr.addColorStop(1, g(b)); return gr; }

  // pseudo-aleatório fixo, pra ilustração sair sempre igual
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var DRAW = {
    /* navio cargueiro no mar, com fumaça */
    ship: function (c) {
      c.fillStyle = rad(c, 40, 40, 0, 150, 0.32, 0); c.fillRect(0, 0, S, S);           // céu com brilho
      for (var i = 0; i < 7; i++) {                                                       // fumaça
        var sx = 150 - i * 15, sy = 64 - i * 7, sr = 7 + i * 3;
        c.fillStyle = rad(c, sx, sy, 0, sr, 0.62 - i * 0.06, 0); c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
      }
      c.fillStyle = g(0.55); c.fillRect(146, 66, 9, 18);                                  // chaminé
      c.fillStyle = lin(c, 0, 84, 0, 128, 0.9, 0.55); c.fillRect(134, 84, 30, 44);        // ponte
      c.fillStyle = g(0.12); for (var w = 0; w < 4; w++) c.fillRect(138 + w * 6.5, 92, 4, 5);
      var cols = [0.75, 0.5, 0.85, 0.62, 0.4, 0.8, 0.58];                                 // contêineres
      for (var k = 0; k < 7; k++) {
        for (var h = 0; h < (k % 3 === 1 ? 3 : 2); h++) {
          c.fillStyle = g(cols[(k + h) % 7] - h * 0.08);
          c.fillRect(36 + k * 13.5, 116 - h * 11, 12, 10);
        }
      }
      c.fillStyle = lin(c, 0, 128, 0, 158, 0.92, 0.3);                                    // casco
      c.beginPath(); c.moveTo(16, 128); c.lineTo(184, 128); c.lineTo(170, 158); c.lineTo(32, 158); c.closePath(); c.fill();
      c.fillStyle = g(0.15); c.fillRect(30, 140, 140, 2);
      for (var y = 160; y < S; y += 6) {                                                  // mar
        c.strokeStyle = g(0.38 - (y - 160) * 0.006); c.lineWidth = 2; c.beginPath();
        for (var x = 0; x <= S; x += 4) c.lineTo(x, y + Math.sin(x / 9 + y) * 2);
        c.stroke();
      }
    },

    /* balões de festa com fitas e confete */
    balloons: function (c) {
      c.fillStyle = rad(c, 100, 80, 0, 140, 0.18, 0); c.fillRect(0, 0, S, S);
      var B = [[70, 70, 30, 0.95], [126, 58, 26, 0.75], [104, 104, 24, 0.88]];
      B.forEach(function (b) {                                                            // fitas
        c.strokeStyle = g(0.6); c.lineWidth = 1.5; c.beginPath();
        c.moveTo(b[0], b[1] + b[2] * 1.2);
        c.bezierCurveTo(b[0] + 10, b[1] + 60, 90, 150, 100, 186); c.stroke();
      });
      B.forEach(function (b) {
        var x = b[0], y = b[1], r = b[2];
        c.fillStyle = rad(c, x - r * 0.4, y - r * 0.5, 1, r * 1.4, b[3], 0.18);
        c.beginPath(); c.ellipse(x, y, r, r * 1.2, 0, 0, 7); c.fill();
        c.fillStyle = g(b[3] * 0.7); c.beginPath(); c.moveTo(x - 4, y + r * 1.2 + 5); c.lineTo(x + 4, y + r * 1.2 + 5); c.lineTo(x, y + r * 1.2 - 1); c.fill();
      });
      for (var i = 0; i < 46; i++) {                                                      // confete
        c.save(); c.translate(rnd() * S, rnd() * S); c.rotate(rnd() * 3);
        c.fillStyle = g(0.45 + rnd() * 0.5); c.fillRect(-3, -1.5, 6, 3); c.restore();
      }
    },

    /* guarda-chuva protegendo um sistema (tela com código) da chuva */
    umbrella: function (c) {
      c.fillStyle = rad(c, 100, 60, 0, 160, 0.14, 0); c.fillRect(0, 0, S, S);
      c.strokeStyle = g(0.55); c.lineWidth = 1.6;                                         // chuva
      for (var i = 0; i < 70; i++) {
        var x = rnd() * S * 1.1, y = rnd() * S;
        var under = x > 30 && x < 175 && y > 70;
        if (under) continue;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 11); c.stroke();
      }
      c.fillStyle = rad(c, 80, 40, 4, 110, 0.98, 0.3);                                    // copa
      c.beginPath(); c.moveTo(22, 82);
      c.bezierCurveTo(30, 20, 170, 20, 178, 82);
      for (var k = 0; k < 5; k++) { var x0 = 178 - k * 31.2; c.quadraticCurveTo(x0 - 15.6, 70, x0 - 31.2, 82); }
      c.closePath(); c.fill();
      c.strokeStyle = g(0.35); c.lineWidth = 1.5;                                          // varetas
      [53, 84, 116, 147].forEach(function (x) { c.beginPath(); c.moveTo(100, 34); c.quadraticCurveTo((x + 100) / 2, 50, x, 79); c.stroke(); });
      c.strokeStyle = g(0.8); c.lineWidth = 3;                                            // cabo
      c.beginPath(); c.moveTo(100, 34); c.lineTo(100, 168); c.arc(92, 168, 8, 0, Math.PI); c.stroke();
      c.fillStyle = g(0.85); c.fillRect(98, 26, 4, 9);
      c.fillStyle = lin(c, 0, 116, 0, 164, 0.7, 0.45); c.fillRect(46, 116, 46, 34);       // monitor
      c.fillStyle = g(0.08); c.fillRect(50, 120, 38, 26);
      c.fillStyle = g(0.85);
      [[53, 124, 18], [56, 129, 24], [56, 134, 14], [53, 139, 20]].forEach(function (l) { c.fillRect(l[0], l[1], l[2], 2); });
      c.fillStyle = g(0.55); c.fillRect(64, 150, 10, 8); c.fillRect(56, 158, 26, 3);
      c.fillStyle = g(0.3); c.fillRect(10, 186, 180, 3);                                  // chão molhado
      for (var j = 0; j < 8; j++) { c.fillStyle = g(0.35); c.fillRect(rnd() * 180 + 10, 190 + rnd() * 6, 8, 1.5); }
    }
  };

  function render(cv, lum, k) {
    var v = new Float32Array(S * S);
    for (var i = 0; i < v.length; i++) v[i] = lum[i] * k;
    var ctx = cv.getContext('2d'), out = ctx.createImageData(S, S), o = out.data;
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      i = y * S + x;
      var on = v[i] > 0.5 ? 1 : 0, err = (v[i] - on) / 8;
      if (x + 1 < S) v[i + 1] += err;
      if (x + 2 < S) v[i + 2] += err;
      if (y + 1 < S) { if (x > 0) v[i + S - 1] += err; v[i + S] += err; if (x + 1 < S) v[i + S + 1] += err; }
      if (y + 2 < S) v[i + 2 * S] += err;
      var j = i * 4;
      o[j] = INK[0]; o[j + 1] = INK[1]; o[j + 2] = INK[2]; o[j + 3] = on ? 255 : 0;
    }
    ctx.putImageData(out, 0, 0);
  }

  canvases.forEach(function (cv) {
    var fn = DRAW[cv.getAttribute('data-illus')];
    if (!fn) return;
    cv.width = S; cv.height = S;
    var off = document.createElement('canvas'); off.width = S; off.height = S;
    var c = off.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, S, S);
    fn(c);
    var px = c.getImageData(0, 0, S, S).data, lum = new Float32Array(S * S);
    for (var i = 0; i < lum.length; i++) lum[i] = px[i * 4] / 255;

    if (reduce) { render(cv, lum, 1); return; }
    render(cv, lum, 0);
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = null, dur = 1400;
      (function frame(t) {
        if (t0 === null) t0 = t;
        var k = Math.min((t - t0) / dur, 1);
        render(cv, lum, 1 - Math.pow(1 - k, 3));
        if (k < 1) requestAnimationFrame(frame);
      })(performance.now());
    }, { threshold: 0.4 });
    io.observe(cv);
  });
})();

/* ================================================================
   PROJETOS: DIÁRIO OU LISTA RÁPIDA
   No celular e em inglês a lista vem primeiro (o diário é ilustrado
   em português); a escolha da pessoa sempre vence.
   ================================================================ */
(function () {
  var btns = document.querySelectorAll('.view-toggle [data-view]');
  var vb = document.getElementById('viewBook'), vl = document.getElementById('viewList');
  if (!btns.length || !vb || !vl) return;
  var chosen = false;
  function set(v) {
    btns.forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.view === v)); });
    vb.hidden = v !== 'book'; vl.hidden = v !== 'list';
  }
  function auto() {
    if (chosen) return;
    var mobile = window.matchMedia('(max-width: 760px)').matches;
    set(mobile || document.documentElement.lang === 'en' ? 'list' : 'book');
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { chosen = true; set(b.dataset.view); }); });
  document.addEventListener('langchange', auto);
  auto();
})();

/* ================================================================
   IDIOMA — PT | EN. O português é o texto do próprio HTML; o inglês
   vem deste dicionário. Navegador em outro idioma abre em inglês.
   ================================================================ */
(function () {
  var EN = {"nav.home": "Home", "nav.about": "About", "nav.projects": "Projects", "nav.method": "Method", "nav.exp": "Experience", "nav.legacy": "Legacy", "nav.contact": "Contact", "nav.cv": "Résumé", "hero.kicker": "[ Full stack dev · Rio de Janeiro, Brazil ]", "hero.head": "I give legacy<br />systems <span class=\"strike\">maintenance</span><br />a future.<span class=\"caret\" aria-hidden=\"true\"></span>", "hero.story": "I'm Bernardo, a full stack developer at Bradesco Seguros, one of Brazil's largest insurers. I migrate legacy Java EJB modules to Spring Boot and Angular, one at a time, without losing a single record along the way, until the old system becomes a new one from the inside.", "hero.meta": "Java · Spring Boot · Angular · SQL · Python", "hero.cta": "View projects <span aria-hidden=\"true\">↓</span>", "hero.cv": "Résumé (PDF)", "hero.talk": "Let's talk", "hero.fig": "Fig. 01 — the dev, half compiled", "hero.day": "By day: Bradesco Seguros · By night: AI agents", "hero.edu": "Systems Analysis &amp; Dev · Estácio · 2027", "about.h": "Real problem first.<br />Code second.", "about.p1": "I'm Bernardo Pereira Dutra, a <em>full stack</em> developer in Rio de Janeiro with about 2 years in tech. I'm currently a full stack development intern at <em>Bradesco Seguros</em>, modernizing the legal department system: I migrate legacy Java EJB modules to Spring Boot on the back end and Angular on the front end.", "about.p2": "Day to day I refactor legacy code with OOP, Design Patterns and DRY, build reusable components, move modules into micro-frontends, and write test scenarios and SQL queries for critical production reports, always close to the Product Owners.", "about.p3": "Before that, at Navegação Elcano, a shipping company, I learned hands-on what working with real systems means. I also study AI applied to development to ship with more quality and speed. I'm finishing a degree in Systems Analysis and Development at Estácio, due June 2027.", "facts.stack.t": "Main stack", "facts.stack.d": "Java, Spring Boot, Angular", "facts.arch.t": "Architecture", "facts.arch.d": "OOP, Design Patterns, DRY, micro-frontends", "facts.data.t": "Data", "facts.data.d": "PostgreSQL, MySQL, DBeaver", "facts.also.t": "Also use", "facts.also.d": "Python, JIRA, Scrapy, Git, cloud (beginner)", "facts.ai.t": "Applied AI", "facts.ai.d": "Coding assistants, prompt engineering, agents", "facts.lang.t": "Languages", "facts.lang.d": "Native Portuguese, advanced English, basic Spanish", "proj.h": "<em>Projects</em>", "proj.note": "Logbook.<br />Turn the page.", "proj.viewBook": "Logbook", "proj.viewList": "Quick list", "proj.tag.destaque": "Featured", "proj.tag.freela": "Freelance", "proj.code": "Code on GitHub <span aria-hidden=\"true\">↗</span>", "proj.live": "Live <span aria-hidden=\"true\">↗</span>", "proj.bookNote": "The illustrated logbook is in Portuguese. The quick list has every project in English.", "proj.agent.desc": "Multi-agent system: you describe a problem in plain language and a root agent decides which specialists to call (web search, code, files, terminal) until it is solved.", "proj.agent.res": "Runs the code it writes in an isolated subprocess and iterates on the errors.", "proj.hercules.desc": "Orders, inventory and automatic WhatsApp confirmation for a party rental business that kept everything on paper. Built from scratch.", "proj.hercules.res": "80% of manual work eliminated and twice as many customers served in peak season.", "proj.loja.desc": "Terminal store management in plain Java: products, sales and inventory control with JDBC, the DAO pattern and MySQL. No frameworks, to understand every layer.", "proj.bot.desc": "REST API that scans LinkedIn, filters jobs by work arrangement and exports a CSV validated with Pydantic.", "proj.anna.desc": "Terminal assistant that reviews Java and Python code, points out common mistakes and explains concepts to beginners.", "proj.blog.desc": "A blog that publishes itself: a Python script writes the posts and CI/CD ships them.", "date.mar26": "Mar 2026", "date.feb26": "Feb 2026", "date.sepnov25": "Sep – Nov 2025", "method.h": "How I <em>work</em>", "method.note": "Before shipping code,<br />I ask myself:", "method.q0": "Does it solve a real problem?", "method.a0": "Pretty code that changes nobody's life is a hobby. I start from the pain, not the stack.", "method.q1": "Can someone maintain this after me?", "method.a1": "That's what OOP, Design Patterns and DRY are for. I prefer obvious and readable over clever and cryptic.", "method.q2": "Is the data still intact?", "method.a2": "Migrating legacy or writing SQL in production, correct data is worth more than a fast delivery.", "method.q3": "Can it be automated?", "method.a3": "If a machine can do it, the machine does it. I've turned hours of manual work into minutes more than once.", "exp.h": "Experience", "exp.note": "From the current port back to departure.<br />Each port in its own paperwork.", "exp.today": "[ today ]", "exp.start": "[ departure · Estácio, Jul 2024 ]", "exp.port.b": "<span>Jun 2026</span>Bradesco Seguros", "exp.port.h": "<span>Sep 2025</span>Hércules Festas", "exp.port.e": "<span>Sep 2024</span>Navegação Elcano", "exp.fig.b": "Fig. 02 — legacy kept out of the rain", "exp.fig.h": "Fig. 04 — the party leaves the paper", "exp.fig.e": "Fig. 03 — eleven ships, one terminal", "doc.0": "Insurance policy", "doc.1": "Bill of lading", "doc.2": "Purchase order", "doc.3": "Line: legacy systems", "doc.4": "Fleet: 11 ships", "doc.5": "legacy modules moving to Spring Boot + Angular", "doc.6": "hours → 30 min", "doc.7": "fleet file processing, with Batch scripts", "doc.8": "less manual work · 2× customers in peak season", "doc.9": "Insured", "doc.10": "Legal department system (legacy Java EJB)", "doc.11": "In charge", "doc.12": "B. P. Dutra · Full stack developer, intern", "doc.13": "Term", "doc.14": "Jun 2026 – present", "doc.15": "Coverage", "doc.16": "Java EJB → Spring Boot + Angular, micro-frontends, production SQL", "doc.17": "Deductible", "doc.18": "Data integrity between the legacy and the new system", "doc.19": "General terms", "doc.20": "Crew member", "doc.21": "B. P. Dutra · Technical assistant, apprentice", "doc.22": "Boarded", "doc.23": "Sep 2024", "doc.24": "Disembarked", "doc.25": "Mar 2026", "doc.26": "Declared cargo", "doc.27": "Description", "doc.28": "Qty.", "doc.29": "Technical and operational support for the fleet", "doc.30": "11 ships", "doc.31": "Batch scripts for fleet file processing, eliminating recurring failures", "doc.32": "hours → 30 min", "doc.33": "Daily SQL queries for analysis, fixing inconsistencies and data integrity", "doc.34": "daily", "doc.35": "Functional testing of critical internal apps before production", "doc.36": "3 apps", "doc.37": "Remote support to vessels (RDC Manager) and maintenance plans (AMOS)", "doc.38": "Client", "doc.39": "Party rental business that kept orders on paper", "doc.40": "Supplier", "doc.41": "B. P. Dutra · Back-end developer", "doc.42": "Timeline", "doc.43": "Sep – Nov 2025", "doc.44": "Items", "doc.45": "Item", "doc.46": "Web system from scratch", "doc.47": "Python back end (standard library HTTP)", "doc.48": "Database modeled from scratch", "doc.49": "WhatsApp integration to confirm orders", "doc.50": "Total", "doc.51": "−80% manual work · 2× customers in peak season", "doc.52": "In force", "doc.53": "Disembarked", "doc.54": "Delivered", "doc.cl0": "Legal department system modernization: migrating legacy Java EJB modules to Spring Boot and Angular, focused on maintainability and data integrity.", "doc.cl1": "Legacy refactoring with OOP, Design Patterns and DRY, using abstract classes and reusable components that cut duplication.", "doc.cl2": "Decoupling modules from the main application into micro-frontends, so each module can evolve independently.", "doc.cl3": "Features and fixes in Spring Boot and Angular, keeping data consistent between the legacy and the new system.", "doc.cl4": "Validating requirements directly with the legal Product Owners and building test scenarios with QAs and devs.", "doc.cl5": "Complex SQL queries for critical reports, following the approval flow that protects database security and performance.", "edu.h": "Education &amp; certificates", "edu.ads": "<strong>Systems Analysis and Development</strong> · Estácio · Jul 2024 – Jun 2027", "edu.gh": "GitHub Certification track", "edu.sec": "Software protection and AI security", "edu.xl": "Excelera · Excel and Data Analysis", "legacy.h": "From <em>legacy</em><br />to modern", "legacy.note": "Drag to<br />migrate the code.", "legacy.after": "After · Spring Boot", "legacy.before": "Before · Java EJB", "legacy.cap": "Illustrative example written for this portfolio, not client code. It shows the kind of migration I do: an EJB bean with a string query becomes a Spring service with a typed repository and a DTO.", "contact.h": "Let's <em>talk</em>.", "contact.k": "Send a telegram. It lands in my inbox.", "tg.title": "Telegram", "tg.office": "Portfolio post office · Rio", "tg.from": "From", "tg.to": "To", "tg.text": "Message", "tg.preview": "How it will arrive", "tg.send": "Send <span aria-hidden=\"true\">→</span>", "tg.sent": "Sent", "tg.ph.from": "your name", "tg.ph.text": "Hi Bernardo. I saw your logbook.", "foot.hint": "press <kbd>/</kbd> to open the terminal", "contact.k2": "Pick a channel. Or press <kbd>/</kbd> anywhere on the site.", "contact.copy": "[ copy ]", "contact.open": "[ open ]", "contact.download": "[ download ]", "contact.more": "open the full terminal <kbd>/</kbd>", "fab.label": "terminal", "fab.tip": "Tip: press <kbd>/</kbd> (or tap the button) and browse the site like a terminal.", "contact.lead": "Open to talk about full stack roles and projects with Java, Spring Boot and Angular.", "contact.loc": "Rio de Janeiro, Brazil · Portuguese and English", "contact.k3": "Pick a channel on the side, or type <kbd>help</kbd> in the terminal.", "contact.full": "full screen <kbd>/</kbd>", "contact.ph": "type help and press enter", "foot.cv": "resume.pdf", "foot.top": "cd ~ <span aria-hidden=\"true\">↑</span>"};
  var els = document.querySelectorAll('[data-i18n]');
  var phs = document.querySelectorAll('[data-i18n-ph]');
  var PT = {}, PTPH = {};
  els.forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in PT)) PT[k] = el.innerHTML; });
  phs.forEach(function (el) { PTPH[el.getAttribute('data-i18n-ph')] = el.getAttribute('placeholder'); });
  var btns = document.querySelectorAll('.lang-switch [data-lang]');

  function apply(lang) {
    var en = lang === 'en';
    document.documentElement.lang = en ? 'en' : 'pt-BR';
    els.forEach(function (el) {
      var k = el.getAttribute('data-i18n'), v = en ? EN[k] : PT[k];
      if (v != null && el.innerHTML !== v) el.innerHTML = v;
    });
    phs.forEach(function (el) {
      var k = el.getAttribute('data-i18n-ph');
      el.setAttribute('placeholder', en ? (EN[k] || PTPH[k]) : PTPH[k]);
    });
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    try { localStorage.setItem('bpd-lang', lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { apply(b.dataset.lang); }); });

  var saved = null;
  try { saved = localStorage.getItem('bpd-lang'); } catch (e) {}
  var start = saved || (/^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en');
  if (start === 'en') apply('en');
})();

/* ================================================================
   CONTATO EM TERMINAL — digita "contato --listar" quando aparece,
   revela os canais um a um e copia o e-mail no clique.
   Dica do atalho "/" aparece uma vez, depois que a pessoa rola.
   ================================================================ */
(function () {
  var box = document.getElementById('contactTerm');
  if (box) {
    var typed = box.querySelector('.cterm-typed'), full = typed.getAttribute('data-text');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      typed.textContent = '';
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        var i = 0;
        (function step() {
          typed.textContent = full.slice(0, ++i);
          if (i < full.length) setTimeout(step, 55 + Math.random() * 60);
          else setTimeout(function () { box.classList.add('ready'); }, 250);
        })();
      }, { threshold: 0.5 });
      io.observe(box);
    } else box.classList.add('ready');

    box.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var en = document.documentElement.lang === 'en';
        var done = function () {
          btn.textContent = en ? '[ copied ✓ ]' : '[ copiado ✓ ]';
          setTimeout(function () { btn.textContent = en ? '[ copy ]' : '[ copiar ]'; }, 1800);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(done, done); else done();
      });
    });
  }

  var tip = document.getElementById('termTip');
  if (tip) {
    var seen = false;
    try { seen = !!localStorage.getItem('bpd-tip'); } catch (e) {}
    if (!seen) {
      var shown = false;
      window.addEventListener('scroll', function onS() {
        if (shown || window.scrollY < window.innerHeight * 0.8) return;
        shown = true; window.removeEventListener('scroll', onS);
        tip.hidden = false;
        setTimeout(function () { tip.hidden = true; }, 9000);
      }, { passive: true });
    }
    tip.querySelector('.term-tip-x').addEventListener('click', function () {
      tip.hidden = true;
      try { localStorage.setItem('bpd-tip', '1'); } catch (e) {}
    });
  }
})();

/* ================================================================
   TERMINAL DO CONTATO — interativo ali mesmo (mesmos comandos do
   terminal em tela cheia); a resposta aparece na própria janela.
   ================================================================ */
(function () {
  var form = document.getElementById('ctermForm');
  if (!form) return;
  var input = document.getElementById('ctermInput');
  var out = document.getElementById('ctermOut');
  var body = document.getElementById('ctermBody');
  var list = document.querySelector('#contactTerm .cterm-list');
  var cmdLine = document.querySelector('#contactTerm .cterm-cmd');
  var hist = [], hi = 0;
  function line(cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html; out.appendChild(d); }
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim(); input.value = '';
    if (!v || !window.bpdTerm) return;
    hist.push(v); hi = hist.length;
    var r = window.bpdTerm.exec(v);
    if (!r) return;
    if (r.cmd === 'clear') { out.innerHTML = ''; if (list) list.hidden = true; if (cmdLine) cmdLine.hidden = true; return; }
    if (r.cmd === 'exit') { input.blur(); return; }
    line('t-cmd', esc(v));
    if (r.html != null) line('t-res', r.html);
    body.scrollTop = body.scrollHeight;
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && hi > 0) { e.preventDefault(); input.value = hist[--hi]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, hist.length); input.value = hist[hi] || ''; }
  });
  // clicar em qualquer lugar da janela foca a linha de comando
  body.addEventListener('click', function (e) { if (!e.target.closest('a, button, input')) input.focus({ preventScroll: true }); });
})();
