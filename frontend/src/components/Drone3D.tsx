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
  offset: [number, number, number];
  side: 'left' | 'right';
  topPct: number;
};

const PARTS: PartSpec[] = [
  {
    key: 'Motor_Top',
    num: 1,
    title: 'Пропелери',
    sub: 'Тяга та баланс 4×',
    to: '/catalog?category=props',
    offset: [0, 0.84, 0],
    side: 'right',
    topPct: 14,
  },
  {
    key: 'Battery_Pack',
    num: 2,
    title: 'Акумулятор',
    sub: 'LiPo 4S / 6S живлення',
    to: '/catalog?category=batteries',
    offset: [0, 0.72, 0],
    side: 'left',
    topPct: 15,
  },
  {
    key: 'FPV_Camera',
    num: 3,
    title: 'FPV-камера',
    sub: 'Оптика та сенсор',
    to: '/catalog?category=cameras',
    offset: [0, 0.2, 0.68],
    side: 'left',
    topPct: 34,
  },
  {
    key: 'VTX_Antennas',
    num: 4,
    title: 'Антени VTX',
    sub: '5.8 GHz RHCP',
    to: '/catalog?category=antennas',
    offset: [0, 0.44, -0.68],
    side: 'right',
    topPct: 32,
  },
  {
    key: 'Controller_Top',
    num: 5,
    title: 'Польотний контролер',
    sub: 'F405 / F7 + гіроскоп',
    to: '/catalog?category=flight-controllers',
    offset: [0, 0.46, 0],
    side: 'left',
    topPct: 54,
  },
  {
    key: 'Motor_Rotor',
    num: 6,
    title: 'Мотори',
    sub: 'Безколекторні 4×',
    to: '/catalog?category=motors',
    offset: [0, 0.22, 0],
    side: 'right',
    topPct: 52,
  },
  {
    key: 'Frame_Top',
    num: 7,
    title: 'Карбонова рама',
    sub: '3K каркас + промені',
    to: '/catalog?category=frames',
    offset: [0, 0, 0],
    side: 'left',
    topPct: 74,
  },
  {
    key: 'Electronics',
    num: 8,
    title: 'ESC / Стек',
    sub: 'Регулятор 4-in-1',
    to: '/catalog?category=esc',
    offset: [0, -0.44, 0],
    side: 'right',
    topPct: 71,
  },
  {
    key: 'VTX_Module',
    num: 9,
    title: 'Приймач / VTX',
    sub: 'ELRS та відеопередавач',
    to: '/catalog?category=vtx',
    offset: [0, -0.24, -0.52],
    side: 'right',
    topPct: 87,
  },
];

type CompInfo = {
  root: number;
  min: [number, number, number];
  max: [number, number, number];
  cx: number;
  cy: number;
  cz: number;
  sx: number;
  sy: number;
  sz: number;
  tris: number;
};

