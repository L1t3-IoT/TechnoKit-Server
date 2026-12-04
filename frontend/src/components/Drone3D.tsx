import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

type PartSpec = {
  key: string;
  num: number;
  title: string;
  sub: string;
  to: string;
  offsetY: number;
  side: 'left' | 'right';
  topPct: number;
  anchorBias?: [number, number, number];
};

const PARTS: PartSpec[] = [
  {
    key: 'Motor_Rotor',
    num: 1,
    title: 'Пропелери',
    sub: 'Тяга та баланс',
    to: '/catalog?category=props',
    offsetY: 0.95,
    side: 'right',
    topPct: 16,
    anchorBias: [0.35, 0, -0.25],
  },
  {
    key: 'Controller_Top',
    num: 2,
    title: 'Польотний контролер',
    sub: 'Мозок і верхня дека',
    to: '/catalog?category=flight-controllers',
    offsetY: 0.52,
    side: 'left',
    topPct: 20,
  },
  {
    key: 'Motor_Top',
    num: 3,
    title: 'Мотори',
    sub: 'Безколекторні 4×',
    to: '/catalog?category=motors',
    offsetY: 0.22,
    side: 'right',
    topPct: 48,
    anchorBias: [0.38, 0, 0.25],
  },
  {
    key: 'Frame_Top',
    num: 4,
    title: 'Рама',
    sub: 'Карбоновий каркас',
    to: '/catalog?category=frames',
    offsetY: 0,
    side: 'left',
    topPct: 62,
  },
  {
    key: 'Electronics',
    num: 5,
    title: 'Електроніка / ESC',
    sub: 'Регулятори й живлення',
    to: '/catalog?category=esc',
    offsetY: -0.46,
    side: 'right',
    topPct: 78,
  },
];

type Anchor2D = { x: number; y: number; visible: boolean };

