/* 추천 구성 그림의 장면 — make-setups.mjs 가 크롬 안에서 실행한다.
   온라인 견적 「우리 행사의 모습」(src/components/quote-preview/Quote3D.tsx)과 같은 그림체로 만든다 (2026-12-30 사용자 지시):
   기기 모형 · 조명 · 바닥 · 보는 각도 · 번호표의 값이 그쪽과 같다. 그쪽 모양을 바꾸면 여기도 맞춘다.
   사람은 운영 인력만 그린다. 손님은 그리지 않는다 (2026-11-21 사용자 지시) */
import * as THREE from 'three';

const scene = new THREE.Scene();
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
const box = (w, h, d, m, x, y, z) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
};
const screen = (w, h, color, x, y, z) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
  o.position.set(x, y, z);
  scene.add(o);
};
const white = M(0xf1f1ee, { roughness: 0.35 });
const dark = M(0x15171c, { roughness: 0.4 });

const DEVICES = {
  booth(x, z) {
    box(0.75, 1.95, 0.65, white, x, 0.975, z);
    box(0.56, 0.34, 0.02, dark, x, 1.32, z + 0.33);
    box(0.12, 0.08, 0.04, dark, x, 1.62, z + 0.33);
    box(0.3, 0.025, 0.04, dark, x, 0.98, z + 0.33);
    screen(0.52, 0.3, 0x7d95ff, x, 1.32, z + 0.342);
  },
  kiosk(x, z) {
    const blk = M(0x0d0e11, { roughness: 0.35, metalness: 0.2 });
    const silver = M(0xc9ccd3, { metalness: 0.8, roughness: 0.25 });
    box(0.62, 0.05, 0.5, blk, x, 0.025, z);
    box(0.18, 0.55, 0.14, blk, x, 0.3, z - 0.05);
    box(0.56, 1.12, 0.12, blk, x, 1.12, z);
    box(0.56, 0.07, 0.13, silver, x, 0.62, z + 0.005);
    box(0.1, 0.05, 0.05, blk, x, 1.72, z + 0.04);
    screen(0.48, 0.86, 0x5f78e8, x, 1.16, z + 0.062);
  },
  // 조향 카운터 + 조향사 · 조수
  perfume(x, z) {
    const len = 1.8;
    box(len, 0.86, 0.6, M(0x1b2250, { roughness: 0.5 }), x, 0.43, z);
    box(len + 0.06, 0.04, 0.66, white, x, 0.88, z);
    box(len - 0.2, 0.04, 0.2, white, x, 1.06, z - 0.2);
    const glass = M(0xd9a35a, { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
    const bottle = new THREE.CylinderGeometry(0.026, 0.026, 0.1, 10);
    const n = Math.floor((len - 0.38) / 0.097);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < n; i++) {
        const o = new THREE.Mesh(bottle, glass);
        o.position.set(x - (len - 0.38) / 2 + i * 0.097, row ? 1.13 : 0.95, z - 0.2);
        o.castShadow = true;
        scene.add(o);
      }
    }
    box(0.3, 0.02, 0.22, dark, x, 0.91, z + 0.12);
    human({ x: x - len * 0.22, z: z - 0.62, ry: 0, h: 1.74, skin: 0xe2bc9c, hair: 0x1a1512, shortHair: true, top: 0xf1f1ee, apron: 0x1b2250, pose: { lean: 0.12, headTilt: 0.35, lp: -0.75, le: -0.55, rp: -0.95, re: -0.8, rh: 'bottle' } });
    human({ x: x + len * 0.24, z: z - 0.62, ry: 0, h: 1.63, skin: 0xedcdb2, hair: 0x2b201a, shortHair: false, top: 0xf1f1ee, apron: 0x1b2250, pose: { headTilt: 0.25, lp: -0.55, le: -1.25, lh: 'tablet', rp: -0.5, re: -1.3 } });
  },
  staff(x, z) {
    human({ x, z, ry: 0.25, h: 1.72, skin: 0xe2bc9c, hair: 0x141210, shortHair: true, top: 0x6f86f0, lanyard: true, pose: { headTurn: -0.2, lp: -0.6, le: -1.2, lh: 'tablet', rp: -0.35, rr: 0.5, re: -0.25 } });
  },
};
const PIN_Y = { booth: 2.1, kiosk: 1.9, perfume: 1.98, staff: 1.95 };
const PIN_Z = { perfume: -0.62 }; // 조향사와 조수 사이 — 얼굴을 가리지 않게

