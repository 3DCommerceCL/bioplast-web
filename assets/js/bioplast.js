/* Bioplast — interacción compartida por todas las páginas. Sin dependencias.
   Todo es mejora progresiva: sin JS el sitio se lee completo. */
(function () {
  'use strict';

  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var punteroFino = window.matchMedia('(pointer: fine)').matches;
  var raf = window.requestAnimationFrame.bind(window);

  function cada(sel, fn, raiz) { Array.prototype.forEach.call((raiz || document).querySelectorAll(sel), fn); }
  function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ── Menú ── */
  var nav = document.querySelector('.nav');
  var boton = document.querySelector('.nav-toggle');
  var menu = document.getElementById('nav-links');
  function cerrarMenu() {
    if (!menu) return;
    menu.classList.remove('open');
    document.body.classList.remove('menu-abierto');
    if (boton) { boton.setAttribute('aria-expanded', 'false'); boton.setAttribute('aria-label', 'Abrir menú'); }
  }
  if (boton && menu) {
    boton.addEventListener('click', function () {
      var abierto = menu.classList.toggle('open');
      document.body.classList.toggle('menu-abierto', abierto);
      boton.setAttribute('aria-expanded', String(abierto));
      boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    });
    cada('a', function (a) { a.addEventListener('click', cerrarMenu); }, menu);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMenu(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 940) cerrarMenu(); });
  }

  /* Barra: se vuelve sólida al bajar y se esconde mientras se baja rápido. */
  var ultimoY = 0;
  function alDesplazar() {
    var y = window.scrollY;
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 24);
      var bajando = y > ultimoY + 4, subiendo = y < ultimoY - 4;
      if (bajando && y > 520 && !document.body.classList.contains('menu-abierto')) nav.classList.add('is-hidden');
      else if (subiendo || y < 200) nav.classList.remove('is-hidden');
    }
    ultimoY = y;
    avancePasos();
    paralaje();
  }
  var pendiente = false;
  window.addEventListener('scroll', function () {
    if (pendiente) return;
    pendiente = true;
    raf(function () { pendiente = false; alDesplazar(); });
  }, { passive: true });

  /* ── Aparición al entrar en pantalla ── */
  cada('[data-stagger]', function (padre) {
    var paso = parseFloat(padre.getAttribute('data-stagger')) || 0.08;
    cada('[data-anim]', function (h, i) { h.style.setProperty('--d', (i * paso).toFixed(2) + 's'); }, padre);
  });
  cada('.trazo path', function (p) {
    try { p.style.setProperty('--largo', Math.ceil(p.getTotalLength())); } catch (e) { /* sin SVG */ }
  });

  var mirar = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entradas) {
    entradas.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      if (en.target.hasAttribute('data-contar')) contar(en.target);
      mirar.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }) : null;

  cada('[data-anim], .hero, .arco, .trazo, [data-contar]', function (el) {
    if (mirar) mirar.observe(el);
    else { el.classList.add('is-in'); if (el.hasAttribute('data-contar')) contar(el); }
  });

  /* ── Contadores ── */
  function formato(n, dec) {
    return n.toLocaleString('es-CL', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function contar(el) {
    var fin = parseFloat(el.getAttribute('data-contar'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var destino = el.querySelector('.n') || el;
    if (reducido || isNaN(fin)) { destino.textContent = formato(fin, dec); return; }
    var t0 = null, dur = 1600;
    function cuadro(t) {
      if (!t0) t0 = t;
      var k = limitar((t - t0) / dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 4);
      destino.textContent = formato(fin * e, dec);
      if (k < 1) raf(cuadro);
    }
    raf(cuadro);
  }

  /* ── Cinta que corre: se duplica para que el bucle no tenga corte ── */
  cada('.cinta-pista', function (pista) {
    var ul = pista.querySelector('ul');
    if (!ul) return;
    var copia = ul.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    pista.appendChild(copia);
  });

  /* ── Línea de tiempo de los pasos ── */
  var listasPasos = document.querySelectorAll('.pasos');
  function avancePasos() {
    Array.prototype.forEach.call(listasPasos, function (lista) {
      var r = lista.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = limitar((vh * 0.72 - r.top) / Math.max(r.height, 1), 0, 1);
      lista.style.setProperty('--avance', p.toFixed(3));
      var pasos = lista.querySelectorAll('.paso');
      Array.prototype.forEach.call(pasos, function (paso, i) {
        paso.classList.toggle('hecho', p >= (pasos.length > 1 ? i / (pasos.length - 1) : 1) - 0.02);
      });
    });
  }

  /* ── Paralaje suave de la banda oscura ── */
  var fondos = document.querySelectorAll('.banda .fondo img');
  function paralaje() {
    if (reducido) return;
    Array.prototype.forEach.call(fondos, function (img) {
      var r = img.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      img.style.transform = 'translateY(' + (p * -60).toFixed(1) + 'px)';
    });
  }

  /* ── Inclinación de la foto del hero con el mouse ── */
  if (punteroFino && !reducido) {
    cada('[data-inclinar]', function (el) {
      var marco = el.querySelector('.arco') || el;
      marco.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        marco.style.transform = 'perspective(900px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', function () { marco.style.transform = ''; });
    });
  }

  /* ── Preguntas frecuentes: abrir y cerrar con animación ── */
  cada('.faq details', function (d) {
    var resumen = d.querySelector('summary'), cuerpo = d.querySelector('.resp');
    if (!resumen || !cuerpo || reducido || !cuerpo.animate) return;
    resumen.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.open) {
        var a = cuerpo.animate([{ height: cuerpo.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'ease-in' });
        a.onfinish = function () { d.open = false; };
      } else {
        d.open = true;
        cuerpo.animate([{ height: '0px', opacity: 0 }, { height: cuerpo.offsetHeight + 'px', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    });
  });

  /* ── Pestañas (fin de vida del PLA) ── */
  cada('[role="tablist"]', function (lista) {
    var tabs = Array.prototype.slice.call(lista.querySelectorAll('[role="tab"]'));
    function activar(tab, foco) {
      tabs.forEach(function (t) {
        var sel = t === tab;
        t.setAttribute('aria-selected', String(sel));
        t.tabIndex = sel ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        panel.hidden = !sel;
        if (sel) { panel.classList.remove('anima'); void panel.offsetWidth; panel.classList.add('anima'); }
      });
      if (foco) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activar(t); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); activar(tabs[j], true); }
      });
    });
  });

  /* ── Calculadora: ¿3D o inyección? ──
     Las curvas son ilustrativas: muestran la forma del costo por unidad (3D casi plano,
     inyección con un molde que se reparte), no precios. El cruce real depende de la pieza. */
  cada('[data-calc]', function (raiz) {
    var rango = raiz.querySelector('.rango');
    var salidaCant = raiz.querySelector('[data-cant]');
    var salidaProc = raiz.querySelector('[data-proc]');
    var salidaTxt = raiz.querySelector('[data-txt]');
    var botones = raiz.querySelectorAll('.tramos button');
    var svg = raiz.querySelector('svg');
    if (!rango || !svg) return;

    var QMAX = 50000;
    var TRAMOS = [
      { hasta: 50, nombre: 'Impresión 3D', clase: '', txt: 'Prototipo, muestra comercial o lote de prueba. El diseño se corrige entre una unidad y la siguiente.' },
      { hasta: 1000, nombre: 'Impresión 3D', clase: '', txt: 'Serie corta real. No conviene fabricar un molde, y cada modelo distinto no suma costo de herramienta.' },
      { hasta: 10000, nombre: 'Zona de evaluación', clase: 'evaluar', txt: 'Hacemos los números con tu pieza. Con muchos modelos distintos suele ganar 3D; si es siempre la misma, empieza a ganar inyección.' },
      { hasta: Infinity, nombre: 'Inyección', clase: 'inyeccion', txt: 'El molde se amortiza y el costo por pieza baja fuerte. El diseño llega ya validado con muestras impresas en 3D.' }
    ];

    // Geometría del gráfico
    var W = 560, H = 300, L = 46, R = 18, T = 18, B = 44;
    var LY0 = Math.log10(0.08), LY1 = Math.log10(40);
    function x(q) { return L + (Math.log10(q) / Math.log10(QMAX)) * (W - L - R); }
    function y(c) { return T + (1 - (Math.log10(c) - LY0) / (LY1 - LY0)) * (H - T - B); }
    function c3d(q) { return 1 + 2.5 / q; }
    function cIny(q) { return 0.12 + 2600 / q; }
    function camino(fn, desde) {
      var d = '', primero = true;
      for (var i = 0; i <= 120; i++) {
        var q = Math.pow(10, Math.log10(desde) + (Math.log10(QMAX) - Math.log10(desde)) * i / 120);
        var c = Math.min(fn(q), 40);
        d += (primero ? 'M' : 'L') + x(q).toFixed(1) + ' ' + y(c).toFixed(1);
        primero = false;
      }
      return d;
    }
    var ns = 'http://www.w3.org/2000/svg';
    function el(tag, attrs, padre) {
      var n = document.createElementNS(ns, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      (padre || svg).appendChild(n);
      return n;
    }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    el('rect', { 'class': 'graf-zona', x: x(1000), y: T, width: x(10000) - x(1000), height: H - T - B, rx: 6 });
    el('text', { 'class': 'graf-txt', x: (x(1000) + x(10000)) / 2, y: T + 16, 'text-anchor': 'middle' }).textContent = 'zona de evaluación';
    el('line', { 'class': 'graf-eje', x1: L, y1: H - B, x2: W - R, y2: H - B });
    el('line', { 'class': 'graf-eje', x1: L, y1: T, x2: L, y2: H - B });
    [1, 10, 100, 1000, 10000].forEach(function (q) {
      el('line', { 'class': 'graf-eje', x1: x(q), y1: H - B, x2: x(q), y2: H - B + 5 });
      el('text', { 'class': 'graf-txt', x: x(q), y: H - B + 20, 'text-anchor': 'middle' }).textContent = q.toLocaleString('es-CL');
    });
    el('text', { 'class': 'graf-txt', x: W - R, y: H - 4, 'text-anchor': 'end' }).textContent = 'unidades por modelo →';
    var ty = el('text', { 'class': 'graf-txt', x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (T + H - B) / 2 + ')' });
    ty.textContent = 'costo por unidad (ilustrativo)';
    var g = el('g', { 'class': 'trazo' });
    el('path', { 'class': 'curva curva-iny', d: camino(cIny, 2600 / 39.88) }, g);
    el('path', { 'class': 'curva curva-3d', d: camino(c3d, 1) }, g);
    cada('path', function (p) { p.style.setProperty('--largo', Math.ceil(p.getTotalLength())); }, g);
    if (mirar) mirar.observe(g); else g.classList.add('is-in');
    var marca = el('line', { 'class': 'graf-marca', x1: 0, y1: T, x2: 0, y2: H - B });
    var p3d = el('circle', { 'class': 'graf-punto', r: 6, fill: '#7FBF3F', stroke: '#0E2418', 'stroke-width': 3, cx: 0, cy: 0 });
    var pIny = el('circle', { 'class': 'graf-punto', r: 6, fill: '#D9A45E', stroke: '#0E2418', 'stroke-width': 3, cx: 0, cy: 0 });

    function deRango(v) { return Math.pow(10, (v / 1000) * Math.log10(QMAX)); }
    function aRango(q) { return Math.round(Math.log10(q) / Math.log10(QMAX) * 1000); }
    function redondo(q) {
      if (q < 100) return Math.max(1, Math.round(q));
      if (q < 1000) return Math.round(q / 10) * 10;
      if (q < 10000) return Math.round(q / 100) * 100;
      return Math.round(q / 1000) * 1000;
    }
    function pintar(q) {
      var t = 0;
      while (q > TRAMOS[t].hasta) t++;
      var tramo = TRAMOS[t];
      salidaCant.textContent = q.toLocaleString('es-CL');
      salidaProc.className = 'proc ' + tramo.clase;
      salidaProc.querySelector('span').textContent = tramo.nombre;
      salidaTxt.textContent = tramo.txt;
      rango.style.setProperty('--p', (rango.value / 10) + '%');
      rango.setAttribute('aria-valuetext', q.toLocaleString('es-CL') + ' unidades: ' + tramo.nombre);
      Array.prototype.forEach.call(botones, function (b, i) { b.setAttribute('aria-pressed', String(i === t)); });
      var xq = x(q);
      marca.style.transform = 'translateX(' + xq.toFixed(1) + 'px)';
      p3d.style.transform = 'translate(' + xq.toFixed(1) + 'px,' + y(Math.min(c3d(q), 40)).toFixed(1) + 'px)';
      var ci = cIny(q);
      pIny.style.opacity = ci > 40 ? '0' : '1';
      pIny.style.transform = 'translate(' + xq.toFixed(1) + 'px,' + y(Math.min(ci, 40)).toFixed(1) + 'px)';
    }
    rango.addEventListener('input', function () { pintar(redondo(deRango(+rango.value))); });
    Array.prototype.forEach.call(botones, function (b) {
      b.addEventListener('click', function () {
        var q = parseInt(b.getAttribute('data-q'), 10);
        rango.value = aRango(q);
        pintar(q);
      });
    });
    var inicial = parseInt(raiz.getAttribute('data-calc'), 10) || 300;
    rango.value = aRango(inicial);
    pintar(inicial);
  });

  /* ── Año del pie ── */
  cada('[data-ano]', function (el) { el.textContent = new Date().getFullYear(); });

  alDesplazar();
})();
