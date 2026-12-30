import * as THREE from 'three';
import { CAR_SPECS, createHKCar } from './carModel.js';
import { CarPhysics } from './physics.js';
import { ParkingEnvironment } from './environment.js';
import { LEVELS } from './levels.js';
import { ParkingAudio } from './audio.js';

const DEFAULT_MIRROR_ANGLES = {
  left: { pitch: -0.12, yaw: Math.PI + 0.16 },
  right: { pitch: -0.12, yaw: Math.PI - 0.16 },
};

const CURB_MIRROR_ANGLES = {
  left: { pitch: -0.30, yaw: Math.PI + 0.05 },
  right: { pitch: -0.30, yaw: Math.PI - 0.05 },
};

const PREFS_STORAGE_KEY = 'hk_rhd_parking_prefs';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

class HKParkingGame {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.audio = new ParkingAudio();
    this.physics = new CarPhysics();

    // 玩家進度與偏好紀錄 (localStorage)
    this.progress = this.loadProgress();
    this.prefs = this.loadPrefs();
    this.physics.autoCenterSteer = this.prefs.autoCenterSteer;
    this.currentLevelIdx = 0;
    this.levelStartTime = performance.now();
    this.holdParkTimer = 0;
    this.levelCompleted = false;

    // 視覺與輔助設定
    this.cameraMode = 'chase'; // 'chase' | 'cockpit' | 'top'
    this.cockpitLookPreset = 'front';
    this.cockpitYawOffset = 0;
    this.cockpitPitchOffset = -0.06;
    this.cockpitTargetYaw = 0;
    this.cockpitTargetPitch = -0.06;
    this.cockpitLeanX = 0;
    this.cockpitLeanZ = 0;
    this.cockpitTargetLeanX = 0;
    this.cockpitTargetLeanZ = 0;
    this.chaseOrbitYaw = 0;
    this.chaseOrbitPitch = 0.46;
    this.chaseDistance = 8.4;

    this.showArcs = true;
    this.showMirrors = true;

    // 指揮燈狀態
    this.blinkerLeft = false;
    this.blinkerRight = false;
    this.blinkerHazard = false;
    this.blinkPhase = 0;

    // 輸入狀態
    this.controls = {
      up: false,
      down: false,
      steerLeft: false,
      steerRight: false,
      targetSteer: null,
    };

    this.initThree();
    this.initMirrorsSystem();
    this.initPlayerCar();
    this.bindUI();
    this.bindInputs();

    this.loadLevel(0);
    this.syncTopLayoutOffsets();

    const topHud = document.getElementById('top-hud');
    if (topHud && typeof ResizeObserver !== 'undefined') {
      this.topHudObserver = new ResizeObserver(() => this.syncTopLayoutOffsets());
      this.topHudObserver.observe(topHud);
    }