export default function Drone3D() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [explode, setExplode] = useState(1);
  const explodeRef = useRef(1);
  const [hovered, setHovered] = useState<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [anchors, setAnchors] = useState<Record<string, Anchor2D>>({});
  const [stageSize, setStageSize] = useState({ w: 744, h: 480 });

  useEffect(() => { explodeRef.current = explode; }, [explode]);
  useEffect(() => { hoveredRef.current = hovered; }, [hovered]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, stage.clientWidth / Math.max(1, stage.clientHeight), 0.1, 100);
    camera.position.set(2.9, 1.85, 3.25);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.62;

    const stopAuto = () => { controls.autoRotate = false; };
    controls.addEventListener('start', stopAuto);

    // Студійне освітлення під темний/світлий інтерфейс
    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.6);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfbbf24, 0.7);
    fillLight.position.set(0, -4, 3);
    scene.add(fillLight);

    const resize = () => {
      const w = stage.clientWidth;
      const h = Math.max(360, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      setStageSize({ w, h });
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    type TrackedPart = {
      spec: PartSpec;
      node: THREE.Object3D;
      basePos: THREE.Vector3;
      localUp: THREE.Vector3;
      localCenter: THREE.Vector3;
      meshes: THREE.Mesh[];
    };
    const tracked: TrackedPart[] = [];
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    let currentExplode = 0; // Починаємо зібраним і плавно розбираємо при завантаженні
    let disposed = false;

    const loader = new GLTFLoader();
    loader.load(
      '/models/fpv_drone.glb',
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.75 / maxDim;

        root.scale.setScalar(scale);
        root.position.sub(center.multiplyScalar(scale));
        modelGroup.add(root);
        modelGroup.updateMatrixWorld(true);

        const worldUp = new THREE.Vector3(0, 1, 0);
        for (const spec of PARTS) {
          const node = root.getObjectByName(spec.key);
          if (!node) continue;

          const basePos = node.position.clone();
          const parentMat = new THREE.Matrix4();
          if (node.parent) parentMat.copy(node.parent.matrixWorld);
          const invParent = parentMat.clone().invert();
          // Переводимо світовий вектор (0, 1, 0) у локальний простір батьківського вузла
          const originWorld = new THREE.Vector3(0, 0, 0).applyMatrix4(parentMat);
          const upWorld = worldUp.clone().applyMatrix4(parentMat);
          void originWorld;
          void upWorld;

          const p0 = new THREE.Vector3(0, 0, 0).applyMatrix4(invParent);
          const p1 = worldUp.clone().applyMatrix4(invParent);
          const localUp = p1.sub(p0);

          const nodeBox = new THREE.Box3().setFromObject(node);
          const worldCenter = nodeBox.getCenter(new THREE.Vector3());
          const nodeSize = nodeBox.getSize(new THREE.Vector3());
          if (spec.anchorBias) {
            worldCenter.x += spec.anchorBias[0] * nodeSize.x;
            worldCenter.y += spec.anchorBias[1] * nodeSize.y;
            worldCenter.z += spec.anchorBias[2] * nodeSize.z;
          }
          node.updateMatrixWorld(true);
          const localCenter = node.worldToLocal(worldCenter.clone());

          const meshes: THREE.Mesh[] = [];
          node.traverse((ch) => {
            if ((ch as THREE.Mesh).isMesh) {
              const m = ch as THREE.Mesh;
              if (m.material) m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
              meshes.push(m);
            }
          });

          tracked.push({ spec, node, basePos, localUp, localCenter, meshes });
        }

        setLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) setLoadError(true);
      },
    );

    let raf = 0;
    let frame = 0;
    const projVec = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      currentExplode += (explodeRef.current - currentExplode) * 0.085;

      for (const item of tracked) {
        item.node.position.copy(item.basePos).addScaledVector(item.localUp, item.spec.offsetY * currentExplode);

        const isHov = hoveredRef.current === item.spec.key;
        for (const m of item.meshes) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if ('emissive' in mat && mat instanceof THREE.MeshStandardMaterial) {
              mat.emissive.setHex(isHov ? 0x1d4ed8 : 0x000000);
              mat.emissiveIntensity = isHov ? 0.55 : 0;
            }
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Проєктуємо 3D-центри компонентів у 2D кожні 2 кадри для плавних виносок без зайвого ре-рендеру
      frame++;
      if (tracked.length && (frame % 2 === 0 || Math.abs(explodeRef.current - currentExplode) > 0.01)) {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const next: Record<string, Anchor2D> = {};
        for (const item of tracked) {
          item.node.updateMatrixWorld(true);
          projVec.copy(item.localCenter).applyMatrix4(item.node.matrixWorld).project(camera);
          next[item.spec.key] = {
            x: (projVec.x * 0.5 + 0.5) * w,
            y: (-projVec.y * 0.5 + 0.5) * h,
            visible: projVec.z < 1,
          };
        }
        setAnchors(next);
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.removeEventListener('start', stopAuto);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const isExploded = explode > 0.5;

  return (
    <div className="anatomy">
      <div className="drone3d__stage" ref={stageRef}>
        <canvas ref={canvasRef} className="drone3d__canvas" />

        {!loaded && !loadError && (
          <div className="drone3d__loading">
            <span className="muted">Завантаження 3D-моделі…</span>
          </div>
        )}
        {loadError && (
          <img src="/images/drone-exploded.jpg" alt="Розібраний FPV-дрон" className="drone3d__fallback" />
        )}

        {/* Динамічні SVG-виноски від карток до 3D-вузлів */}
        {loaded && (
          <svg className="drone3d__leaders" viewBox={`0 0 ${stageSize.w} ${stageSize.h}`} aria-hidden="true">
            {PARTS.map((p) => {
              const a = anchors[p.key];
              if (!a || !a.visible) return null;
              const startX = p.side === 'left' ? 196 : stageSize.w - 196;
              const startY = (p.topPct / 100) * stageSize.h + 22;
              const elbowX = p.side === 'left' ? startX + 36 : startX - 36;
              const isHov = hovered === p.key;
              return (
                <g key={p.key} className={`drone3d__leader${isHov ? ' is-active' : ''}`}>
                  <polyline points={`${startX},${startY} ${elbowX},${startY} ${a.x},${a.y}`} fill="none" />
                  <circle cx={a.x} cy={a.y} r={isHov ? 5 : 3.5} />
                </g>
              );
            })}
          </svg>
        )}

        {/* Картки-теги компонентів */}
        {loaded && PARTS.map((p) => (
          <Link
            key={p.key}
            to={p.to}
            className={`drone3d__tag drone3d__tag--${p.side}${hovered === p.key ? ' is-active' : ''}`}
            style={{ top: `${p.topPct}%` }}
            onMouseEnter={() => setHovered(p.key)}
            onMouseLeave={() => setHovered(null)}
          >
            <b>{p.num}</b>
            <div>
              <span>{p.title}</span>
              <small>{p.sub}</small>
            </div>
          </Link>
        ))}

        {/* Панель керування розбором */}
        <div className="drone3d__ctrl">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => setExplode(isExploded ? 0 : 1)}
          >
            {isExploded ? 'Зібрати' : 'Розібрати'}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            aria-label="Ступінь розбору 3D-дрона"
          />
        </div>
      </div>

      <p className="muted">
        Інтерактивна 3D-модель: обертайте мишкою, розбирайте на компоненти та натискайте на деталі, щоб перейти в каталог.
      </p>
    </div>
  );
}