function analyzeMeshComponents(mesh: THREE.Mesh) {
  const geom = mesh.geometry as THREE.BufferGeometry;
  const posAttr = geom.getAttribute('position');
  const indexAttr = geom.getIndex();
  if (!posAttr || !indexAttr) return null;

  const vCount = posAttr.count;
  const idx = indexAttr.array;

  const keyMap = new Map<string, number>();
  const vGroup = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) {
    const k = `${Math.round(posAttr.getX(i) * 1000)}_${Math.round(posAttr.getY(i) * 1000)}_${Math.round(posAttr.getZ(i) * 1000)}`;
    let id = keyMap.get(k);
    if (id === undefined) {
      id = keyMap.size;
      keyMap.set(k, id);
    }
    vGroup[i] = id;
  }

  const n = keyMap.size;
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (x: number) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let i = 0; i < idx.length; i += 3) {
    union(vGroup[idx[i]], vGroup[idx[i + 1]]);
    union(vGroup[idx[i + 1]], vGroup[idx[i + 2]]);
  }

  const comps = new Map<number, CompInfo>();
  for (let i = 0; i < idx.length; i += 3) {
    const root = find(vGroup[idx[i]]);
    let c = comps.get(root);
    if (!c) {
      c = {
        root,
        min: [1e9, 1e9, 1e9],
        max: [-1e9, -1e9, -1e9],
        cx: 0,
        cy: 0,
        cz: 0,
        sx: 0,
        sy: 0,
        sz: 0,
        tris: 0,
      };
      comps.set(root, c);
    }
    c.tris++;
    for (let j = 0; j < 3; j++) {
      const vi = idx[i + j];
      const x = posAttr.getX(vi);
      const y = posAttr.getY(vi);
      const z = posAttr.getZ(vi);
      if (x < c.min[0]) c.min[0] = x;
      if (x > c.max[0]) c.max[0] = x;
      if (y < c.min[1]) c.min[1] = y;
      if (y > c.max[1]) c.max[1] = y;
      if (z < c.min[2]) c.min[2] = z;
      if (z > c.max[2]) c.max[2] = z;
    }
  }

  for (const c of comps.values()) {
    c.cx = (c.min[0] + c.max[0]) / 2;
    c.cy = (c.min[1] + c.max[1]) / 2;
    c.cz = (c.min[2] + c.max[2]) / 2;
    c.sx = c.max[0] - c.min[0];
    c.sy = c.max[1] - c.min[1];
    c.sz = c.max[2] - c.min[2];
  }

  return { geom, idx, vGroup, find, comps };
}

/**
 * Обчислює точний локальний центр деталі виключно по активних індексах трикутників,
 * а не по всьому vertex-буферу. Для множинних деталей (мотори, пропелери, антени)
 * обирає центр конкретного репрезентативного елемента, щоб лінія вела строго в нього.
 */
function computeAccurateLocalAnchor(node: THREE.Object3D, key: string): THREE.Vector3 {
  node.updateMatrixWorld(true);
  const invNode = node.matrixWorld.clone().invert();
  const v = new THREE.Vector3();

  // Для пропелерів (4 pivot-групи) беремо центр першого правого пропелера
  if (key === 'Motor_Top') {
    const pivots = node.children.filter((ch) => ch.name === 'Prop_Pivot');
    if (pivots.length) {
      // Беремо найправіший/найближчий до правої сторони екрана пропелер
      const target = pivots.reduce((best, cur) => (cur.position.x > best.position.x ? cur : best), pivots[0]);
      target.updateMatrixWorld(true);
      v.set(0, 0, 0).applyMatrix4(target.matrixWorld).applyMatrix4(invNode);
      return v;
    }
  }

  const pts: THREE.Vector3[] = [];
  node.traverse((ch) => {
    if (!(ch as THREE.Mesh).isMesh) return;
    const m = ch as THREE.Mesh;
    const geom = m.geometry as THREE.BufferGeometry;
    const pos = geom.getAttribute('position');
    const idx = geom.getIndex();
    if (!pos) return;

    m.updateMatrixWorld(true);
    const toLocal = m.matrixWorld.clone().premultiply(invNode);

    if (key === 'Motor_Rotor' || key === 'VTX_Antennas') {
      const analysis = analyzeMeshComponents(m);
      if (analysis && analysis.comps.size > 0) {
        // Обираємо компонент, що відповідає одному конкретному мотору чи антені
        const list = [...analysis.comps.values()];
        const chosen = list.reduce((best, cur) => {
          if (key === 'Motor_Rotor') return cur.cx > best.cx ? cur : best;
          return cur.cx > best.cx ? cur : best;
        }, list[0]);
        v.set(chosen.cx, chosen.cy, chosen.cz).applyMatrix4(toLocal);
        pts.push(v.clone());
        return;
      }
    }

    if (idx) {
      const step = Math.max(1, Math.floor(idx.count / 900));
      for (let i = 0; i < idx.count; i += step) {
        const vi = idx.getX(i);
        pts.push(new THREE.Vector3(pos.getX(vi), pos.getY(vi), pos.getZ(vi)).applyMatrix4(toLocal));
      }
    } else {
      for (let i = 0; i < pos.count; i++) {
        pts.push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(toLocal));
      }
    }
  });

  if (!pts.length) return new THREE.Vector3(0, 0, 0);
  const box = new THREE.Box3().setFromPoints(pts);
  return box.getCenter(new THREE.Vector3());
}