/* 운영 인력 — 관절이 있는 사람 모형 (Quote3D.tsx 와 같은 코드) */
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
};
const limb = (r1, r2, len) => new THREE.CylinderGeometry(r1, r2, len, 16).translate(0, -len / 2, 0);
const torsoGeo = new THREE.LatheGeometry([[0.13, 0], [0.135, 0.06], [0.128, 0.16], [0.145, 0.27], [0.165, 0.37], [0.172, 0.43], [0.15, 0.47], [0.06, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 24).scale(1, 1, 0.62);
const hipGeo = new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.6, 0.7);
const headGeo = new THREE.SphereGeometry(0.1, 24, 16).scale(0.86, 1.08, 0.95);
const hairGeo = (short) => new THREE.SphereGeometry(0.108, 24, 14, 0, Math.PI * 2, 0, short ? Math.PI * 0.52 : Math.PI * 0.62).scale(0.9, 1.1, 1);

function human(p) {
  const S = mat(p.skin, { roughness: 0.6 });
  const T = mat(p.top);
  const B = mat(0x1a1c22);
  const SH = mat(0x111216, { roughness: 0.4 });
  const HR = mat(p.hair, { roughness: 0.9 });
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  g.rotation.y = p.ry;
  g.scale.setScalar(p.h / 1.72);
  scene.add(g);
  [-1, 1].forEach((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.085, 0.9, 0);
    g.add(hip);
    mesh(limb(0.072, 0.052, 0.43), B, hip);
    const knee = new THREE.Group();
    knee.position.y = -0.43;
    hip.add(knee);
    mesh(limb(0.052, 0.038, 0.41), B, knee);
    mesh(new THREE.BoxGeometry(0.09, 0.055, 0.24), SH, knee, 0, -0.43, 0.045);
  });
  mesh(hipGeo, B, g, 0, 0.97, 0).rotation.x = Math.PI;
  const torso = new THREE.Group();
  torso.position.y = 0.95;
  torso.rotation.x = p.pose.lean || 0;
  g.add(torso);
  mesh(torsoGeo, T, torso);
  if (p.apron) mesh(new THREE.BoxGeometry(0.25, 0.62, 0.012), mat(p.apron, { roughness: 0.85 }), torso, 0, 0.08, 0.095).rotation.x = -0.04;
  if (p.lanyard) mesh(new THREE.BoxGeometry(0.06, 0.08, 0.01), mat(0xf4f4f2), torso, 0, 0.27, 0.11);
  const neck = new THREE.Group();
  neck.position.y = 0.5;
  torso.add(neck);
  mesh(limb(0.042, 0.046, 0.08).translate(0, 0.08, 0), S, neck);
  const head = new THREE.Group();
  head.position.y = 0.19;
  head.rotation.x = p.pose.headTilt || 0;
  head.rotation.y = p.pose.headTurn || 0;
  neck.add(head);
  mesh(headGeo, S, head);
  mesh(hairGeo(p.shortHair), HR, head, 0, 0.012, -0.008).rotation.x = -0.18;
  if (!p.shortHair) mesh(new THREE.BoxGeometry(0.19, 0.2, 0.06), HR, head, 0, -0.1, -0.075).rotation.x = 0.1;
  const arm = (side, sp, sr, el, hand) => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.19, 0.44, 0);
    sh.rotation.set(sp, 0, side * sr);
    torso.add(sh);
    mesh(new THREE.SphereGeometry(0.05, 14, 10), T, sh);
    mesh(limb(0.05, 0.04, 0.29), T, sh);
    const e = new THREE.Group();
    e.position.y = -0.29;
    e.rotation.x = el;
    sh.add(e);
    mesh(limb(0.038, 0.03, 0.26), S, e);
    mesh(new THREE.SphereGeometry(0.036, 12, 8).scale(0.8, 1.15, 0.6), S, e, 0, -0.29, 0);
    if (hand === 'tablet') mesh(new THREE.BoxGeometry(0.2, 0.27, 0.012), mat(0x101216, { roughness: 0.3 }), e, -side * 0.07, -0.3, 0.03).rotation.set(-0.9, 0, 0);
    if (hand === 'bottle') mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10), mat(0xd9a35a, { roughness: 0.15 }), e, 0, -0.33, 0.02);
  };
  const P = p.pose;
  arm(-1, P.lp ?? 0.05, P.lr ?? 0.07, P.le ?? -0.12, P.lh);
  arm(1, P.rp ?? 0.05, P.rr ?? 0.07, P.re ?? -0.12, P.rh);
}

/* 구성 이름(booth2-kiosk1-staff1)을 자리로 푼다 — 왼쪽부터 차례로 놓고, 번호표는 종류마다 첫 기기에만 단다.
   번호는 카드 목록의 순서와 같다 (src/data/setups.ts) */
