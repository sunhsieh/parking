import * as THREE from 'three';

export const CAR_SPECS = {
  length: 4.30,       // 車總長 (m)
  width: 1.78,        // 車身闊度 (m，不含倒後鏡外凸)
  wheelbase: 2.60,    // 軸距 (m)
  trackWidth: 1.54,   // 輪距 (m)
  wheelRadius: 0.32,  // 車輪半徑 (m)
  wheelWidth: 0.22,
  maxSteerDeg: 45,    // 最大前輪轉向角 (度，對應真車細車細轉向半徑)
  maxWheelTurns: 1.5, // 軚盤單邊圈數 (1.5圈 = 540度)
};

// 生成香港車牌貼圖 (前白底黑字 / 後黃底黑字) 及 紅字白底「學」字牌
function createPlateTexture(text, isRearYellow = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isRearYellow ? '#facc15' : '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 38px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLPlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 84px "Microsoft JhengHei", "PingFang HK", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('學', 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClusterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090f1a';
  ctx.fillRect(0, 0, 512, 192);

  const drawDial = (cx, cy, r, maxLabel, needleAngle, accent) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    // Ticks
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      const isRed = i >= 8 && accent === '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.strokeStyle = isRed ? '#ef4444' : '#cbd5e1';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.stroke();
    }

    // Needle
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle) * (r - 18), cy + Math.sin(needleAngle) * (r - 18));
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(maxLabel, cx, cy + 36);
  };

  drawDial(128, 98, 70, 'RPM x1000', Math.PI * 0.92, '#ef4444');
  drawDial(384, 98, 70, 'km/h', Math.PI * 0.76, '#38bdf8');

  // Center digital readout
  ctx.fillStyle = '#111827';
  ctx.fillRect(216, 46, 80, 100);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 46, 80, 100);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RHD', 256, 92);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('READY', 256, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createInfotainmentTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 256, 144);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 140);

  // Simulated HK map tile / lane guide
  ctx.fillStyle = '#132238';
  ctx.fillRect(10, 10, 142, 124);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(45, 130);
  ctx.lineTo(75, 70);
  ctx.lineTo(130, 20);
  ctx.stroke();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(75, 70, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px "Microsoft JhengHei", sans-serif';
  ctx.fillText('香港泊車', 162, 42);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('RHD CAM', 162, 68);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('FM 90.3', 162, 98);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('BT ON', 162, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBucketSeat(x, mats) {
  const seat = new THREE.Group();
  seat.position.set(x, 0, 0);

  // 底座滑軌與支撐腳
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.44), mats.darkTrim);
  base.position.set(0, 0.40, -0.05);
  seat.add(base);
  [-0.17, 0.17].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.50), mats.metal);
    rail.position.set(rx, 0.365, -0.04);
    seat.add(rail);
  });

  // 坐墊主體 + 中間織紋面 + 兩側大腿承托翼 (Bolsters)
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.48), mats.leather);
  cushion.position.set(0, 0.49, -0.06);
  cushion.rotation.x = 0.05;
  seat.add(cushion);

  const seatCenterPad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.40), mats.fabric);
  seatCenterPad.position.set(0, 0.548, -0.07);
  seatCenterPad.rotation.x = 0.05;
  seat.add(seatCenterPad);

  [-0.21, 0.21].forEach((bx) => {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.46), mats.leather);
    bolster.position.set(bx, 0.535, -0.06);
    bolster.rotation.z = bx < 0 ? 0.22 : -0.22;
    bolster.rotation.x = 0.05;
    seat.add(bolster);
  });

  // 靠背群組 (微微向後仰 -0.22 rad)
  const backrestGroup = new THREE.Group();
  backrestGroup.position.set(0, 0.54, 0.11);
  backrestGroup.rotation.x = -0.22;

  const backMain = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.10), mats.leather);
  backMain.position.set(0, 0.27, 0.02);
  backrestGroup.add(backMain);

  const backCenterPad = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.44, 0.025), mats.fabric);
  backCenterPad.position.set(0, 0.27, -0.032);
  backrestGroup.add(backCenterPad);

  // 兩側腰部/肩部包覆側翼
  [-0.21, 0.21].forEach((bx) => {
    const sideWing = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.50, 0.13), mats.leather);
    sideWing.position.set(bx, 0.27, -0.015);
    sideWing.rotation.y = bx < 0 ? -0.26 : 0.26;
    backrestGroup.add(sideWing);
  });

  // 頭枕與兩支金屬插桿 (獨立群組方便第一身司機位隱藏司機頭枕防穿模)
  const headrestGroup = new THREE.Group();
  headrestGroup.position.set(0, 0.54, 0.02);
  [-0.07, 0.07].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 10), mats.metal);
    post.position.set(px, 0.045, 0);
    headrestGroup.add(post);
  });
  const headCushion = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.10), mats.leather);
  headCushion.position.set(0, 0.145, -0.01);
  headrestGroup.add(headCushion);
  const headCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.255, 12), mats.leather);
  headCap.rotation.z = Math.PI / 2;
  headCap.position.set(0, 0.225, -0.01);
  headrestGroup.add(headCap);

  backrestGroup.add(headrestGroup);
  seat.add(backrestGroup);

  return { seat, headrestGroup };
}

