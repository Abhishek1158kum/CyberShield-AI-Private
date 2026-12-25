import * as T from "three";
export function mount(canvas, busy) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 1, 0.1, 50),
    body = new T.Group();
  camera.position.z = 5;
  scene.add(body, new T.HemisphereLight(0xcafffc, 0x147699, 1.7));
  const key = new T.DirectionalLight(0xffffff, 3.5);
  key.position.set(-2, 4, 3);
  scene.add(key);
  function mesh(geo, mat, parent = body) {
    const obj = new T.Mesh(geo, mat);
    parent.add(obj);
    return obj;
  }
  const shape = new T.Shape();
  shape.moveTo(0, 1.03);
  shape.quadraticCurveTo(0.4, 0.78, 0.86, 0.7);
  shape.bezierCurveTo(0.88, -0.35, 0.68, -0.7, 0, -1.07);
  shape.bezierCurveTo(-0.68, -0.7, -0.88, -0.35, -0.86, 0.7);
  shape.quadraticCurveTo(-0.4, 0.78, 0, 1.03);
  const surface = new T.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelThickness: 0.044,
    bevelSize: 0.04,
    bevelSegments: 4,
  });
  const rim = new T.MeshStandardMaterial({
    color: 0x52ffe0,
    metalness: 0.54,
    roughness: 0.27,
  });
  mesh(surface, rim);
  const face = mesh(
    surface,
    new T.MeshStandardMaterial({
      color: 0x075260,
      roughness: 0.31,
      metalness: 0.35,
    }),
  );
  face.scale.set(0.9, 0.9, 1);
  face.position.z = 0.055;
  const light = new T.MeshBasicMaterial({ color: 0xa4ffec });
  const check = new T.CurvePath();
  const points = [
    [-0.39, 0.02],
    [-0.1, -0.24],
    [0.42, 0.31],
  ].map(([x, y]) => new T.Vector3(x, y, 0.27));
  for (let i = 1; i < 3; i++)
    check.add(new T.LineCurve3(points[i - 1], points[i]));
  mesh(new T.TubeGeometry(check, 48, 0.066, 10, false), light);
  for (const point of points)
    mesh(new T.SphereGeometry(0.066, 12, 10), light).position.copy(point);
  const orbits = [1.53, 1.89, 2.23].map((r, i) => {
    const ring = mesh(
      new T.TorusGeometry(r, 0.006, 6, 110),
      new T.MeshBasicMaterial({
        color: 0x54e9ce,
        transparent: true,
        opacity: 0.4,
      }),
      scene,
    );
    ring.rotation.order = "ZXY";
    ring.rotation.x = 1.27;
    ring.rotation.z = (i - 1) * 0.35;
    const dot = mesh(new T.SphereGeometry(0.04, 10, 10), light, ring);
    dot.position.x = r;
    return ring;
  });
  let x = 0,
    y = 0,
    t = 0,
    last = 0;
  const hero = canvas.parentElement;
  function move(e) {
    const r = hero.getBoundingClientRect();
    x = (e.clientX - r.left) / r.width - 0.5;
    y = (e.clientY - r.top) / r.height - 0.5;
  }
  function reset() {
    x = y = 0;
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 5 / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
  }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  resize();
  function draw(now) {
    if (now - last < 32) return;
    t += Math.min(now - last, 70) * 0.001 * (busy.current ? 2.5 : 1);
    last = now;
    body.rotation.y += (0.24 * Math.sin(t) + x * 0.95 - body.rotation.y) * 0.1;
    body.rotation.x += (y * 0.65 - body.rotation.x) * 0.1;
    body.position.y = 0.04 * Math.sin(1.6 * t);
    orbits.forEach(
      (o, i) => (o.rotation.z = 0.22 * Math.sin(t * 0.36 + i) + (i - 1) * 0.34),
    );
    orbits.forEach((o, i) => {
      const a = t * (0.7 + i * 0.15) + i * 2,
        r = o.geometry.parameters.radius;
      o.children[0].position.set(r * Math.cos(a), r * Math.sin(a), 0);
    });
    renderer.render(scene, camera);
  }
  const visible = new IntersectionObserver(([e]) =>
    renderer.setAnimationLoop(e.isIntersecting ? draw : null),
  );
  visible.observe(canvas);
  hero.addEventListener("pointermove", move);
  hero.addEventListener("pointerleave", reset);
  return () => {
    size.disconnect();
    visible.disconnect();
    renderer.setAnimationLoop(null);
    hero.removeEventListener("pointermove", move);
    hero.removeEventListener("pointerleave", reset);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
  };
}