const WIDTH = { booth: 0.75, kiosk: 0.62, perfume: 1.86, staff: 0.6 };
const DEPTH = { booth: -0.25, kiosk: -0.2, perfume: 0.1, staff: -0.2 };
const GAP = 0.48;
function place(name) {
  const items = [];
  let x = 0;
  name.split('-').forEach((part, index) => {
    const [, kind, n] = part.match(/^([a-z]+)(\d+)$/);
    for (let i = 0; i < Number(n); i++) {
      items.push([kind, x + WIDTH[kind] / 2, DEPTH[kind], i ? 0 : index + 1]);
      x += WIDTH[kind] + GAP;
    }
  });
  return { items, width: x - GAP };
}

window.renderSetup = async (name, W, H) => {
  const { items, width } = place(name);
  scene.clear();
  scene.add(new THREE.HemisphereLight(0xe4e9ff, 0x2a2e37, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.9);
  key.position.set(5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7d95ff, 1.6);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  // 바닥 · 모눈 · 놓이는 자리
  const plane = (w, d, color, y) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(color, { roughness: 1 }));
    o.rotation.x = -Math.PI / 2;
    o.position.y = y;
    o.receiveShadow = true;
    scene.add(o);
  };
  const spanW = Math.max(width + 1, 2.6);
  const mid = width / 2;
  const hw = spanW / 2;
  const hd = 1.1;
  plane(60, 60, 0x2c313b, 0);
  // 모눈 · 점선은 줄여 보아도 남도록 선이 아니라 얇은 띠로 그린다
  const strip = (w, d, color, x, y, z) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color }));
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, z);
    scene.add(o);
  };
  for (let i = -24; i <= 24; i++) {
    strip(0.01, 24, 0x3e4450, i / 2, 0.002, 0);
    strip(24, 0.01, 0x3e4450, 0, 0.002, i / 2);
  }
  plane(spanW, hd * 2, 0x3b414d, 0.004);
  const dashes = (len, put) => {
    const n = Math.round(len / 0.24);
    for (let i = 0; i < n; i++) put(-len / 2 + ((i + 0.5) * len) / n, (len / n) * 0.6);
  };
  for (const side of [-1, 1]) {
    dashes(spanW, (at, w) => strip(w, 0.022, 0x7d95ff, at, 0.01, side * hd));
    dashes(hd * 2, (at, w) => strip(0.022, w, 0x7d95ff, side * hw, 0.01, at));
  }
  for (const [kind, x, z] of items) DEVICES[kind](x - mid, z);

  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W * 2, H * 2, false); // 두 배로 그려 줄인다
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.95;

  // 좌우는 넉넉히 — 넓은 카드에서 양옆이 조금 잘려도 자리가 다 보이게
  // 견적 화면의 「3D」 보기와 같은 각도. 자리와 번호표가 모두 들어오게 맞춘다
  const az = 0.62;
  const pol = 0.98;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  cam.position.set(20 * Math.sin(pol) * Math.sin(az), 20 * Math.cos(pol), 20 * Math.sin(pol) * Math.cos(az));
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const pts = [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], ...items.map(([k, x, z]) => [x - mid, PIN_Y[k] + 0.62, z + (PIN_Z[k] ?? 0)])]
    .map((p) => new THREE.Vector3(...p).applyMatrix4(cam.matrixWorldInverse));
  const [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
  const half = Math.max(((y1 - y0) / 2) * 1.07, ((x1 - x0) / 2) * (H / W) * 1.2);
  Object.assign(cam, { left: (x0 + x1) / 2 - (half * W) / H, right: (x0 + x1) / 2 + (half * W) / H, top: (y0 + y1) / 2 + half, bottom: (y0 + y1) / 2 - half });
  cam.updateProjectionMatrix();
  r.render(scene, cam);

  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const c = out.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(r.domElement, 0, 0, W, H);
  // 번호표
  await document.fonts.load('800 34px Syne');
  for (const [kind, x, z, no] of items) {
    if (!no) continue;
    const p = new THREE.Vector3(x - mid, PIN_Y[kind], z + (PIN_Z[kind] ?? 0)).project(cam);
    const px = ((p.x + 1) / 2) * W;
    const py = ((1 - p.y) / 2) * H;
    c.fillStyle = 'rgba(244,244,242,.6)';
    c.fillRect(px - 1.5, py - 52, 3, 52);
    c.fillStyle = 'rgba(244,244,242,.14)';
    c.beginPath(); c.arc(px, py - 86, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f4f4f2';
    c.beginPath(); c.arc(px, py - 86, 35, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#08090b';
    c.font = '800 34px Syne, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(no), px, py - 84);
  }
  r.dispose();
  return out.toDataURL('image/png');
};
window.ready = true;