function buildSubPartGroup(
  sourceNode: THREE.Object3D,
  sourceMesh: THREE.Mesh,
  geom: THREE.BufferGeometry,
  indices: number[],
  name: string,
): THREE.Group | null {
  if (!indices.length) return null;
  const subGeom = geom.clone();
  subGeom.setIndex(indices);
  subGeom.computeBoundingBox();
  subGeom.computeBoundingSphere();

  const subMesh = new THREE.Mesh(subGeom, sourceMesh.material);
  subMesh.name = name;

  const group = new THREE.Group();
  group.name = name;
  group.position.copy(sourceNode.position);
  group.quaternion.copy(sourceNode.quaternion);
  group.scale.copy(sourceNode.scale);
  group.add(subMesh);

  if (sourceNode.parent) sourceNode.parent.add(group);
  return group;
}

function splitElectronicsParts(electronicsNode: THREE.Object3D) {
  let targetMesh: THREE.Mesh | null = null;
  electronicsNode.traverse((ch) => {
    if (!targetMesh && (ch as THREE.Mesh).isMesh) targetMesh = ch as THREE.Mesh;
  });
  if (!targetMesh) return {};

  const mesh = targetMesh as THREE.Mesh;
  const analysis = analyzeMeshComponents(mesh);
  if (!analysis) return {};
  const { geom, idx, vGroup, find, comps } = analysis;

  const batRoots = new Set<number>();
  const camRoots = new Set<number>();
  const antRoots = new Set<number>();
  const vtxRoots = new Set<number>();

  for (const [root, c] of comps) {
    if (Math.abs(c.cx) < 0.12 && Math.abs(c.cy) < 0.12 && Math.abs(c.cz) < 0.12 && c.sy > 0.7 && c.sx < 0.5 && c.sz > 0.2) {
      batRoots.add(root);
    } else if (c.cy > 0.8 && Math.abs(c.cx) < 0.35) {
      camRoots.add(root);
    } else if (c.cy < -1.0 && c.cz > -0.15) {
      antRoots.add(root);
    } else if (c.cy < -0.55 && c.cz <= -0.15 && Math.abs(c.cx) < 0.45) {
      vtxRoots.add(root);
    }
  }

  const batIdx: number[] = [];
  const camIdx: number[] = [];
  const antIdx: number[] = [];
  const vtxIdx: number[] = [];
  const restIdx: number[] = [];

  for (let i = 0; i < idx.length; i += 3) {
    const r = find(vGroup[idx[i]]);
    const target = batRoots.has(r)
      ? batIdx
      : camRoots.has(r)
      ? camIdx
      : antRoots.has(r)
      ? antIdx
      : vtxRoots.has(r)
      ? vtxIdx
      : restIdx;
    target.push(idx[i], idx[i + 1], idx[i + 2]);
  }

  geom.setIndex(restIdx);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  return {
    batteryNode: buildSubPartGroup(electronicsNode, mesh, geom, batIdx, 'Battery_Pack'),
    cameraNode: buildSubPartGroup(electronicsNode, mesh, geom, camIdx, 'FPV_Camera'),
    antennaNode: buildSubPartGroup(electronicsNode, mesh, geom, antIdx, 'VTX_Antennas'),
    vtxNode: buildSubPartGroup(electronicsNode, mesh, geom, vtxIdx, 'VTX_Module'),
  };
}

