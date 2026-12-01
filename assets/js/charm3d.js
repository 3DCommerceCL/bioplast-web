/* Charm 3D personalizable de la portada.
   Carga three.js solo cuando la sección se acerca a la pantalla. Si el navegador no
   tiene WebGL o algo falla, queda la foto de respaldo y los controles se esconden. */

const raiz = document.querySelector('[data-charm]');
if (raiz) {
  const lienzo = raiz.querySelector('.lienzo');
  const fuente = raiz.getAttribute('data-fuente');
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const arrancar = () => iniciar(raiz, lienzo, fuente, reducido).catch((e) => {
    console.warn('Charm 3D no disponible:', e);
    raiz.classList.add('sin-3d');
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => {
      if (en.some((x) => x.isIntersecting)) { io.disconnect(); arrancar(); }
    }, { rootMargin: '400px 0px' });
    io.observe(lienzo);
  } else {
    arrancar();
  }
}

async function iniciar(raiz, lienzo, urlFuente, reducido) {
  const THREE = await import('three');
  const [{ OrbitControls }, { FontLoader }, { TextGeometry }, { RoomEnvironment }] = await Promise.all([
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/loaders/FontLoader.js'),
    import('three/addons/geometries/TextGeometry.js'),
    import('three/addons/environments/RoomEnvironment.js'),
  ]);
  const datosFuente = await fetch(urlFuente).then((r) => { if (!r.ok) throw new Error('fuente ' + r.status); return r.json(); });
  const fuente = new FontLoader().parse(datosFuente);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  lienzo.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camara.position.set(0, 0.35, 6.4);

  const sol = new THREE.DirectionalLight(0xfff3dd, 2.2);
  sol.position.set(3, 6, 4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.camera.near = 1; sol.shadow.camera.far = 20;
  sol.shadow.camera.left = -3; sol.shadow.camera.right = 3; sol.shadow.camera.top = 3; sol.shadow.camera.bottom = -3;
  sol.shadow.radius = 6;
  escena.add(sol);
  escena.add(new THREE.HemisphereLight(0xf4f7ee, 0xb7c6ad, 0.5));

  const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.14 }));
  piso.rotation.x = -Math.PI / 2;
  piso.position.y = -1.35;
  piso.receiveShadow = true;
  escena.add(piso);

  // Las capas de la impresión 3D, como relieve muy suave.
  const tela = document.createElement('canvas');
  tela.width = 4; tela.height = 64;
  const ctx = tela.getContext('2d');
  for (let i = 0; i < 64; i++) {
    const v = 128 + Math.round(Math.sin((i / 64) * Math.PI * 2 * 4) * 70);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, i, 4, 1);
  }
  const capas = new THREE.CanvasTexture(tela);
  capas.wrapS = capas.wrapT = THREE.RepeatWrapping;
  capas.repeat.set(1, 7);

  const matPla = new THREE.MeshStandardMaterial({ color: 0x2e6b45, roughness: 0.72, metalness: 0, bumpMap: capas, bumpScale: 0.4, envMapIntensity: 0.7 });
  const matOro = new THREE.MeshStandardMaterial({ color: 0xd4ad5a, roughness: 0.22, metalness: 1, envMapIntensity: 1.2 });

  // Pivote arriba: el charm cuelga de la argolla y se mece.
  const pivote = new THREE.Group();
  pivote.position.y = 1.25;
  escena.add(pivote);
  const charm = new THREE.Group();
  pivote.add(charm);

  const controles = new OrbitControls(camara, renderer.domElement);
  controles.enableDamping = true;
  controles.enableZoom = false;
  controles.enablePan = false;
  controles.minPolarAngle = Math.PI * 0.28;
  controles.maxPolarAngle = Math.PI * 0.58;
  controles.autoRotate = !reducido;
  controles.autoRotateSpeed = 1.6;
  controles.target.set(0, 0, 0);

  const rayo = new THREE.Raycaster();
  let piezas = [];
  let escala = 1;

  function armar(letra) {
    piezas.forEach((m) => { charm.remove(m); m.geometry.dispose(); });
    piezas = [];

    const geo = new TextGeometry(letra, {
      font: fuente, size: 1.5, height: 0.34, depth: 0.34, curveSegments: 12,
      bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 5,
    });
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
    geo.computeBoundingBox();
    const caja = geo.boundingBox;
    const cuerpo = new THREE.Mesh(geo, matPla);
    cuerpo.castShadow = true;
    charm.add(cuerpo);
    piezas.push(cuerpo);
    cuerpo.updateMatrixWorld(true);

    // El ojal va donde la letra tiene material arriba, lo más cerca del centro posible
    // (en la «L» el centro de arriba está vacío; en la «A» es la punta).
    const alto = caja.max.y - caja.min.y;
    let mejor = null;
    const muestras = 40;
    for (let i = 0; i <= muestras; i++) {
      const xs = caja.min.x + (caja.max.x - caja.min.x) * (i / muestras);
      rayo.set(new THREE.Vector3(xs, caja.max.y + 1, 0), new THREE.Vector3(0, -1, 0));
      const hit = rayo.intersectObject(cuerpo, false)[0];
      if (!hit) continue;
      if (hit.point.y < caja.max.y - alto * 0.16) continue;
      const d = Math.abs(xs);
      if (!mejor || d < mejor.d - 0.02 || (Math.abs(d - mejor.d) <= 0.02 && hit.point.y > mejor.y)) mejor = { x: xs, y: hit.point.y, d };
    }
    if (!mejor) mejor = { x: 0, y: caja.max.y };

    // Si bajo el ojal hay una parte suelta (la tilde de la «Ñ»), un puente la une al
    // resto: una pieza real no puede tener partes flotando.
    const sonda = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    sonda.updateMatrixWorld(true);
    rayo.set(new THREE.Vector3(mejor.x, caja.max.y + 1, 0), new THREE.Vector3(0, -1, 0));
    const ys = [];
    rayo.intersectObject(sonda, false).forEach((h) => {
      if (!ys.length || Math.abs(ys[ys.length - 1] - h.point.y) > 0.005) ys.push(h.point.y);
    });
    sonda.material.dispose();
    if (ys.length >= 3 && ys[1] - ys[2] > 0.01) {
      const largo = ys[1] - ys[2] + 0.08;
      const puente = new THREE.Mesh(new THREE.BoxGeometry(0.16, largo, (caja.max.z - caja.min.z) * 0.72), matPla);
      puente.position.set(mejor.x, (ys[1] + ys[2]) / 2, 0);
      puente.castShadow = true;
      charm.add(puente);
      piezas.push(puente);
    }

    const ojal = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 18, 44), matPla);
    ojal.position.set(mejor.x, mejor.y + 0.1, 0);
    ojal.castShadow = true;
    charm.add(ojal);
    piezas.push(ojal);

    const argolla = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 18, 56), matOro);
    argolla.rotation.y = Math.PI / 2;
    argolla.position.set(mejor.x, mejor.y + 0.33, 0);
    argolla.castShadow = true;
    charm.add(argolla);
    piezas.push(argolla);

    // Que la argolla quede en el pivote: el charm cuelga desde ahí.
    charm.position.set(-mejor.x, -(mejor.y + 0.5), 0);
    escala = 0.82;
  }

  // Color con transición
  const colorDestino = new THREE.Color(0x2e6b45);
  function ponerColor(hex) { colorDestino.set(hex); }
  function ponerAcabado(tipo) {
    matPla.roughness = tipo === 'satinado' ? 0.34 : 0.72;
    matPla.envMapIntensity = tipo === 'satinado' ? 1.1 : 0.7;
  }

  // Controles de la página
  const botonesLetra = raiz.querySelectorAll('[data-letra]');
  const libre = raiz.querySelector('.letra-libre');
  const PERMITIDAS = /^[A-ZÑ0-9&]$/;
  function elegirLetra(letra, desde) {
    armar(letra);
    botonesLetra.forEach((b) => b.setAttribute('aria-pressed', String(b === desde)));
    if (desde && libre) libre.value = '';
  }
  botonesLetra.forEach((b) => b.addEventListener('click', () => elegirLetra(b.getAttribute('data-letra'), b)));
  if (libre) {
    libre.addEventListener('input', () => {
      const v = (libre.value || '').toUpperCase().slice(-1);
      libre.value = v;
      if (PERMITIDAS.test(v)) elegirLetra(v, null);
    });
  }
  const nombreColor = raiz.querySelector('.color-nombre');
  raiz.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => {
    ponerColor(b.getAttribute('data-color'));
    raiz.querySelectorAll('[data-color]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    if (nombreColor) nombreColor.textContent = b.getAttribute('data-nombre');
  }));
  raiz.querySelectorAll('[data-acabado]').forEach((b) => b.addEventListener('click', () => {
    ponerAcabado(b.getAttribute('data-acabado'));
    raiz.querySelectorAll('[data-acabado]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  }));

  const inicial = raiz.querySelector('[data-letra][aria-pressed="true"]');
  armar(inicial ? inicial.getAttribute('data-letra') : 'B');

  // Tamaño
  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.fov = w / h < 0.95 ? 36 : 30;
    camara.updateProjectionMatrix();
  }
  medir();
  if ('ResizeObserver' in window) new ResizeObserver(medir).observe(lienzo);
  else window.addEventListener('resize', medir);

  // Solo dibuja mientras se ve.
  let visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) bucle(); }).observe(lienzo);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) bucle(); });

  const reloj = new THREE.Clock();
  let corriendo = false;
  let primera = true;
  function bucle() {
    if (corriendo) return;
    corriendo = true;
    const cuadro = () => {
      if (!visible || document.hidden) { corriendo = false; return; }
      const t = reloj.getElapsedTime();
      if (!reducido) {
        pivote.rotation.z = Math.sin(t * 1.1) * 0.05;
        pivote.rotation.x = Math.sin(t * 0.8) * 0.03;
      }
      escala += (1 - escala) * 0.12;
      charm.scale.setScalar(escala);
      matPla.color.lerp(colorDestino, 0.12);
      controles.update();
      renderer.render(escena, camara);
      if (primera) { primera = false; lienzo.classList.add('listo'); }
      requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
  }
  bucle();
}
