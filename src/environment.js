import * as THREE from 'three';
import { CAR_SPECS, createHKCar } from './carModel.js';

// 建立香港路牌 Canvas 貼圖 (藍底白字「P 泊車處」或綠底黃白字香港街牌)
function createSignTexture(title, sub, bgColor = '#005bbb') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 144);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 72);

  ctx.font = 'bold 24px "Microsoft JhengHei", sans-serif';
  ctx.fillText(sub, 128, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 建立瀝青路面微細顆粒貼圖
function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b303a';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const v = 34 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 32);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ParkingEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);
    this.colliders = [];
    this.targetZoneMesh = null;
    this.targetPulseTime = 0;

    this.asphaltTex = createAsphaltTexture();
    this.initBaseGround();
    this.initTrajectoryArcs();
  }

  initBaseGround() {
    const groundGeo = new THREE.PlaneGeometry(120, 120);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.asphaltTex,
      roughness: 0.92,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  // 建立動態車輪預測軌跡線 (4 條線：左/右後輪藍色軌跡 + 左/右前輪車頭角位橙紅色外拋軌跡！)
  initTrajectoryArcs() {
    this.arcsGroup = new THREE.Group();
    this.scene.add(this.arcsGroup);

    const makeLine = (color, dashed = false) => {
      const points = [];
      for (let i = 0; i < 32; i++) points.push(new THREE.Vector3());
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const mat = dashed
        ? new THREE.LineDashedMaterial({ color, dashSize: 0.25, gapSize: 0.15, transparent: true, opacity: 0.85 })
        : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
      const line = new THREE.Line(geo, mat);
      this.arcsGroup.add(line);
      return line;
    };

    this.rearLeftArc = makeLine(0x38bdf8, false);
    this.rearRightArc = makeLine(0x38bdf8, false);
    // 前泵把外角外拋警示線 (學泊車防擦柱神器！)
    this.frontLeftSwingArc = makeLine(0xf97316, true);
    this.frontRightSwingArc = makeLine(0xf97316, true);
  }

  updateTrajectoryArcs(carPhysics, visible) {
    this.arcsGroup.visible = visible;
    if (!visible) return;

    const dir = carPhysics.gear === 'R' ? -1 : 1;
    const totalStepDist = 5.2; // 預測未來 5.2 米軌跡
    const steps = 31;
    const ds = (totalStepDist / steps) * dir;

    const halfWB = CAR_SPECS.wheelbase / 2;
    const halfTrack = CAR_SPECS.trackWidth / 2;
    const halfW = CAR_SPECS.width / 2;
    const halfL = CAR_SPECS.length / 2;

    let yaw = carPhysics.yaw;
    let fx = -Math.sin(yaw);
    let fz = -Math.cos(yaw);
    let rearX = carPhysics.x - fx * halfWB;
    let rearZ = carPhysics.z - fz * halfWB;

    const rlPts = [];
    const rrPts = [];
    const flCornerPts = [];
    const frCornerPts = [];

    for (let i = 0; i <= steps; i++) {
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      fx = -Math.sin(yaw);
      fz = -Math.cos(yaw);

      const cx = rearX + fx * halfWB;
      const cz = rearZ + fz * halfWB;

      rlPts.push(new THREE.Vector3(rearX - rx * halfTrack, 0.04, rearZ - rz * halfTrack));
      rrPts.push(new THREE.Vector3(rearX + rx * halfTrack, 0.04, rearZ + rz * halfTrack));

      // 車頭左右最外角軌跡 (顯示倒車扭軚時車頭掃角範圍！)
      flCornerPts.push(new THREE.Vector3(cx - rx * halfW + fx * halfL, 0.05, cz - rz * halfW + fz * halfL));
      frCornerPts.push(new THREE.Vector3(cx + rx * halfW + fx * halfL, 0.05, cz + rz * halfW + fz * halfL));

      rearX += fx * ds;
      rearZ += fz * ds;
      if (Math.abs(carPhysics.steerAngle) > 0.0005) {
        yaw += (ds / CAR_SPECS.wheelbase) * Math.tan(carPhysics.steerAngle);
      }
    }

    this.rearLeftArc.geometry.setFromPoints(rlPts);
    this.rearRightArc.geometry.setFromPoints(rrPts);
    this.frontLeftSwingArc.geometry.setFromPoints(flCornerPts);
    this.frontRightSwingArc.geometry.setFromPoints(frCornerPts);
    this.frontLeftSwingArc.computeLineDistances();
    this.frontRightSwingArc.computeLineDistances();
  }

  clearLevel() {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
    }
    this.colliders = [];
    this.targetZoneMesh = null;
  }

  buildLevel(levelDef) {
    this.clearLevel();

    // 1. 室內停車場天花燈光或室外街景裝飾
    if (levelDef.indoor) {
      const floorGeo = new THREE.PlaneGeometry(46, 46);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x374151,
        roughness: 0.55,
        metalness: 0.1,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.005;
      floor.receiveShadow = true;
      this.levelGroup.add(floor);
    }

    // 2. 地面標線 (白線、香港雙黃線、黃格仔、方向箭嘴)
    for (const line of levelDef.lines || []) {
      this.addRoadLine(line);
    }

    // 3. 目標泊車位高亮框 + 車向箭嘴 (清楚標示「車尾泊入」定「車頭朝前」)
    if (levelDef.target) {
      this.addTargetBay(levelDef.target);
    }

    // 4. 石壆 / 圍牆 / 商場大石柱 / 雪糕筒 / 香港錶位咪錶 / 路牌
    for (const prop of levelDef.props || []) {
      this.addProp(prop);
    }

    // 5. 停泊中的鄰車 (香港街車)
    for (const npc of levelDef.parkedCars || []) {
      this.addParkedCar(npc);
    }
  }

  addRoadLine({ x, z, w, l, yaw = 0, color = 0xf8fafc }) {
    const geo = new THREE.PlaneGeometry(w, l);
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = yaw;
    mesh.position.set(x, 0.012, z);
    this.levelGroup.add(mesh);
  }

  addTargetBay(target) {
    const group = new THREE.Group();
    group.position.set(target.x, 0.018, target.z);
    group.rotation.y = target.yaw;

    const w = target.width || 2.5;
    const l = target.length || 5.2;

    // 車位白線U形或四邊框
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const thickness = 0.11;

    const leftLine = new THREE.Mesh(new THREE.PlaneGeometry(thickness, l), lineMat);
    leftLine.rotation.x = -Math.PI / 2;
    leftLine.position.set(-w / 2, 0, 0);

    const rightLine = new THREE.Mesh(new THREE.PlaneGeometry(thickness, l), lineMat);
    rightLine.rotation.x = -Math.PI / 2;
    rightLine.position.set(w / 2, 0, 0);

    const frontLine = new THREE.Mesh(new THREE.PlaneGeometry(w, thickness), lineMat);
    frontLine.rotation.x = -Math.PI / 2;
    frontLine.position.set(0, 0, -l / 2);

    const backLine = new THREE.Mesh(new THREE.PlaneGeometry(w, thickness), lineMat);
    backLine.rotation.x = -Math.PI / 2;
    backLine.position.set(0, 0, l / 2);

    group.add(leftLine, rightLine, frontLine, backLine);

    // 綠色半透明發光引導墊
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.16, l - 0.16), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.005;
    group.add(pad);
    this.targetZoneMesh = pad;

    // 車頭朝向指示箭嘴 (指向本地 -Z 為車頭指定方向！若 allowBothHeadings 則畫雙向標記)
    if (!target.allowBothHeadings) {
      const arrowShape = new THREE.Shape();
      arrowShape.moveTo(0, 0.9);
      arrowShape.lineTo(-0.55, 0.1);
      arrowShape.lineTo(-0.22, 0.1);
      arrowShape.lineTo(-0.22, -0.8);
      arrowShape.lineTo(0.22, -0.8);
      arrowShape.lineTo(0.22, 0.1);
      arrowShape.lineTo(0.55, 0.1);
      arrowShape.closePath();

      const arrowGeo = new THREE.ShapeGeometry(arrowShape);
      const arrowMat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      });
      const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
      arrowMesh.rotation.x = -Math.PI / 2;
      arrowMesh.position.y = 0.01;
      group.add(arrowMesh);
    }

    this.levelGroup.add(group);
  }

  addProp(prop) {
    const { type, x, z, w = 1, l = 1, h = 1, yaw = 0, label } = prop;

    if (type === 'kerb') {
      // 香港黑白相間或灰色行人路石壆
      const geo = new THREE.BoxGeometry(w, h || 0.22, l);
      const mat = new THREE.MeshStandardMaterial({ color: prop.color || 0x94a3b8, roughness: 0.85 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, (h || 0.22) / 2, z);
      mesh.rotation.y = yaw;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.levelGroup.add(mesh);

      this.colliders.push({
        cx: x,
        cz: z,
        halfW: w / 2,
        halfL: l / 2,
        yaw,
        label: label || '路邊石壆',
      });
    } else if (type === 'wall') {
      const wallH = h || 2.4;
      const geo = new THREE.BoxGeometry(w, wallH, l);
      const mat = new THREE.MeshStandardMaterial({ color: prop.color || 0x64748b, roughness: 0.8 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, wallH / 2, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.levelGroup.add(mesh);

      this.colliders.push({
        cx: x,
        cz: z,
        halfW: w / 2,
        halfL: l / 2,
        yaw,
        label: label || '停車場牆身',
      });
    } else if (type === 'pillar') {
      // 香港商場停車場經典黃黑防撞條大石柱
      const pH = h || 3.0;
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = yaw;

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(w, pH, l),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 })
      );
      upper.position.y = pH / 2;
      upper.castShadow = true;

      const warnBand = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.02, 0.9, l + 0.02),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 })
      );
      warnBand.position.y = 0.65;

      const blackBand = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.025, 0.22, l + 0.025),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      blackBand.position.y = 0.65;

      group.add(upper, warnBand, blackBand);
      this.levelGroup.add(group);

      this.colliders.push({
        cx: x,
        cz: z,
        halfW: w / 2,
        halfL: l / 2,
        yaw,
        label: label || '商場石柱',
      });
    } else if (type === 'cone') {
      // 香港橙白反光條雪糕筒
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.05, 0.38),
        new THREE.MeshStandardMaterial({ color: 0xea580c })
      );
      base.position.y = 0.025;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.68, 16),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
      );
      cone.position.y = 0.36;
      cone.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.095, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      stripe.position.y = 0.42;
      group.add(base, cone, stripe);
      this.levelGroup.add(group);

      this.colliders.push({
        cx: x,
        cz: z,
        halfW: 0.17,
        halfL: 0.17,
        yaw: 0,
        label: label || '雪糕筒',
      });
    } else if (type === 'meter') {
      // 香港新一代八達通泊車咪錶柱
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.15, 10),
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 })
      );
      pole.position.y = 0.575;
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.20, 0.42, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 })
      );
      head.position.y = 1.28;
      group.add(pole, head);
      this.levelGroup.add(group);
    } else if (type === 'sign') {
      // 香港道路「P 泊車處」或街名牌
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = yaw;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
      );
      pole.position.y = 1.1;
      const tex = createSignTexture(prop.title || 'P 泊車', prop.sub || '只限私家車', prop.bg || '#005bbb');
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.7),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      board.position.y = 2.25;
      group.add(pole, board);
      this.levelGroup.add(group);
    }
  }

  addParkedCar(npc) {
    const carObj = createHKCar({
      bodyColor: npc.color || 0x64748b,
      plateText: npc.plate || 'XX 2046',
      isLearner: false,
      isParkedNPC: true,
    });
    carObj.mesh.position.set(npc.x, 0, npc.z);
    carObj.mesh.rotation.y = npc.yaw || 0;
    this.levelGroup.add(carObj.mesh);

    this.colliders.push({
      cx: npc.x,
      cz: npc.z,
      halfW: CAR_SPECS.width / 2 - 0.02,
      halfL: CAR_SPECS.length / 2 - 0.02,
      yaw: npc.yaw || 0,
      label: npc.label || `鄰車 (${npc.plate || '私家車'})`,
    });
  }

  update(dt, isAlignedGood) {
    if (this.targetZoneMesh) {
      this.targetPulseTime += dt * 3.5;
      this.targetZoneMesh.material.color.setHex(isAlignedGood ? 0x22c55e : 0x38bdf8);
      this.targetZoneMesh.material.opacity = isAlignedGood
        ? 0.42
        : 0.18 + Math.sin(this.targetPulseTime) * 0.07;
    }
  }
}