function extractSpinningProps(motorTopNode: THREE.Object3D): { pivot: THREE.Group; dir: number }[] {
  let targetMesh: THREE.Mesh | null = null;
  motorTopNode.traverse((ch) => {
    if (!targetMesh && (ch as THREE.Mesh).isMesh) targetMesh = ch as THREE.Mesh;
  });
  if (!targetMesh) return [];

  const mesh = targetMesh as THREE.Mesh;
  const analysis = analyzeMeshComponents(mesh);
  if (!analysis) return [];
  const { geom, idx, vGroup, find, comps } = analysis;

  const propComps = [...comps.values()].filter((c) => c.sx > 1.0 && c.sy > 1.0);
  if (propComps.length !== 4) return [];

  const nuts = [...comps.values()].filter((c) => c.cz > 0.2 && c.sx < 0.2);

  const pivots: { pivot: THREE.Group; dir: number }[] = [];
  const restIdx: number[] = [];
  const buckets = new Map<number, number[]>();
  for (const p of propComps) buckets.set(p.root, []);

  const nutOwner = new Map<number, number>();
  for (const nut of nuts) {
    let bestRoot = propComps[0].root;
    let bestDist = 1e9;
    for (const p of propComps) {
      const d = Math.hypot(p.cx - nut.cx, p.cy - nut.cy);
      if (d < bestDist) {
        bestDist = d;
        bestRoot = p.root;
      }
    }
    nutOwner.set(nut.root, bestRoot);
  }

  for (let i = 0; i < idx.length; i += 3) {
    const r = find(vGroup[idx[i]]);
    const owner = buckets.has(r) ? r : nutOwner.get(r);
    if (owner !== undefined) {
      buckets.get(owner)!.push(idx[i], idx[i + 1], idx[i + 2]);
    } else {
      restIdx.push(idx[i], idx[i + 1], idx[i + 2]);
    }
  }

  geom.setIndex(restIdx);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  for (const p of propComps) {
    const indices = buckets.get(p.root)!;
    if (!indices.length) continue;

    const matchedNut = nuts.find((n) => nutOwner.get(n.root) === p.root);
    const pivotX = matchedNut ? matchedNut.cx : p.cx;
    const pivotY = matchedNut ? matchedNut.cy : p.cy;

    const pGeom = geom.clone();
    pGeom.setIndex(indices);
    pGeom.translate(-pivotX, -pivotY, 0);
    pGeom.computeBoundingBox();
    pGeom.computeBoundingSphere();

    const pMesh = new THREE.Mesh(pGeom, mesh.material);
    const pivot = new THREE.Group();
    pivot.name = 'Prop_Pivot';
    pivot.position.set(pivotX, pivotY, 0);
    pivot.add(pMesh);
    motorTopNode.add(pivot);

    const dir = (pivotX > 1.5 ? 1 : -1) * (pivotY > -1.5 ? 1 : -1);
    pivots.push({ pivot, dir });
  }

  return pivots;
}

type WireSpec = {
  from: THREE.Object3D;
  to: THREE.Object3D;
  fromLocal: THREE.Vector3;
  toLocal: THREE.Vector3;
  color: number;
  radius: number;
  arcY: number;
};

/**
 * Створює 3D-проводку (XT60, ESC↔FC шлейф, Камера, VTX/RX, 4 мотори) з динамічним оновленням кривих.
 */