    this.lastFrameTime = performance.now();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem('hk_rhd_parking_progress');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  saveProgress(levelId, stars, score) {
    const prev = this.progress[levelId];
    if (!prev || score > prev.score) {
      this.progress[levelId] = { stars, score };
      try {
        localStorage.setItem('hk_rhd_parking_progress', JSON.stringify(this.progress));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  loadPrefs() {
    const defaults = {
      autoCenterSteer: false,
      mirrors: {
        left: { ...DEFAULT_MIRROR_ANGLES.left },
        right: { ...DEFAULT_MIRROR_ANGLES.right },
      },
    };
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        autoCenterSteer: typeof parsed.autoCenterSteer === 'boolean' ? parsed.autoCenterSteer : false,
        mirrors: {
          left: {
            pitch: Number.isFinite(parsed?.mirrors?.left?.pitch) ? parsed.mirrors.left.pitch : defaults.mirrors.left.pitch,
            yaw: Number.isFinite(parsed?.mirrors?.left?.yaw) ? parsed.mirrors.left.yaw : defaults.mirrors.left.yaw,
          },
          right: {
            pitch: Number.isFinite(parsed?.mirrors?.right?.pitch) ? parsed.mirrors.right.pitch : defaults.mirrors.right.pitch,
            yaw: Number.isFinite(parsed?.mirrors?.right?.yaw) ? parsed.mirrors.right.yaw : defaults.mirrors.right.yaw,
          },
        },
      };
    } catch {
      return defaults;
    }
  }

  savePrefs() {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({
        autoCenterSteer: this.physics.autoCenterSteer,
        mirrors: this.prefs.mirrors,
      }));
    } catch {
      // ignore storage quota errors
    }
  }

  applyMirrorAngles() {
    const m = this.prefs.mirrors;
    m.left.pitch = clamp(m.left.pitch, -0.48, 0.12);
    m.left.yaw = clamp(m.left.yaw, Math.PI - 0.45, Math.PI + 0.35);
    m.right.pitch = clamp(m.right.pitch, -0.48, 0.12);
    m.right.yaw = clamp(m.right.yaw, Math.PI - 0.35, Math.PI + 0.45);
    if (this.leftMirrorCam) {
      this.leftMirrorCam.rotation.set(m.left.pitch, m.left.yaw, 0);
    }
    if (this.rightMirrorCam) {
      this.rightMirrorCam.rotation.set(m.right.pitch, m.right.yaw, 0);
    }
  }

  adjustMirror(side, action) {
    const cur = this.prefs.mirrors[side];
    if (!cur) return;
    if (action === 'left') cur.yaw -= 0.04;
    else if (action === 'right') cur.yaw += 0.04;
    else if (action === 'up') cur.pitch += 0.035;
    else if (action === 'down') cur.pitch -= 0.035;
    else if (action === 'curb') {
      cur.pitch = CURB_MIRROR_ANGLES[side].pitch;
      cur.yaw = CURB_MIRROR_ANGLES[side].yaw;
    } else if (action === 'reset') {
      cur.pitch = DEFAULT_MIRROR_ANGLES[side].pitch;
      cur.yaw = DEFAULT_MIRROR_ANGLES[side].yaw;
    }
    this.applyMirrorAngles();
    this.savePrefs();
  }

  initThree() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.autoClear = false;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87b5db);
    this.scene.fog = new THREE.FogExp2(0x87b5db, 0.012);

    this.mainCamera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.1,
      160
    );

    // 燈光設定
    this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.05);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    this.dirLight.position.set(14, 24, 12);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 65;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    this.env = new ParkingEnvironment(this.scene);

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.mainCamera.aspect = window.innerWidth / window.innerHeight;
      this.mainCamera.updateProjectionMatrix();
      this.syncTopLayoutOffsets();
    });
  }

  syncTopLayoutOffsets() {
    const topHud = document.getElementById('top-hud');
    const mirrors = document.getElementById('mirrors-overlay');
    const lookBar = document.getElementById('cockpit-look-bar');
    if (!topHud || !mirrors) return;
    const hudBottom = Math.ceil(topHud.getBoundingClientRect().bottom);
    mirrors.style.top = `${hudBottom + 8}px`;
    const mirrorsH = this.showMirrors ? Math.ceil(mirrors.getBoundingClientRect().height) : 0;
    if (lookBar) {
      lookBar.style.top = `${hudBottom + mirrorsH + 10}px`;
    }
    const toast = document.getElementById('collision-toast');
    if (toast) {
      toast.style.top = `${hudBottom + mirrorsH + 50}px`;
    }
  }

  initPlayerCar() {
    this.playerCar = createHKCar({
      bodyColor: 0x2563eb,
      plateText: 'HK 8168',
      isLearner: true,
      isParkedNPC: false,
    });
    this.scene.add(this.playerCar.mesh);

    // 將三塊真實倒後鏡鏡頭掛載到車身本地座標上
    // 1. 左倒後鏡 (乘客側 x = -0.94, y = 0.93, z = -0.70)，向後偏外望左尾輪與石壆
    this.leftMirrorCam = new THREE.PerspectiveCamera(44, 210 / 116, 0.12, 60);
    this.leftMirrorCam.position.set(-0.96, 0.93, -0.68);
    this.leftMirrorCam.rotation.order = 'YXZ';
    this.leftMirrorCam.rotation.set(-0.12, Math.PI + 0.16, 0);
    this.playerCar.mesh.add(this.leftMirrorCam);

    // 2. 右倒後鏡 (香港右軚司機側 x = +0.94, y = 0.93, z = -0.70)，向後偏外望右尾輪與石柱
    this.rightMirrorCam = new THREE.PerspectiveCamera(44, 210 / 116, 0.12, 60);
    this.rightMirrorCam.position.set(0.96, 0.93, -0.68);
    this.rightMirrorCam.rotation.order = 'YXZ';
    this.rightMirrorCam.rotation.set(-0.12, Math.PI - 0.16, 0);
    this.playerCar.mesh.add(this.rightMirrorCam);

    // 3. 中央倒後鏡 / R波廣角後波鏡頭
    this.centerMirrorCam = new THREE.PerspectiveCamera(54, 260 / 116, 0.12, 60);
    this.centerMirrorCam.position.set(0, 1.24, 0.30);
    this.centerMirrorCam.rotation.order = 'YXZ';
    this.centerMirrorCam.rotation.set(-0.08, Math.PI, 0);
    this.playerCar.mesh.add(this.centerMirrorCam);

    this.applyMirrorAngles();
  }

  // 建立水平鏡像反射 RenderTarget 系統 (確保左鏡左邊係馬路、右邊係自己車身，100% 符合真實物理鏡面！)
  initMirrorsSystem() {
    const createMirrorTarget = (w, h) => {
      const rt = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });
      rt.texture.colorSpace = THREE.SRGBColorSpace;
      // 水平鏡像翻轉 UV
      rt.texture.wrapS = THREE.RepeatWrapping;
      rt.texture.repeat.x = -1;
      rt.texture.offset.x = 1;

      const scene = new THREE.Scene();
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.MeshBasicMaterial({ map: rt.texture })
      );
      scene.add(quad);
      return { rt, scene, cam };
    };

    this.mirrorPassLeft = createMirrorTarget(360, 200);
    this.mirrorPassCenter = createMirrorTarget(440, 200);
    this.mirrorPassRight = createMirrorTarget(360, 200);
  }

  loadLevel(idx) {
    this.currentLevelIdx = idx;
    const lv = LEVELS[idx];
    this.levelCompleted = false;
    this.holdParkTimer = 0;
    this.levelStartTime = performance.now();

    // 室內/室外燈光氛圍切換
    if (lv.indoor) {
      this.scene.background.setHex(0x1e2430);
      this.scene.fog.color.setHex(0x1e2430);
      this.scene.fog.density = 0.018;
      this.hemiLight.intensity = 1.25;
      this.dirLight.intensity = 0.85;
    } else {
      this.scene.background.setHex(0x7fb3dc);
      this.scene.fog.color.setHex(0x7fb3dc);
      this.scene.fog.density = 0.01;
      this.hemiLight.intensity = 1.05;
      this.dirLight.intensity = 1.38;
    }

    this.env.buildLevel(lv);

    const prevMode = this.physics.realisticMode;
    const prevCreep = this.physics.creepEnabled;
    const prevAutoCenter = this.physics.autoCenterSteer;
    this.physics.reset(lv.spawn.x, lv.spawn.z, lv.spawn.yaw, lv.spawn.gear || 'D');
    this.physics.realisticMode = prevMode;
    this.physics.creepEnabled = prevCreep;
    this.physics.autoCenterSteer = prevAutoCenter;
    this.controls.targetSteer = null;
    this.chaseOrbitYaw = 0;
    this.chaseOrbitPitch = 0.46;
    this.chaseDistance = 8.4;

    document.body.classList.remove('review-mode');
    document.getElementById('current-level-name').textContent = `${lv.tag}｜${lv.name}`;
    document.getElementById('modal-result').classList.add('hidden');
    document.getElementById('modal-levels').classList.add('hidden');
    document.getElementById('parking-status-card').classList.add('hidden');

    this.syncGearUI();
    this.syncCarTransform();
  }

  bindUI() {
    // 選關卡彈窗
    const btnLevels = document.getElementById('btn-levels');
    btnLevels.addEventListener('click', () => {
      this.renderLevelsModal();
      document.getElementById('modal-levels').classList.remove('hidden');
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      this.loadLevel(this.currentLevelIdx);
    });

    document.getElementById('btn-help').addEventListener('click', () => {
      document.getElementById('modal-help').classList.remove('hidden');
    });

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.add('hidden');
      });
    });

    // 鏡頭切換
    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.setCameraMode(btn.dataset.cam));
    });

    // 右軚司機位擰頭快捷鍵
    document.querySelectorAll('.look-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.setCockpitLook(btn.dataset.look));
    });

    // 輔助線與倒後鏡與聲效開關
    const btnArcs = document.getElementById('btn-toggle-arcs');
    btnArcs.addEventListener('click', () => {
      this.showArcs = !this.showArcs;
      btnArcs.classList.toggle('active', this.showArcs);
    });

    const btnMirrors = document.getElementById('btn-toggle-mirrors');
    btnMirrors.addEventListener('click', () => {
      this.showMirrors = !this.showMirrors;
      btnMirrors.classList.toggle('active', this.showMirrors);
      document.getElementById('mirrors-overlay').classList.toggle('hidden-mirrors', !this.showMirrors);
      this.syncTopLayoutOffsets();
    });

    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', () => {
      const on = this.audio.toggle();
      btnSound.classList.toggle('active', on);
      btnSound.textContent = on ? '聲效 🔊' : '靜音 🔇';
    });

    // 波檔按鈕
    document.querySelectorAll('.gear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.init();
        if (this.physics.setGear(btn.dataset.gear)) {
          this.audio.playGearShift();
          this.syncGearUI();
        }
      });
    });

    // 手掣
    const btnHB = document.getElementById('btn-handbrake');
    btnHB.addEventListener('click', () => {
      this.physics.handbrake = !this.physics.handbrake;
      this.syncGearUI();
    });

    // 操控模式切換 (真車波箱 vs 簡易方向鍵)
    const btnDriveMode = document.getElementById('btn-drive-mode');
    btnDriveMode.addEventListener('click', () => {
      this.physics.realisticMode = !this.physics.realisticMode;
      btnDriveMode.classList.toggle('active', this.physics.realisticMode);
      btnDriveMode.innerHTML = this.physics.realisticMode
        ? '波箱模式：<strong>真車自動波 (D/R + 蠕行)</strong>'
        : '波箱模式：<strong>簡易直覺 (上下鍵直接前後)</strong>';
    });

    const btnCreep = document.getElementById('btn-creep-toggle');
    btnCreep.addEventListener('click', () => {
      this.physics.creepEnabled = !this.physics.creepEnabled;
      btnCreep.classList.toggle('active', this.physics.creepEnabled);
      btnCreep.innerHTML = `自動波慢溜 (Creep)：<strong>${this.physics.creepEnabled ? '開' : '關'}</strong>`;
    });

    const btnAutoCenter = document.getElementById('btn-autocenter-toggle');
    const syncAutoCenterBtn = () => {
      const on = this.physics.autoCenterSteer;
      btnAutoCenter.classList.toggle('active', on);
      btnAutoCenter.innerHTML = `自動回軚：<strong>${on ? '開' : '關'}</strong>`;
    };
    syncAutoCenterBtn();
    btnAutoCenter.addEventListener('click', () => {
      this.physics.autoCenterSteer = !this.physics.autoCenterSteer;
      syncAutoCenterBtn();
      this.savePrefs();
    });

    // 左右側鏡角度調教按鈕 (支援長按連續微調)
    let mirrorRepeatTimer = null;
    const stopMirrorRepeat = () => {
      if (mirrorRepeatTimer !== null) {
        clearInterval(mirrorRepeatTimer);
        mirrorRepeatTimer = null;
      }
    };
    document.querySelectorAll('.mirror-ctrl-btn').forEach((btn) => {
      const side = btn.dataset.mirror;
      const action = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.adjustMirror(side, action);
        if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
          stopMirrorRepeat();
          mirrorRepeatTimer = setInterval(() => this.adjustMirror(side, action), 70);
        }
      });
      btn.addEventListener('pointerup', stopMirrorRepeat);
      btn.addEventListener('pointerleave', stopMirrorRepeat);
      btn.addEventListener('pointercancel', stopMirrorRepeat);
    });
    window.addEventListener('pointerup', stopMirrorRepeat);

    // 指揮燈
    document.getElementById('btn-blink-left').addEventListener('click', () => {
      this.blinkerLeft = !this.blinkerLeft;
      if (this.blinkerLeft) this.blinkerRight = false;
    });
    document.getElementById('btn-blink-right').addEventListener('click', () => {
      this.blinkerRight = !this.blinkerRight;
      if (this.blinkerRight) this.blinkerLeft = false;
    });
    document.getElementById('btn-blink-hazard').addEventListener('click', () => {
      this.blinkerHazard = !this.blinkerHazard;
    });

    // 快速回直軚盤
    document.getElementById('btn-center-steer').addEventListener('click', () => {
      this.physics.steerNormalized = 0;
      this.controls.targetSteer = null;
    });

    // 過關結算按鈕
    document.getElementById('btn-res-cam-chase').addEventListener('click', () => {
      this.setCameraMode('chase');
    });
    document.getElementById('btn-res-cam-top').addEventListener('click', () => {
      this.setCameraMode('top');
    });
    document.getElementById('btn-res-retry').addEventListener('click', () => {
      this.loadLevel(this.currentLevelIdx);
    });
    document.getElementById('btn-res-levels').addEventListener('click', () => {
      document.getElementById('modal-result').classList.add('hidden');
      this.renderLevelsModal();
      document.getElementById('modal-levels').classList.remove('hidden');
    });
    document.getElementById('btn-res-next').addEventListener('click', () => {
      const next = (this.currentLevelIdx + 1) % LEVELS.length;
      this.loadLevel(next);
    });

    // 畫面油門及迫力踏板滑鼠/觸控支援
    const bindPedal = (id, key) => {
      const el = document.getElementById(id);
      const start = (e) => {
        e.preventDefault();
        this.audio.init();
        this.controls[key] = true;
      };
      const end = () => {
        this.controls[key] = false;
      };
      el.addEventListener('pointerdown', start);
      window.addEventListener('pointerup', end);
      el.addEventListener('pointerleave', end);
    };
    bindPedal('pedal-gas', 'up');
    bindPedal('pedal-brake', 'down');
  }

  bindInputs() {
    // 鍵盤操控
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.audio.init();

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          e.preventDefault();
          this.controls.up = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          e.preventDefault();
          this.controls.down = true;
          // 真車模式下若已停定仍長按迫力，貼心提示如何轉 R 波
          if (this.physics.realisticMode && Math.abs(this.physics.speed) < 0.05 && this.physics.gear === 'D') {
            this.flashGearHint();
          }
          break;
        case 'KeyA':
        case 'ArrowLeft':
          e.preventDefault();
          this.controls.targetSteer = null;
          this.controls.steerLeft = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          e.preventDefault();
          this.controls.targetSteer = null;
          this.controls.steerRight = true;
          break;
        case 'KeyX':
          this.physics.steerNormalized = 0;
          this.controls.targetSteer = null;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyF': {
          e.preventDefault();
          const nextG = this.physics.gear === 'R' ? 'D' : 'R';
          if (this.physics.setGear(nextG)) {
            this.audio.playGearShift();
            this.syncGearUI();
          }
          break;
        }
        case 'KeyR':
          if (this.physics.setGear('R')) {
            this.audio.playGearShift();
            this.syncGearUI();
          }
          break;
        case 'KeyP':
          if (this.physics.setGear('P')) {
            this.audio.playGearShift();
            this.syncGearUI();
          }
          break;
        case 'KeyN':
          if (this.physics.setGear('N')) {
            this.audio.playGearShift();
            this.syncGearUI();
          }
          break;
        case 'Space':
          e.preventDefault();
          this.physics.handbrake = !this.physics.handbrake;
          this.syncGearUI();
          break;
        case 'Digit1':
          this.setCameraMode('chase');
          break;
        case 'Digit2':
          this.setCameraMode('cockpit');
          break;
        case 'Digit3':
          this.setCameraMode('top');
          break;
        case 'KeyG':
          document.getElementById('btn-toggle-arcs').click();
          break;
        case 'KeyM':
          document.getElementById('btn-toggle-mirrors').click();
          break;
        case 'KeyH':
          document.getElementById('modal-help').classList.toggle('hidden');
          break;
        case 'Backspace':
          this.loadLevel(this.currentLevelIdx);
          break;
        // 右軚司機位快速擰頭睇位
        case 'KeyQ':
          if (this.cameraMode === 'cockpit') this.setCockpitLook('leftMirror');
          break;
        case 'KeyC':
          if (this.cameraMode === 'cockpit') this.setCockpitLook('front');
          break;
        case 'KeyE':
          if (this.cameraMode === 'cockpit') this.setCockpitLook('rightMirror');
          break;
        case 'KeyV':
          if (this.cameraMode === 'cockpit') this.setCockpitLook('rearLook');
          break;
        case 'Comma':
          document.getElementById('btn-blink-left').click();
          break;
        case 'Period':
          document.getElementById('btn-blink-right').click();
          break;
        case 'Slash':
          document.getElementById('btn-blink-hazard').click();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.controls.up = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.controls.down = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.controls.steerLeft = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.controls.steerRight = false;
          break;
      }
    });

    // 右下角互動軚盤滑鼠/觸控旋轉拖曳
    const wheelArea = document.getElementById('steering-wheel-area');
    let wheelDragging = false;
    let lastPointerAngle = 0;

    const getAngleFromCenter = (clientX, clientY) => {
      const rect = wheelArea.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return Math.atan2(clientY - cy, clientX - cx);
    };

    wheelArea.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.init();
      wheelDragging = true;
      wheelArea.setPointerCapture(e.pointerId);
      lastPointerAngle = getAngleFromCenter(e.clientX, e.clientY);
      this.controls.targetSteer = this.physics.steerNormalized;
    });

    wheelArea.addEventListener('pointermove', (e) => {
      if (!wheelDragging) return;
      const curAngle = getAngleFromCenter(e.clientX, e.clientY);
      let delta = normalizeAngle(curAngle - lastPointerAngle);
      lastPointerAngle = curAngle;
      // 順時針拖曳 (delta > 0) = 右扭 (steerNormalized 減少)；逆時針 (delta < 0) = 左扭
      const maxVisualRad = CAR_SPECS.maxWheelTurns * Math.PI * 2; // 1.5 圈 = 3π rad
      const nextSteer = (this.controls.targetSteer ?? this.physics.steerNormalized) - delta / maxVisualRad;
      this.controls.targetSteer = Math.max(-1, Math.min(1, nextSteer));
    });

    const stopWheelDrag = () => {
      if (!wheelDragging) return;
      wheelDragging = false;
      this.controls.targetSteer = null;
    };
    wheelArea.addEventListener('pointerup', stopWheelDrag);
    wheelArea.addEventListener('pointercancel', stopWheelDrag);

    // 3D 畫面滑鼠拖曳旋轉觀察視角 / 滾輪縮放
    let viewDragging = false;
    let prevX = 0;
    let prevY = 0;
    const canvas = this.renderer.domElement;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      viewDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!viewDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      if (this.cameraMode === 'chase') {
        this.chaseOrbitYaw -= dx * 0.007;
        this.chaseOrbitPitch = Math.max(0.16, Math.min(1.25, this.chaseOrbitPitch + dy * 0.006));
      } else if (this.cameraMode === 'cockpit') {
        this.cockpitLookPreset = 'free';
        this.cockpitYawOffset = Math.max(-2.6, Math.min(2.6, this.cockpitYawOffset - dx * 0.006));
        this.cockpitPitchOffset = Math.max(-0.5, Math.min(0.4, this.cockpitPitchOffset - dy * 0.005));
        this.cockpitTargetYaw = this.cockpitYawOffset;
        this.cockpitTargetPitch = this.cockpitPitchOffset;
        this.cockpitTargetLeanX = 0;
        this.cockpitTargetLeanZ = 0;
      }
    });

    window.addEventListener('pointerup', () => {
      viewDragging = false;
    });

    canvas.addEventListener('wheel', (e) => {
      if (this.cameraMode === 'chase') {
        this.chaseDistance = Math.max(4.8, Math.min(16, this.chaseDistance + e.deltaY * 0.006));
      }
    }, { passive: true });
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    document.querySelectorAll('.cam-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.cam === mode);
    });
    document.getElementById('cockpit-look-bar').classList.toggle('hidden', mode !== 'cockpit');
    if (this.playerCar?.driverHeadrest) {
      this.playerCar.driverHeadrest.visible = mode !== 'cockpit';
    }
    if (mode === 'cockpit') {
      this.setCockpitLook('front');
      this.cockpitYawOffset = this.cockpitTargetYaw;
      this.cockpitPitchOffset = this.cockpitTargetPitch;
      this.cockpitLeanX = this.cockpitTargetLeanX;
      this.cockpitLeanZ = this.cockpitTargetLeanZ;
    }
  }

  setCockpitLook(preset) {
    this.cockpitLookPreset = preset;
    document.querySelectorAll('.look-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.look === preset);
    });
    // 香港右軚司機坐車廂右邊 (+X = +0.39)：
    // 望左鏡稍微傾左、望右鏡微傾右、擰頭望後窗向中間微傾避開右B柱
    if (preset === 'front') {
      this.cockpitTargetYaw = 0;
      this.cockpitTargetPitch = -0.06;
      this.cockpitTargetLeanX = 0;
      this.cockpitTargetLeanZ = 0;
    } else if (preset === 'leftMirror') {
      this.cockpitTargetYaw = 0.58;
      this.cockpitTargetPitch = -0.07;
      this.cockpitTargetLeanX = -0.06;
      this.cockpitTargetLeanZ = -0.06;
    } else if (preset === 'rightMirror') {
      this.cockpitTargetYaw = -0.52;
      this.cockpitTargetPitch = -0.09;
      this.cockpitTargetLeanX = 0.05;
      this.cockpitTargetLeanZ = -0.05;
    } else if (preset === 'rearLook') {
      this.cockpitTargetYaw = 2.65;
      this.cockpitTargetPitch = -0.06;
      this.cockpitTargetLeanX = -0.18;
      this.cockpitTargetLeanZ = 0.04;
    }
  }

  syncGearUI() {
    document.querySelectorAll('.gear-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.gear === this.physics.gear);
    });

    const hb = document.getElementById('btn-handbrake');
    hb.classList.toggle('engaged', this.physics.handbrake);
    hb.textContent = this.physics.handbrake ? '⚠️ 手掣已拉起 [Space]' : '手掣已鬆 [Space]';

    // 入 R 波時，中鏡自動開啟倒車標尺線及略微向下俯視車尾泵把
    const isRev = this.physics.gear === 'R';
    document.getElementById('backup-cam-lines').classList.toggle('active', isRev);
    if (this.centerMirrorCam) {
      if (isRev) {
        this.centerMirrorCam.position.set(0, 0.92, 2.12);
        this.centerMirrorCam.rotation.set(-0.28, Math.PI, 0);
        this.centerMirrorCam.fov = 78;
      } else {
        this.centerMirrorCam.position.set(0, 1.24, 0.30);
        this.centerMirrorCam.rotation.set(-0.08, Math.PI, 0);
        this.centerMirrorCam.fov = 54;
      }
      this.centerMirrorCam.updateProjectionMatrix();
    }
  }

  flashCollisionToast(label) {
    const el = document.getElementById('collision-toast');
    el.textContent = `⚠️ 擦撞「${label}」！請停定轉波修正方向`;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  flashGearHint() {
    const el = document.getElementById('gear-hint-toast');
    el.classList.remove('hidden');
    clearTimeout(this.gearHintTimer);
    this.gearHintTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  renderLevelsModal() {
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';
    LEVELS.forEach((lv, idx) => {
      const rec = this.progress[lv.id];
      const starsStr = rec ? '⭐'.repeat(rec.stars) + ` (${rec.score}分)` : '未挑戰';
      const card = document.createElement('div');
      card.className = `level-card ${idx === this.currentLevelIdx ? 'current' : ''}`;
      card.innerHTML = `
        <div>
          <div class="level-top">
            <span class="level-tag">${lv.tag}</span>
            <span class="level-stars">${starsStr}</span>
          </div>
          <h3 style="margin-top:8px">${lv.name}</h3>
          <p style="margin-top:6px">${lv.desc}</p>
        </div>
        <button class="hud-btn primary" style="width:100%;margin-top:6px">進入訓練</button>
      `;
      card.addEventListener('click', () => this.loadLevel(idx));
      grid.appendChild(card);
    });
  }

  syncCarTransform() {
    const mesh = this.playerCar.mesh;
    mesh.position.set(this.physics.x, 0, this.physics.z);
    mesh.rotation.y = this.physics.yaw;

    // 前輪轉向與四輪滾動動畫
    this.playerCar.flPivot.rotation.y = this.physics.steerAngle;
    this.playerCar.frPivot.rotation.y = this.physics.steerAngle;
    for (const w of this.playerCar.wheels) {
      w.rotation.x = -this.physics.wheelSpin;
    }

    // 3D 車廂內右軚軚盤同步旋轉 (左扭 steerNormalized > 0 時逆時針轉)
    const wheelVisualRad = this.physics.steerNormalized * CAR_SPECS.maxWheelTurns * Math.PI * 2;
    if (this.playerCar.cockpitWheelMesh) {
      this.playerCar.cockpitWheelMesh.rotation.z = wheelVisualRad;
    }

    // 車尾煞車燈、倒車白燈與指揮燈閃爍
    const mats = this.playerCar.materials;
    const braking = this.physics.brakeInput > 0.1 || this.physics.gear === 'P' || this.physics.handbrake;
    mats.brakeLightMat.emissiveIntensity = braking ? 1.4 : 0.22;
    mats.reverseLightMat.emissiveIntensity = this.physics.gear === 'R' ? 1.2 : 0.0;

    const blinkOn = Math.sin(this.blinkPhase * Math.PI * 2) > 0;
    const leftLit = (this.blinkerLeft || this.blinkerHazard) && blinkOn;
    const rightLit = (this.blinkerRight || this.blinkerHazard) && blinkOn;
    mats.blinkerLeftMat.emissiveIntensity = leftLit ? 1.5 : 0.0;
    mats.blinkerRightMat.emissiveIntensity = rightLit ? 1.5 : 0.0;

    document.getElementById('btn-blink-left').classList.toggle('blinking', leftLit);
    document.getElementById('btn-blink-right').classList.toggle('blinking', rightLit);
    document.getElementById('btn-blink-hazard').classList.toggle('blinking', this.blinkerHazard && blinkOn);
  }

  updateMainCamera(dt) {
    const cx = this.physics.x;
    const cz = this.physics.z;
    const yaw = this.physics.yaw;

    if (this.cameraMode === 'cockpit') {
      // 平滑擰頭與自然身體前/側傾
      const t = Math.min(1, dt * 11);
      this.cockpitYawOffset += (this.cockpitTargetYaw - this.cockpitYawOffset) * t;
      this.cockpitPitchOffset += (this.cockpitTargetPitch - this.cockpitPitchOffset) * t;
      this.cockpitLeanX += (this.cockpitTargetLeanX - this.cockpitLeanX) * t;
      this.cockpitLeanZ += (this.cockpitTargetLeanZ - this.cockpitLeanZ) * t;

      // 香港右軚第一身司機視角：本地座標 (0.39 + leanX, 1.24, 0.02 + leanZ)
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);

      const localX = 0.39 + this.cockpitLeanX;
      const localZ = 0.02 + this.cockpitLeanZ;
      const eyeX = cx + rx * localX - fx * localZ;
      const eyeY = 1.24;
      const eyeZ = cz + rz * localX - fz * localZ;

      this.mainCamera.fov = 72;
      this.mainCamera.updateProjectionMatrix();
      this.mainCamera.position.set(eyeX, eyeY, eyeZ);
      this.mainCamera.rotation.order = 'YXZ';
      this.mainCamera.rotation.y = yaw + this.cockpitYawOffset;
      this.mainCamera.rotation.x = this.cockpitPitchOffset;
      this.mainCamera.rotation.z = 0;
    } else if (this.cameraMode === 'top') {
      // 上帝鳥瞰睇位視角
      this.mainCamera.fov = 50;
      this.mainCamera.updateProjectionMatrix();
      this.mainCamera.position.set(cx, 17.5, cz + 0.01);
      this.mainCamera.rotation.order = 'YXZ';
      this.mainCamera.rotation.set(-Math.PI / 2, yaw, 0);
    } else {
      // 3D 追尾視角 (支援滑鼠自由環繞觀察車頭外拋與車尾距離)
      this.mainCamera.fov = 56;
      this.mainCamera.updateProjectionMatrix();

      const camAngle = yaw + this.chaseOrbitYaw;
      const horizDist = Math.cos(this.chaseOrbitPitch) * this.chaseDistance;
      const height = Math.sin(this.chaseOrbitPitch) * this.chaseDistance + 0.9;

      // 車後方為 +sin(camAngle), +cos(camAngle)
      const targetCamX = cx + Math.sin(camAngle) * horizDist;
      const targetCamZ = cz + Math.cos(camAngle) * horizDist;

      const lerp = Math.min(1, dt * 10);
      this.mainCamera.position.x += (targetCamX - this.mainCamera.position.x) * lerp;
      this.mainCamera.position.y += (height - this.mainCamera.position.y) * lerp;
      this.mainCamera.position.z += (targetCamZ - this.mainCamera.position.z) * lerp;
      this.mainCamera.lookAt(cx, 0.75, cz);
    }
  }

  evaluateParking(dt) {
    if (this.levelCompleted) return false;
    const lv = LEVELS[this.currentLevelIdx];
    const t = lv.target;
    if (!t) return false;

    const dx = this.physics.x - t.x;
    const dz = this.physics.z - t.z;
    const distErr = Math.hypot(dx, dz);

    let angleErr = Math.abs(normalizeAngle(this.physics.yaw - t.yaw));
    let wrongWay = false;

    if (t.allowBothHeadings) {
      const oppErr = Math.abs(normalizeAngle(this.physics.yaw - (t.yaw + Math.PI)));
      angleErr = Math.min(angleErr, oppErr);
    } else if (angleErr > Math.PI / 2) {
      wrongWay = true;
    }

    const angleDeg = (angleErr * 180) / Math.PI;
    const nearBay = distErr < 2.3;
    const card = document.getElementById('parking-status-card');

    if (!nearBay) {
      card.classList.add('hidden');
      this.holdParkTimer = 0;
      return false;
    }

    card.classList.remove('hidden');
    document.getElementById('metric-dist').textContent = `${Math.round(distErr * 100)} cm`;
    document.getElementById('metric-angle').textContent = `${angleDeg.toFixed(1)}°`;
    document.getElementById('metric-dir').textContent = wrongWay ? '❌ 掉轉咗車頭' : '✅ 正確';

    // 合格門檻：中心偏差 <= 48cm，角度偏差 <= 9°，且車向正確
    const isAligned = !wrongWay && distErr <= 0.48 && angleDeg <= 9.0;
    card.classList.toggle('ready-good', isAligned);

    if (isAligned) {
      const isStopped = Math.abs(this.physics.speed) < 0.12;
      const inParkGear = this.physics.gear === 'P';

      if (inParkGear && isStopped) {
        document.getElementById('hold-progress-bar').style.width = '100%';
        this.completeLevel(distErr, angleDeg);
      } else {
        document.getElementById('hold-progress-bar').style.width = '0%';
        document.getElementById('parking-status-title').textContent = '✅ 已入格仔！按 [P] 入泊車波確認完成';
        document.getElementById('parking-status-sub').textContent =
          '可繼續微調位置；滿意後停定並按 [P]（或點右邊 P 波）查看泊車結果';
      }
    } else {
      this.holdParkTimer = 0;
      document.getElementById('hold-progress-bar').style.width = '0%';
      document.getElementById('parking-status-title').textContent = wrongWay
        ? '⚠️ 車頭方向相反！請留意地上綠色箭嘴方向'
        : '正在泊入目標車位... 請微調置中與角度';
      document.getElementById('parking-status-sub').textContent =
        '合格標準：位置誤差 ≤ 48 cm 及 車身角度 ≤ 9°';
    }

    return isAligned;
  }

  completeLevel(distErr, angleDeg) {
    this.levelCompleted = true;
    this.audio.playSuccess();

    document.getElementById('parking-status-card').classList.add('hidden');
    document.body.classList.add('review-mode');
    this.setCameraMode('chase');
    this.chaseOrbitPitch = 0.85;
    this.chaseOrbitYaw = 0.45;
    this.chaseDistance = 7.4;

    const lv = LEVELS[this.currentLevelIdx];
    const elapsedSec = Math.round((performance.now() - this.levelStartTime) / 1000);

    // 計算分數 (滿分 100)
    const distPenalty = Math.max(0, (distErr * 100 - 6) * 0.35);
    const anglePenalty = Math.max(0, (angleDeg - 1.0) * 1.6);
    const bumpPenalty = this.physics.bumpCount * 15;
    const score = Math.max(40, Math.min(100, Math.round(100 - distPenalty - anglePenalty - bumpPenalty)));

    let stars = 1;
    let title = '勉強泊入（仍需多練）';
    let comment = '雖然泊咗入去，但有擦撞或者偏歪，考牌官會肥佬㗎！再試多次？';

    if (this.physics.bumpCount === 0 && score >= 88) {
      stars = 3;
      title = '香港泊車師傅級！一Take合格！';
      comment = '零擦撞兼車身置中筆直，就算泊銅鑼灣同領展窄場都完全難唔到你！';
    } else if (this.physics.bumpCount === 0 && score >= 72) {
      stars = 2;
      title = '泊車合格！表現穩陣';
      comment = '全程零擦撞安全泊入！只要再執靚少少置中度就攞滿分三星！';
    }

    this.saveProgress(lv.id, stars, score);

    document.getElementById('res-stars').textContent = '⭐'.repeat(stars);
    document.getElementById('res-title').textContent = title;
    document.getElementById('res-comment').textContent = comment;
    document.getElementById('res-score').textContent = `${score} 分`;
    document.getElementById('res-offset').textContent = `${Math.round(distErr * 100)} cm`;
    document.getElementById('res-angle').textContent = `${angleDeg.toFixed(1)}°`;
    document.getElementById('res-bumps').textContent = `${this.physics.bumpCount} 次`;
    document.getElementById('res-shifts').textContent = `${Math.max(1, this.physics.shiftCount)} 手`;
    document.getElementById('res-time').textContent = `${elapsedSec} 秒`;

    document.getElementById('modal-result').classList.remove('hidden');
  }

  updateHUD() {
    // 車速與踏板
    const kmh = Math.round(Math.abs(this.physics.speed) * 3.6);
    document.getElementById('speed-val').textContent = kmh;
    document.getElementById('gas-fill').style.height = `${this.physics.throttleInput * 100}%`;
    document.getElementById('brake-fill').style.height = `${this.physics.brakeInput * 100}%`;
    document.getElementById('bump-count').textContent = this.physics.bumpCount;

    // 6 區雷達燈號
    const mapLevelClass = (d) => {
      if (d > 1.55) return '';
      if (d > 0.95) return 'lv-green';
      if (d > 0.50) return 'lv-yellow';
      if (d > 0.26) return 'lv-orange';
      return 'lv-red';
    };

    ['fl', 'fm', 'fr', 'rl', 'rm', 'rr'].forEach((k) => {
      const el = document.getElementById(`sen-${k}`);
      el.className = `sensor-arc ${el.classList[1]} ${mapLevelClass(this.physics.sensors[k])}`.trim();
    });

    const minD = this.physics.sensors.minDist;
    const distEl = document.getElementById('radar-min-dist');
    if (minD > 2.0) {
      distEl.textContent = '安全 (>2.0m)';
      distEl.style.color = '#4ade80';
    } else {
      const cm = Math.max(1, Math.round(minD * 100));
      distEl.textContent = `${cm} cm`;
      distEl.style.color = minD < 0.3 ? '#ef4444' : minD < 0.7 ? '#f59e0b' : '#eab308';
    }

    // 軚盤 SVG 旋轉角度與圈數顯示
    // 注意：steerNormalized > 0 為左扭 (SVG 逆時針 rotate 負角度)
    const turns = this.physics.steerNormalized * CAR_SPECS.maxWheelTurns;
    const svgDeg = -turns * 360;
    document.getElementById('steering-wheel-svg').style.transform = `rotate(${svgDeg.toFixed(1)}deg)`;

    const steerLabel = document.getElementById('steer-text');
    if (Math.abs(turns) < 0.05) {
      steerLabel.textContent = '直軚 (0.0 圈)';
      steerLabel.style.color = '#4ade80';
    } else if (turns > 0) {
      steerLabel.textContent = `左軚 ${turns.toFixed(1)} 圈`;
      steerLabel.style.color = '#38bdf8';
    } else {
      steerLabel.textContent = `右軚 ${Math.abs(turns).toFixed(1)} 圈`;
      steerLabel.style.color = '#fbbf24';
    }

    // 底部轉向橫條 (左扭靠左，右扭靠右)
    const pct = 50 - this.physics.steerNormalized * 46;
    document.getElementById('steer-bar-indicator').style.left = `calc(${pct}% - 5px)`;

    // 師傅即時口訣更新
    const lv = LEVELS[this.currentLevelIdx];
    if (lv.getTip) {
      const tip = lv.getTip(this.physics);
      document.getElementById('instructor-step').textContent = tip.step;
      document.getElementById('instructor-text').textContent = tip.text;
    }
  }

  renderMirrors() {
    if (!this.showMirrors || this.levelCompleted) return;

    // 渲染期間隱藏地面預測軌跡線，令倒後鏡畫面更逼真清晰
    const prevArcVis = this.env.arcsGroup.visible;
    this.env.arcsGroup.visible = false;

    const renderToMirror = (cam, pass, domId) => {
      const box = document.getElementById(domId);
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // 1. 先將 3D 場景渲染至離屏紋理 (已設定水平鏡像 UV 翻轉)
      this.renderer.setRenderTarget(pass.rt);
      this.renderer.setViewport(0, 0, pass.rt.width, pass.rt.height);
      this.renderer.setScissorTest(false);
      this.renderer.clear();
      this.renderer.render(this.scene, cam);

      // 2. 將鏡像紋理繪製到螢幕對應的倒後鏡框座標內
      this.renderer.setRenderTarget(null);
      const glY = window.innerHeight - rect.bottom;
      this.renderer.setViewport(rect.left, glY, rect.width, rect.height);
      this.renderer.setScissor(rect.left, glY, rect.width, rect.height);
      this.renderer.setScissorTest(true);
      this.renderer.clearDepth();
      this.renderer.render(pass.scene, pass.cam);
    };

    renderToMirror(this.leftMirrorCam, this.mirrorPassLeft, 'mirror-left-box');
    renderToMirror(this.centerMirrorCam, this.mirrorPassCenter, 'mirror-center-box');
    renderToMirror(this.rightMirrorCam, this.mirrorPassRight, 'mirror-right-box');

    this.renderer.setScissorTest(false);
    this.env.arcsGroup.visible = prevArcVis;
  }

  animate(now) {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    this.blinkPhase = (this.blinkPhase + dt * 1.35) % 1;

    if (!this.levelCompleted) {
      const physRes = this.physics.update(dt, this.controls, this.env.colliders);
      if (physRes.triggeredBump) {
        this.audio.playCollision();
        this.flashCollisionToast(physRes.hitLabel);
      }
    }

    this.syncCarTransform();
    this.env.updateTrajectoryArcs(this.physics, this.showArcs);

    const isAligned = this.evaluateParking(dt);
    this.env.update(dt, isAligned);
    this.updateMainCamera(dt);
    this.updateHUD();

    const blinkerAny = this.blinkerLeft || this.blinkerRight || this.blinkerHazard;
    this.audio.update(dt, this.physics.sensors.minDist, this.physics.gear, blinkerAny);

    // 主畫面全屏渲染
    this.renderer.setRenderTarget(null);
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    this.renderer.setScissorTest(false);
    this.renderer.clear();
    this.renderer.render(this.scene, this.mainCamera);

    // 疊加三塊實時 3D 倒後鏡
    this.renderMirrors();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new HKParkingGame();
});