function createWheelMesh() {
  const group = new THREE.Group();

  const tireGeo = new THREE.CylinderGeometry(
    CAR_SPECS.wheelRadius,
    CAR_SPECS.wheelRadius,
    CAR_SPECS.wheelWidth,
    24
  );
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.85 });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  group.add(tire);

  const rimGeo = new THREE.CylinderGeometry(0.20, 0.20, CAR_SPECS.wheelWidth + 0.01, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.3 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  group.add(rim);

  // 輪圈輻條方便睇出車輪滾動
  const spokeGeo = new THREE.BoxGeometry(CAR_SPECS.wheelWidth + 0.016, 0.34, 0.05);
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 });
  const spoke1 = new THREE.Mesh(spokeGeo, spokeMat);
  const spoke2 = new THREE.Mesh(spokeGeo, spokeMat);
  spoke2.rotation.x = Math.PI / 2;
  group.add(spoke1, spoke2);

  return group;
}

/**
 * 建立香港右軚 (RHD) 學神私家車或街車模型
 * 本地座標約定：-Z 為車頭前方，+Z 為車尾後方，+X 為車身右側（香港右軚司機位！）
 */
export function createHKCar({
  bodyColor = 0x2563eb,
  plateText = 'HK 8168',
  isLearner = true,
  isParkedNPC = false,
} = {}) {
  const root = new THREE.Group();

  const paintMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: 0.35,
    roughness: 0.32,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.7,
  });
  const glassMat = isParkedNPC
    ? new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.78,
        roughness: 0.1,
        metalness: 0.1,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        roughness: 0.08,
        metalness: 0.1,
      });

  // 1. 下半車身底盤及泵把 (玩家車採掏空車廂結構，免遮擋座位與地台！)
  if (isParkedNPC) {
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 4.26), paintMat);
    lowerBody.position.set(0, 0.52, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    root.add(lowerBody);
  } else {
    // 車頭引擎艙
    const frontBay = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 1.18), paintMat);
    frontBay.position.set(0, 0.52, -1.54);
    frontBay.castShadow = true;
    frontBay.receiveShadow = true;
    root.add(frontBay);

    // 車尾行李箱
    const rearBoot = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 0.80), paintMat);
    rearBoot.position.set(0, 0.52, 1.73);
    rearBoot.castShadow = true;
    rearBoot.receiveShadow = true;
    root.add(rearBoot);

    // 掏空車廂地毯底盤
    const floorPan = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.10, 2.34),
      new THREE.MeshStandardMaterial({ color: 0x181d26, roughness: 0.95 })
    );
    floorPan.position.set(0, 0.29, 0.20);
    floorPan.receiveShadow = true;
    root.add(floorPan);

    // 左右下側車門外板 + 車廂內側門壁板/手枕/門柄
    const doorCardMat = new THREE.MeshStandardMaterial({ color: 0x1c2330, roughness: 0.8 });
    const leatherTrimMat = new THREE.MeshStandardMaterial({ color: 0x263041, roughness: 0.65 });
    const metalHandleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });

    [-1, 1].forEach((side) => {
      const doorOuter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 2.34), paintMat);
      doorOuter.position.set(side * 0.84, 0.52, 0.20);
      doorOuter.castShadow = true;
      doorOuter.receiveShadow = true;
      root.add(doorOuter);

      const doorCard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.50, 2.20), doorCardMat);
      doorCard.position.set(side * 0.78, 0.55, 0.20);
      root.add(doorCard);

      // 門板橫向手枕條
      const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.78), leatherTrimMat);
      armrest.position.set(side * 0.74, 0.64, -0.05);
      root.add(armrest);

      // 車門內側銀色開門拉柄
      const innerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.14), metalHandleMat);
      innerHandle.position.set(side * 0.75, 0.72, -0.38);
      root.add(innerHandle);

      // 後門小手枕
      const rearArmrest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.52), leatherTrimMat);
      rearArmrest.position.set(side * 0.74, 0.64, 0.82);
      root.add(rearArmrest);
    });
  }

  // 前後防撞黑邊裙腳
  const bumperTrimGeo = new THREE.BoxGeometry(1.78, 0.18, 4.30);
  const bumperTrim = new THREE.Mesh(bumperTrimGeo, darkTrimMat);
  bumperTrim.position.set(0, 0.31, 0);
  root.add(bumperTrim);

  // 2. 車廂外框與車頂 (方便右軚第一身視角透過玻璃睇外圍參考點！)
  // 車頂
  const roofGeo = new THREE.BoxGeometry(1.48, 0.07, 1.92);
  const roof = new THREE.Mesh(roofGeo, paintMat);
  roof.position.set(0, 1.38, 0.22);
  roof.castShadow = true;
  root.add(roof);

  // A柱、B柱、C柱 (香港學泊車極重要睇位參考點：B柱與三角窗！)
  const pillarMat = paintMat;
  const bPillarMat = darkTrimMat;

  const createPillar = (w, h, d, x, y, z, rotX = 0, mat = pillarMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rotX;
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  };

  // 左右 A 柱 (斜向頭冚)
  createPillar(0.07, 0.64, 0.08, -0.71, 1.09, -0.92, 0.52);
  createPillar(0.07, 0.64, 0.08,  0.71, 1.09, -0.92, 0.52);
  // 左右 B 柱 (學神睇位基準：z = 0.15)
  createPillar(0.07, 0.58, 0.11, -0.73, 1.09, 0.15, 0, bPillarMat);
  createPillar(0.07, 0.58, 0.11,  0.73, 1.09, 0.15, 0, bPillarMat);
  // 左右 C 柱 (車尾三角窗旁)
  createPillar(0.09, 0.62, 0.16, -0.71, 1.09, 1.32, -0.45);
  createPillar(0.09, 0.62, 0.16,  0.71, 1.09, 1.32, -0.45);

  // 前後擋風玻璃及兩側車窗 (半透明，從車內及車外都睇得清)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.64), glassMat);
  frontGlass.position.set(0, 1.09, -0.92);
  frontGlass.rotation.x = 0.52;
  frontGlass.material.side = THREE.DoubleSide;
  root.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.40, 0.62), glassMat);
  rearGlass.position.set(0, 1.09, 1.32);
  rearGlass.rotation.x = -0.45;
  rearGlass.material.side = THREE.DoubleSide;
  root.add(rearGlass);

  const sideGlassGeo = new THREE.PlaneGeometry(2.05, 0.52);
  const leftGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  leftGlass.position.set(-0.74, 1.09, 0.22);
  leftGlass.rotation.y = -Math.PI / 2;
  const rightGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  rightGlass.position.set(0.74, 1.09, 0.22);
  rightGlass.rotation.y = Math.PI / 2;
  root.add(leftGlass, rightGlass);

  // 引擎蓋微斜裝飾線 (幫助右軚司機睇車頭左右角位)
  const hoodGeo = new THREE.BoxGeometry(1.62, 0.08, 1.08);
  const hood = new THREE.Mesh(hoodGeo, paintMat);
  hood.position.set(0, 0.81, -1.56);
  hood.rotation.x = 0.06;
  root.add(hood);

  // 3. 車廂內部 (香港右軚 RHD 精緻細節：頂篷、錶台、雙圓儀錶、中控螢幕、波棍、桶形座椅、後排)
  let cockpitWheelMesh = null;
  let driverHeadrest = null;
  if (!isParkedNPC) {
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.62 });
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.85 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.75 });
    const silverTrimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
    const seatMats = { leather: leatherMat, fabric: fabricMat, darkTrim: darkTrimMat, metal: metalMat };

    // 淺灰色車內頂篷 + 貼頂遮陽板 + 精緻車內中倒後鏡
    const headliner = new THREE.Mesh(
      new THREE.BoxGeometry(1.44, 0.02, 1.88),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 })
    );
    headliner.position.set(0, 1.345, 0.22);
    root.add(headliner);

    const visorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    [-0.38, 0.38].forEach((vx) => {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.14), visorMat);
      visor.position.set(vx, 1.33, -0.63);
      visor.rotation.x = 0.05;
      root.add(visor);
    });

    const mirrorStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), darkTrimMat);
    mirrorStalk.position.set(0, 1.325, -0.69);
    const cabinMirrorBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.044, 0.02), darkTrimMat);
    cabinMirrorBody.position.set(0, 1.298, -0.68);
    const cabinMirrorFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.145, 0.034),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.88, roughness: 0.12 })
    );
    cabinMirrorFace.position.set(0, 1.298, -0.668);
    root.add(mirrorStalk, cabinMirrorBody, cabinMirrorFace);

    // 柔和車廂照明燈 (令皮革座椅、中控台及門板有立體層次)
    const cabinLight = new THREE.PointLight(0xe2e8f0, 0.5, 3.2);
    cabinLight.position.set(0, 1.22, 0.05);
    root.add(cabinLight);

    // 多層次錶台 Dashboard
    const dashLower = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 0.36), dashMat);
    dashLower.position.set(0, 0.68, -0.84);
    const dashUpper = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.42), dashMat);
    dashUpper.position.set(0, 0.86, -0.82);
    const silverStrip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.02, 0.02), silverTrimMat);
    silverStrip.position.set(0, 0.82, -0.61);
    root.add(dashLower, dashUpper, silverStrip);

    // 冷氣出風口 (左、中、右)
    [-0.60, -0.14, 0.14, 0.64].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.025), darkTrimMat);
      vent.position.set(vx, 0.85, -0.615);
      root.add(vent);
    });

    // 右邊司機位儀錶罩 (+X = +0.40 為右軚位置！) + 雙圓發光儀錶貼圖
    const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.14), dashMat);
    clusterHood.position.set(0.40, 0.94, -0.67);
    root.add(clusterHood);

    const clusterTex = createClusterTexture();
    const clusterScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.125),
      new THREE.MeshStandardMaterial({
        map: clusterTex,
        emissive: 0xffffff,
        emissiveMap: clusterTex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    clusterScreen.position.set(0.40, 0.94, -0.598);
    clusterScreen.rotation.x = -0.10;
    root.add(clusterScreen);

    // 中控觸控螢幕 (清晰貼於錶台前方，微朝右軚司機位傾斜)
    const infoBezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.02), darkTrimMat);
    infoBezel.position.set(0, 0.89, -0.60);
    infoBezel.rotation.set(-0.10, 0.10, 0);
    const infoTex = createInfotainmentTexture();
    const infoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.255, 0.138),
      new THREE.MeshStandardMaterial({
        map: infoTex,
        emissive: 0xffffff,
        emissiveMap: infoTex,
        emissiveIntensity: 0.55,
      })
    );
    infoScreen.position.set(0.001, 0.89, -0.588);
    infoScreen.rotation.set(-0.10, 0.10, 0);
    root.add(infoBezel, infoScreen);

    // 中央波箱鞍座、手枕、自動波棍及手掣
    const consoleTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 1.16), dashMat);
    consoleTunnel.position.set(0, 0.45, -0.16);
    root.add(consoleTunnel);

    const centerArmrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.38), leatherMat);
    centerArmrest.position.set(0, 0.62, 0.19);
    root.add(centerArmrest);

    const gearBoot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.12), darkTrimMat);
    gearBoot.position.set(-0.02, 0.59, -0.35);
    const gearStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), metalMat);
    gearStem.position.set(-0.02, 0.66, -0.35);
    gearStem.rotation.x = 0.08;
    const gearKnob = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.075), leatherMat);
    gearKnob.position.set(-0.02, 0.72, -0.34);
    root.add(gearBoot, gearStem, gearKnob);

    const hbLever = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.24), darkTrimMat);
    hbLever.position.set(0.08, 0.61, -0.06);
    hbLever.rotation.x = 0.18;
    root.add(hbLever);

    // 轉向柱 + 左右撥桿 (香港右軚：右邊指揮燈桿、左邊水撥桿)
    const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.22, 12), dashMat);
    steerCol.rotation.x = Math.PI / 2 - 0.35;
    steerCol.position.set(0.40, 0.87, -0.60);
    root.add(steerCol);

    [-0.10, 0.10].forEach((sx) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.13, 8), darkTrimMat);
      stalk.rotation.z = Math.PI / 2;
      stalk.position.set(0.40 + sx, 0.895, -0.57);
      root.add(stalk);
    });

    // 3D 車內右軚三幅式運動軚盤 (會隨玩家扭軚實時轉動！)
    cockpitWheelMesh = new THREE.Group();
    cockpitWheelMesh.position.set(0.40, 0.895, -0.51);
    cockpitWheelMesh.rotation.x = -0.35;

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.024, 14, 32),
      leatherMat
    );
    const spokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.034, 0.022), silverTrimMat);
    spokeLeft.position.set(-0.095, -0.01, 0);
    spokeLeft.rotation.z = 0.1;
    const spokeRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.034, 0.022), silverTrimMat);
    spokeRight.position.set(0.095, -0.01, 0);
    spokeRight.rotation.z = -0.1;
    const spokeBottom = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.022), silverTrimMat);
    spokeBottom.position.set(0, -0.09, 0);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.036, 20), leatherMat);
    hub.rotation.x = Math.PI / 2;
    const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 8, 20), metalMat);
    hubRing.position.set(0, 0, 0.02);

    const topMark = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.052, 0.052),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    topMark.position.set(0, 0.17, 0);
    cockpitWheelMesh.add(rim, spokeLeft, spokeRight, spokeBottom, hub, hubRing, topMark);
    root.add(cockpitWheelMesh);

    // 左右前排立體桶形座椅 (左乘客 x = -0.40，右軚司機 x = +0.40)
    const passengerSeat = createBucketSeat(-0.40, seatMats);
    const driverSeat = createBucketSeat(0.40, seatMats);
    driverHeadrest = driverSeat.headrestGroup;
    root.add(passengerSeat.seat, driverSeat.seat);

    // 立體後排三座位長椅 + 三個低矮頭枕 + 車尾置物架
    const rearCushion = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.16, 0.48), leatherMat);
    rearCushion.position.set(0, 0.48, 0.84);
    rearCushion.rotation.x = 0.06;
    root.add(rearCushion);

    const rearCenterPad = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.025, 0.36), fabricMat);
    rearCenterPad.position.set(0, 0.562, 0.83);
    rearCenterPad.rotation.x = 0.06;
    root.add(rearCenterPad);

    const rearBackrest = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.52, 0.12), leatherMat);
    rearBackrest.position.set(0, 0.78, 1.09);
    rearBackrest.rotation.x = -0.20;
    root.add(rearBackrest);

    [-0.44, 0.44].forEach((rx) => {
      const rPad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.025), fabricMat);
      rPad.position.set(rx, 0.78, 1.028);
      rPad.rotation.x = -0.20;
      root.add(rPad);
    });

    // 後排坐墊分格條及圓頂低矮頭枕 (保持後窗視野開揚)
    [-0.44, 0, 0.44].forEach((hx) => {
      [-0.055, 0.055].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), metalMat);
        post.position.set(hx + px, 1.00, 1.15);
        root.add(post);
      });
      const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.08), leatherMat);
      rHead.position.set(hx, 1.055, 1.15);
      const rHeadCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.235, 10), leatherMat);
      rHeadCap.rotation.z = Math.PI / 2;
      rHeadCap.position.set(hx, 1.10, 1.15);
      root.add(rHead, rHeadCap);
    });

    const parcelShelf = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 0.36), fabricMat);
    parcelShelf.position.set(0, 0.84, 1.32);
    root.add(parcelShelf);
  }

  // 4. 左右側倒後鏡外殼 + 門柄 (學泊車睇位參考物)
  const mirrorMat = paintMat;
  const glassMirrorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 });
  [-1, 1].forEach((side) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(side * 0.95, 0.93, -0.74);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.07), darkTrimMat);
    arm.position.set(-side * 0.11, -0.055, 0);
    arm.rotation.z = side * 0.35;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.11), mirrorMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.09), glassMirrorMat);
    face.position.set(0, 0, 0.057);
    mGroup.add(arm, shell, face);
    root.add(mGroup);

    // 前後車門手把
    const handle1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.15), darkTrimMat);
    handle1.position.set(side * 0.89, 0.78, -0.02);
    const handle2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.15), darkTrimMat);
    handle2.position.set(side * 0.89, 0.79, 0.82);
    root.add(handle1, handle2);
  });

  // 5. 車燈系統：頭燈、煞車尾燈、倒車白燈、左右指揮燈
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: isParkedNPC ? 0.05 : 0.7,
  });
  [-0.64, 0.64].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), headLightMat);
    hl.position.set(lx, 0.66, -2.13);
    root.add(hl);
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.2,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
  });
  const blinkerLeftMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
  });
  const blinkerRightMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
  });

  [-0.64, 0.64].forEach((lx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), brakeLightMat);
    tl.position.set(lx, 0.70, 2.13);
    root.add(tl);

    // 倒車白燈
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.065), reverseLightMat);
    rl.position.set(lx * 0.78, 0.68, 2.132);
    root.add(rl);
  });

  // 前後左右指揮燈
  const blFL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.07), blinkerLeftMat);
  blFL.position.set(-0.82, 0.66, -2.12);
  const blRL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.07), blinkerLeftMat);
  blRL.position.set(-0.82, 0.70, 2.12);

  const blFR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.07), blinkerRightMat);
  blFR.position.set(0.82, 0.66, -2.12);
  const blRR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.07), blinkerRightMat);
  blRR.position.set(0.82, 0.70, 2.12);
  root.add(blFL, blRL, blFR, blRR);

  // 6. 香港車牌 (前白底黑字、後黃底黑字！) 及 紅字白底「學」牌
  const frontPlateTex = createPlateTexture(plateText, false);
  const rearPlateTex = createPlateTexture(plateText, true);

  const frontPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.13),
    new THREE.MeshBasicMaterial({ map: frontPlateTex })
  );
  frontPlate.position.set(0, 0.44, -2.155);
  frontPlate.rotation.y = Math.PI;
  root.add(frontPlate);

  const rearPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.13),
    new THREE.MeshBasicMaterial({ map: rearPlateTex })
  );
  rearPlate.position.set(0, 0.52, 2.155);
  root.add(rearPlate);

  if (isLearner) {
    const lTex = createLPlateTexture();
    const lMat = new THREE.MeshBasicMaterial({ map: lTex, side: THREE.DoubleSide });

    const frontL = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.20), lMat);
    frontL.position.set(0.44, 0.45, -2.158);
    frontL.rotation.y = Math.PI;

    const rearL = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.20), lMat);
    rearL.position.set(0.42, 0.50, 2.158);
    root.add(frontL, rearL);
  }

  // 7. 四個車輪 (前輪帶轉向 Pivot)
  const halfWB = CAR_SPECS.wheelbase / 2;   // 1.30m
  const halfTrack = CAR_SPECS.trackWidth / 2; // 0.77m

  const flPivot = new THREE.Group();
  flPivot.position.set(-halfTrack, CAR_SPECS.wheelRadius, -halfWB);
  const flWheel = createWheelMesh();
  flPivot.add(flWheel);

  const frPivot = new THREE.Group();
  frPivot.position.set(halfTrack, CAR_SPECS.wheelRadius, -halfWB);
  const frWheel = createWheelMesh();
  frPivot.add(frWheel);

  const rlWheel = createWheelMesh();
  rlWheel.position.set(-halfTrack, CAR_SPECS.wheelRadius, halfWB);

  const rrWheel = createWheelMesh();
  rrWheel.position.set(halfTrack, CAR_SPECS.wheelRadius, halfWB);

  root.add(flPivot, frPivot, rlWheel, rrWheel);

  return {
    mesh: root,
    flPivot,
    frPivot,
    wheels: [flWheel, frWheel, rlWheel, rrWheel],
    cockpitWheelMesh,
    driverHeadrest,
    materials: {
      brakeLightMat,
      reverseLightMat,
      blinkerLeftMat,
      blinkerRightMat,
    },
  };
}