function createDynamicWiringHarness(
  modelGroup: THREE.Group,
  nodeAnchors: Record<string, { node: THREE.Object3D; localCenter: THREE.Vector3 }>,
  motorNode: THREE.Object3D | null | undefined,
) {
  const wiringGroup = new THREE.Group();
  wiringGroup.visible = false;
  modelGroup.add(wiringGroup);

  const specs: WireSpec[] = [];
  const esc = nodeAnchors['Electronics'];
  const fc = nodeAnchors['Controller_Top'];
  const bat = nodeAnchors['Battery_Pack'];
  const cam = nodeAnchors['FPV_Camera'];
  const vtx = nodeAnchors['VTX_Module'];
  const ant = nodeAnchors['VTX_Antennas'];

  if (bat && esc) {
    specs.push({ from: bat.node, to: esc.node, fromLocal: bat.localCenter.clone(), toLocal: esc.localCenter.clone(), color: 0xef4444, radius: 0.016, arcY: 0.06 });
  }
  if (esc && fc) {
    specs.push({ from: esc.node, to: fc.node, fromLocal: esc.localCenter.clone(), toLocal: fc.localCenter.clone(), color: 0x38bdf8, radius: 0.014, arcY: 0.02 });
  }
  if (cam && fc) {
    specs.push({ from: cam.node, to: fc.node, fromLocal: cam.localCenter.clone(), toLocal: fc.localCenter.clone(), color: 0xf59e0b, radius: 0.011, arcY: 0.05 });
  }
  if (fc && vtx) {
    specs.push({ from: fc.node, to: vtx.node, fromLocal: fc.localCenter.clone(), toLocal: vtx.localCenter.clone(), color: 0x22c55e, radius: 0.011, arcY: 0.04 });
  }
  if (vtx && ant) {
    specs.push({ from: vtx.node, to: ant.node, fromLocal: vtx.localCenter.clone(), toLocal: ant.localCenter.clone(), color: 0xeab308, radius: 0.011, arcY: 0.03 });
  }

  // Підключаємо всі 4 мотори до ESC
  if (esc && motorNode) {
    let motorMesh: THREE.Mesh | null = null;
    motorNode.traverse((ch) => {
      if (!motorMesh && (ch as THREE.Mesh).isMesh) motorMesh = ch as THREE.Mesh;
    });
    if (motorMesh) {
      const analysis = analyzeMeshComponents(motorMesh);
      if (analysis) {
        // Беремо 4 найбільших компоненти моторів
        const tops = [...analysis.comps.values()]
          .sort((a, b) => b.tris - a.tris)
          .slice(0, 4);
        motorNode.updateMatrixWorld(true);
        const invModel = modelGroup.matrixWorld.clone().invert();
        const mToLocal = (motorMesh as THREE.Mesh).matrixWorld.clone().premultiply(invModel);
        const motorToNode = (motorMesh as THREE.Mesh).matrixWorld.clone().premultiply(motorNode.matrixWorld.clone().invert());
        void mToLocal;

        for (const c of tops) {
          const mCenter = new THREE.Vector3(c.cx, c.cy, c.cz).applyMatrix4(motorToNode);
          specs.push({
            from: esc.node,
            to: motorNode,
            fromLocal: esc.localCenter.clone(),
            toLocal: mCenter,
            color: 0xa855f7,
            radius: 0.011,
            arcY: -0.02,
          });
        }
      }
    }
  }

  const meshes: { mesh: THREE.Mesh; spec: WireSpec }[] = [];
  for (const s of specs) {
    const mat = new THREE.MeshStandardMaterial({
      color: s.color,
      emissive: s.color,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.1,
    });
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, 0.1, 0), new THREE.Vector3()]);
    const geom = new THREE.TubeGeometry(curve, 16, s.radius, 8, false);
    const mesh = new THREE.Mesh(geom, mat);
    wiringGroup.add(mesh);
    meshes.push({ mesh, spec: s });
  }

  const update = () => {
    if (!wiringGroup.visible) return;
    modelGroup.updateMatrixWorld(true);
    const invGroup = modelGroup.matrixWorld.clone().invert();

    for (const item of meshes) {
      const pStart = item.spec.fromLocal.clone().applyMatrix4(item.spec.from.matrixWorld).applyMatrix4(invGroup);
      const pEnd = item.spec.toLocal.clone().applyMatrix4(item.spec.to.matrixWorld).applyMatrix4(invGroup);
      const mid = pStart.clone().add(pEnd).multiplyScalar(0.5);
      mid.y += item.spec.arcY;
      const curve = new THREE.CatmullRomCurve3([pStart, mid, pEnd]);
      item.mesh.geometry.dispose();
      item.mesh.geometry = new THREE.TubeGeometry(curve, 16, item.spec.radius, 8, false);
    }
  };

  return { wiringGroup, update };
}

