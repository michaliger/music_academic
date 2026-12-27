import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const W = 2, H = 2.8, D = 0.26, SEG = 32;
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

// טקסטורה שמציירים בקוד, כדי שלא יהיו קבצים להוריד
function texture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const grain = (g, w, h, count, size, colors) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colors[i % colors.length];
    g.fillRect(Math.random() * w, Math.random() * h, size, size);
  }
};
const leather = (title) => texture(720, 1008, (g, w, h) => {
  g.fillStyle = '#5c4102'; g.fillRect(0, 0, w, h);
  grain(g, w, h, 26000, 4, ['#755303aa', '#3a2a0899', '#8a641055']);
  if (!title) return;
  g.strokeStyle = '#e8c766';
  [[34, 10], [56, 3], [92, 2]].forEach(([m, line]) => { g.lineWidth = line; g.strokeRect(m, m, w - 2 * m, h - 2 * m); });
  g.fillStyle = '#f5d878'; g.textAlign = 'center'; g.direction = 'rtl';
  g.shadowColor = '#000'; g.shadowOffsetY = 4; g.shadowBlur = 2;
  g.font = "900 132px 'Frank Ruhl Libre', serif";
  g.fillText('מאגר', w / 2, 420); g.fillText('קבצים', w / 2, 570);
  g.font = '60px serif'; g.fillText('❖', w / 2, 720);
});
const paper = () => texture(512, 716, (g, w, h) => {
  g.fillStyle = '#f3e7c6'; g.fillRect(0, 0, w, h);
  grain(g, w, h, 9000, 2, ['#c9ae7444', '#ffffff55']);
  g.fillStyle = '#5c4102aa';
  for (let y = 70; y < h - 60; y += 22) for (let x = w - 55; x > 60;) {
    const len = 12 + Math.random() * 30;
    g.fillRect(Math.max(55, x - len), y, Math.min(len, x - 55), 6);
    x -= len + 9;
  }
});
const edges = () => texture(256, 256, (g, w, h) => {
  g.fillStyle = '#efe0b8'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 5) { g.fillStyle = y % 10 ? '#b9975a' : '#d2b48c'; g.fillRect(0, y, w, 2); }
});

export default function Book3D({ width, height, loop = false, onReady }) {
  const holder = useRef(null);

  useEffect(() => {
    let dead = false, frame = 0, dispose = () => {};

    (document.fonts?.load("900 132px 'Frank Ruhl Libre'", 'מאגר קבצים') ?? Promise.resolve()).catch(() => {}).then(() => {
      if (dead) return;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
      catch { onReady?.(); return; } // אין תמיכה ב-WebGL: ממשיכים בלי הספר
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      holder.current.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
      const tan = Math.tan(THREE.MathUtils.degToRad(16));
      camera.position.z = Math.max((W * 2.35) / (2 * tan * camera.aspect), (H * 1.3) / (2 * tan));
      scene.add(new THREE.HemisphereLight('#fff4d6', '#3a2a08', 1.7));
      const sun = new THREE.DirectionalLight('#ffedc2', 1.8);
      sun.position.set(-3, 4, 6);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      scene.add(sun);

      const mat = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.75, ...opts });
      const hide = leather(false), page = paper();
      const skin = mat({ map: hide, bumpMap: hide, bumpScale: 3, roughness: 0.55 });
      const front = mat({ map: leather(true), roughness: 0.5 });
      const sheet = mat({ map: page, side: THREE.DoubleSide, roughness: 0.95 });
      const side = mat({ map: edges() });

      const book = new THREE.Group();
      scene.add(book);
      const add = (geo, material, parent, x, y, z) => {
        const m = new THREE.Mesh(geo, material);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const board = new THREE.BoxGeometry(W + 0.1, H + 0.16, 0.07);
      add(board, skin, book, -W / 2 - 0.03, 0, -D - 0.035);
      const pivot = new THREE.Group();
      book.add(pivot);
      add(board, [skin, skin, skin, skin, front, sheet], pivot, -W / 2 - 0.03, 0, D + 0.035);
      const spine = add(new THREE.CylinderGeometry(D + 0.07, D + 0.07, H + 0.16, 24, 1, false, 0, Math.PI), skin, book, 0, 0, 0);
      const block = new THREE.BoxGeometry(W, H, 1);
      const faces = [side, side, side, side, sheet, sheet];
      const leftStack = add(block, faces, book, -W / 2, 0, 0);
      const rightStack = add(block, faces, book, W / 2, 0, 0);
      const stack = (m, h) => { m.visible = h > 0.001; m.scale.z = Math.max(h, 0.001); m.position.z = -D + h / 2; };

      // closed book: the page block is inset inside the covers and shows only its edges
      const pageEdges = add(new THREE.BoxGeometry(W - 0.14, H - 0.12, 2 * D), side, book, -W / 2, 0, 0);
      const leaves = [0, 1, 2].map(() => add(new THREE.PlaneGeometry(W, H, SEG, 1), sheet, book, 0, 0, 0.006));
      // כיפוף הדף: הקצה החופשי מתעכב אחרי הכריכה
      const bend = (leaf, p) => {
        leaf.visible = p > 0;
        const angle = Math.PI * ease(p), pos = leaf.geometry.attributes.position;
        let x = 0, z = 0;
        for (let i = 0; i <= SEG; i++) {
          if (i) {
            const a = angle - Math.sin(angle) * 1.1 * (i / SEG);
            x -= Math.cos(a) * (W / SEG); z += Math.sin(a) * (W / SEG);
          }
          for (const row of [0, 1]) pos.setXYZ(row * (SEG + 1) + SEG - i, x, row ? -H / 2 : H / 2, z);
        }
        pos.needsUpdate = true;
        leaf.geometry.computeVertexNormals();
      };

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.45 }));
      floor.position.z = -1.1;
      floor.receiveShadow = true;
      scene.add(floor);

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let t = 0, last = null;
      const draw = (now) => {
        if (now && !still) {
          if (last !== null) t += Math.min((now - last) / 1000, 0.05);
          last = now;
        }
        const open = loop ? 1 : ease((t - 1.5) / 1.1);
        pivot.rotation.y = Math.PI * open;
        spine.rotation.y = Math.PI * 1.5 + open * 0.01;
        spine.scale.z = spine.scale.x = 1 - open * 0.75;
        spine.position.z = -D * open;
        stack(leftStack, 2 * D - D * open);
        stack(rightStack, D * ease((open - 0.75) / 0.25));
        leftStack.visible = open > 0.02;
        pageEdges.visible = open <= 0.02;
        leaves.forEach((leaf, i) => {
          const u = ((t - i * 0.8) % 2.4) / 1.5;
          if (loop) bend(leaf, !still && t > i * 0.8 && u <= 1 ? u : 0);
          else bend(leaf, Math.min(0.96 - i * 0.05, (t - 2.4 - i * 0.28) / 1.1));
        });
        book.position.x = (W / 2) * (1 - open);
        book.rotation.set(-0.42 + Math.sin(t * 0.9) * 0.04, Math.sin(t * 0.6) * 0.1 + (1 - open) * 0.12, 0);
        renderer.render(scene, camera);
        if (!still) frame = requestAnimationFrame(draw);
      };
      renderer.compile(scene, camera);
      draw();
      onReady?.();

      dispose = () => {
        scene.traverse((o) => {
          o.geometry?.dispose();
          [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); });
        });
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    });

    return () => { dead = true; cancelAnimationFrame(frame); dispose(); };
  }, [width, height, loop]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={holder} aria-hidden="true" style={{ width, height, flexShrink: 0 }} />;
}