export default function Drone3D({ scrollProgress = 0 }: { scrollProgress?: number }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leaderSvgRef = useRef<SVGSVGElement | null>(null);
  const polyRefs = useRef<Record<string, SVGPolylineElement | null>>({});
  const dotRefs = useRef<Record<string, SVGCircleElement | null>>({});

  const [manualExplode, setManualExplode] = useState<number | null>(null);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [wiringMode, setWiringMode] = useState<boolean>(false);

  const scrollRef = useRef(scrollProgress);
  const manualRef = useRef<number | null>(null);
  const autoRotateRef = useRef<boolean>(true);
  const wiringRef = useRef<boolean>(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [stageSize, setStageSize] = useState({ w: 1200, h: 640 });

  useEffect(() => {
    scrollRef.current = scrollProgress;
    if (scrollProgress < 0.25 && manualExplode !== null) {
      setManualExplode(null);
    }
  }, [scrollProgress, manualExplode]);

  useEffect(() => { manualRef.current = manualExplode; }, [manualExplode]);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);
  useEffect(() => { wiringRef.current = wiringMode; }, [wiringMode]);
  useEffect(() => { hoveredRef.current = hovered; }, [hovered]);

  const effectiveExplode = manualExplode !== null
    ? manualExplode
    : Math.max(0, Math.min(1, (scrollProgress - 0.18) / 0.68));
  const showCallouts = loaded && effectiveExplode > 0.35;
  const showControls = loaded && scrollProgress >= 0.25;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, stage.clientWidth / Math.max(1, stage.clientHeight), 0.1, 100);
    camera.position.set(3.25, 1.95, 3.7);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = false; // Обертання робимо навколо осі самого дрона (modelGroup.rotation.y)
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI * 0.65;

    scene.add(new THREE.AmbientLight(0xffffff, 1.75));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 2.2);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xff6b26, 1.45);
    fillLight.position.set(1, -3, 3);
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
      localOffset: THREE.Vector3;
      localCenter: THREE.Vector3;
      meshes: THREE.Mesh[];
    };
    type MatMeta = { mat: THREE.Material; baseOpacity: number; baseTransparent: boolean; baseDepthWrite: boolean };

    const tracked: TrackedPart[] = [];
    const allBodyMats: MatMeta[] = [];
    let propPivots: { pivot: THREE.Group; dir: number }[] = [];
    let wiringSys: { wiringGroup: THREE.Group; update: () => void } | null = null;
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    let currentExplode = 0;
    let currentX = stage.clientWidth > 1000 ? 1.15 : 0;
    modelGroup.position.x = currentX;
    controls.target.set(currentX, 0, 0);
    camera.position.x += currentX;
    let disposed = false;

    const registerTracked = (spec: PartSpec, node: THREE.Object3D) => {
      node.updateMatrixWorld(true);
      const basePos = node.position.clone();
      const parentMat = new THREE.Matrix4();
      if (node.parent) parentMat.copy(node.parent.matrixWorld);
      const invParent = parentMat.clone().invert();

      const worldOffset = new THREE.Vector3(...spec.offset);
      const p0 = new THREE.Vector3(0, 0, 0).applyMatrix4(invParent);
      const p1 = worldOffset.applyMatrix4(invParent);
      const localOffset = p1.sub(p0);

      const localCenter = computeAccurateLocalAnchor(node, spec.key);

      const meshes: THREE.Mesh[] = [];
      node.traverse((ch) => {
        if ((ch as THREE.Mesh).isMesh) {
          const m = ch as THREE.Mesh;
          if (m.material) {
            m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              allBodyMats.push({
                mat,
                baseOpacity: mat.opacity,
                baseTransparent: mat.transparent,
                baseDepthWrite: mat.depthWrite,
              });
            }
          }
          meshes.push(m);
        }
      });

      tracked.push({ spec, node, basePos, localOffset, localCenter, meshes });
    };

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
        const scale = 3.45 / maxDim;

        root.scale.setScalar(scale);
        root.position.sub(center.multiplyScalar(scale));
        modelGroup.add(root);
        modelGroup.updateMatrixWorld(true);

        const electronicsNode = root.getObjectByName('Electronics');
        const extracted = electronicsNode ? splitElectronicsParts(electronicsNode) : {};
        const motorTopNode = root.getObjectByName('Motor_Top');
        if (motorTopNode) {
          propPivots = extractSpinningProps(motorTopNode);
        }
        modelGroup.updateMatrixWorld(true);

        const nodeMap: Record<string, THREE.Object3D | null | undefined> = {
          Battery_Pack: extracted.batteryNode,
          FPV_Camera: extracted.cameraNode,
          VTX_Antennas: extracted.antennaNode,
          VTX_Module: extracted.vtxNode,
        };

        for (const spec of PARTS) {
          const node = spec.key in nodeMap ? nodeMap[spec.key] : root.getObjectByName(spec.key);
          if (node) registerTracked(spec, node);
        }

        const anchorMap: Record<string, { node: THREE.Object3D; localCenter: THREE.Vector3 }> = {};
        for (const t of tracked) anchorMap[t.spec.key] = { node: t.node, localCenter: t.localCenter };
        wiringSys = createDynamicWiringHarness(modelGroup, anchorMap, root.getObjectByName('Motor_Rotor'));

        setLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) setLoadError(true);
      },
    );

    let raf = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      const sp = scrollRef.current;
      const targetExplode = manualRef.current !== null
        ? manualRef.current
        : Math.max(0, Math.min(1, (sp - 0.18) / 0.68));

      currentExplode += (targetExplode - currentExplode) * 0.085;

      // На широкому екрані при scroll=0 дрон правіше від тексту; при скролі до низу — по центру
      const isWide = stage.clientWidth > 1000;
      const targetX = isWide ? (1 - Math.min(1, sp * 1.4)) * 1.15 : 0;
      const prevX = currentX;
      currentX += (targetX - currentX) * 0.08;
      const dx = currentX - prevX;

      modelGroup.position.x = currentX;
      controls.target.x += dx;
      camera.position.x += dx;

      // Обертання строго навколо власного центру дрона (modelGroup)
      if (autoRotateRef.current) {
        modelGroup.rotation.y += dt * 0.35;
      }

      const flightFactor = Math.max(0, 1 - currentExplode * 2.2);
      const explodedDropY = -0.22 * currentExplode;
      modelGroup.position.y = explodedDropY + Math.sin(elapsed * 2.4) * 0.065 * flightFactor;
      modelGroup.rotation.z = Math.sin(elapsed * 1.5) * 0.032 * flightFactor;
      modelGroup.rotation.x = Math.cos(elapsed * 1.8) * 0.024 * flightFactor;

      const spinSpeed = 24 * flightFactor;
      if (spinSpeed > 0.05) {
        for (const p of propPivots) {
          p.pivot.rotation.z += spinSpeed * dt * p.dir;
        }
      }

      // Напівпрозорість моделі в режимі проводки (X-Ray)
      const isWiring = wiringRef.current;
      for (const m of allBodyMats) {
        if (isWiring) {
          m.mat.transparent = true;
          m.mat.opacity = 0.16;
          m.mat.depthWrite = false;
        } else {
          m.mat.transparent = m.baseTransparent;
          m.mat.opacity = m.baseOpacity;
          m.mat.depthWrite = m.baseDepthWrite;
        }
      }

      for (const item of tracked) {
        item.node.position.copy(item.basePos).addScaledVector(item.localOffset, currentExplode);

        const isHov = hoveredRef.current === item.spec.key;
        for (const m of item.meshes) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if ('emissive' in mat && mat instanceof THREE.MeshStandardMaterial) {
              mat.emissive.setHex(isHov ? 0xf97316 : 0x000000);
              mat.emissiveIntensity = isHov ? 0.55 : 0;
            }
          }
        }
      }

      if (wiringSys) {
        wiringSys.wiringGroup.visible = isWiring;
        if (isWiring) wiringSys.update();
      }

      controls.update();
      modelGroup.updateMatrixWorld(true);
      renderer.render(scene, camera);

      const svg = leaderSvgRef.current;
      if (svg && tracked.length) {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        for (const item of tracked) {
          const poly = polyRefs.current[item.spec.key];
          const dot = dotRefs.current[item.spec.key];
          if (!poly || !dot) continue;

          projVec.copy(item.localCenter).applyMatrix4(item.node.matrixWorld).project(camera);
          if (projVec.z >= 1) {
            poly.style.display = 'none';
            dot.style.display = 'none';
            continue;
          }
          poly.style.display = '';
          dot.style.display = '';

          const ax = (projVec.x * 0.5 + 0.5) * w;
          const ay = (-projVec.y * 0.5 + 0.5) * h;
          const startX = item.spec.side === 'left' ? 198 : w - 198;
          const startY = (item.spec.topPct / 100) * h + 22;
          const elbowX = item.spec.side === 'left' ? startX + 34 : startX - 34;

          poly.setAttribute('points', `${startX.toFixed(1)},${startY.toFixed(1)} ${elbowX.toFixed(1)},${startY.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`);
          dot.setAttribute('cx', ax.toFixed(1));
          dot.setAttribute('cy', ay.toFixed(1));
        }
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const isExploded = effectiveExplode > 0.5;

  return (
    <div className="drone3d__wrap">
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

        {showCallouts && (
          <svg
            ref={leaderSvgRef}
            className="drone3d__leaders"
            viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
            aria-hidden="true"
          >
            {PARTS.map((p) => {
              const isHov = hovered === p.key;
              return (
                <g key={p.key} className={`drone3d__leader${isHov ? ' is-active' : ''}`}>
                  <polyline
                    ref={(el) => { polyRefs.current[p.key] = el; }}
                    fill="none"
                  />
                  <circle
                    ref={(el) => { dotRefs.current[p.key] = el; }}
                    r={isHov ? 5 : 3.5}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {showCallouts && PARTS.map((p) => (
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

        {wiringMode && showControls && (
          <div className="drone3d__wire-legend">
            <span><i style={{ background: '#ef4444' }} /> АКБ → ESC</span>
            <span><i style={{ background: '#38bdf8' }} /> ESC ↔ FC</span>
            <span><i style={{ background: '#f59e0b' }} /> Камера → FC</span>
            <span><i style={{ background: '#22c55e' }} /> FC → RX/VTX</span>
            <span><i style={{ background: '#eab308' }} /> VTX → Антена</span>
            <span><i style={{ background: '#a855f7' }} /> ESC → Мотори</span>
          </div>
        )}

        <div className={`drone3d__ctrl${showControls ? '' : ' is-hidden'}`}>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => setManualExplode(isExploded ? 0 : 1)}
          >
            {isExploded ? 'Зібрати' : 'Розібрати'}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={effectiveExplode}
            onChange={(e) => setManualExplode(Number(e.target.value))}
            aria-label="Ступінь розбору 3D-дрона"
          />
          <button
            type="button"
            className={`btn btn--sm ${autoRotate ? 'btn--primary' : 'btn--secondary'}`}
            onClick={() => setAutoRotate((v) => !v)}
            title="Увімкнути або вимкнути автообертання дрона"
          >
            {autoRotate ? 'Обертання: Увімк' : 'Обертання: Вимк'}
          </button>
          <button
            type="button"
            className={`btn btn--sm ${wiringMode ? 'btn--primary' : 'btn--secondary'}`}
            onClick={() => setWiringMode((v) => !v)}
            title="Показати схему проводки всередині дрона"
          >
            {wiringMode ? 'Проводка: Увімк' : 'Проводка'}
          </button>
          {manualExplode !== null && (
            <button
              type="button"
              className="link-btn"
              style={{ fontSize: 11 }}
              onClick={() => setManualExplode(null)}
              title="Повернути прив'язку до прокрутки"
            >
              Авто
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
