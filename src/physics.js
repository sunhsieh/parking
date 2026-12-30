import { CAR_SPECS } from './carModel.js';

// 2D OBB (有向包圍盒) 分離軸定理 (SAT) 碰撞檢測，返回最小推出向量 MTV 或 null
export function testOBBOverlap(a, b) {
  const axes = [
    { x: Math.cos(a.yaw), z: -Math.sin(a.yaw) },  // A right
    { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) }, // A forward
    { x: Math.cos(b.yaw), z: -Math.sin(b.yaw) },  // B right
    { x: -Math.sin(b.yaw), z: -Math.cos(b.yaw) }, // B forward
  ];

  const aCorners = getOBBCorners(a);
  const bCorners = getOBBCorners(b);

  let minOverlap = Infinity;
  let smallestAxis = null;

  for (const axis of axes) {
    let minA = Infinity, maxA = -Infinity;
    for (const c of aCorners) {
      const p = c.x * axis.x + c.z * axis.z;
      if (p < minA) minA = p;
      if (p > maxA) maxA = p;
    }

    let minB = Infinity, maxB = -Infinity;
    for (const c of bCorners) {
      const p = c.x * axis.x + c.z * axis.z;
      if (p < minB) minB = p;
      if (p > maxB) maxB = p;
    }

    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) {
      return null; // 有分離軸，無碰撞
    }
    if (overlap < minOverlap) {
      minOverlap = overlap;
      smallestAxis = axis;
    }
  }

  // 確保推出方向由 B 指向 A
  const dx = a.cx - b.cx;
  const dz = a.cz - b.cz;
  const sign = (dx * smallestAxis.x + dz * smallestAxis.z) >= 0 ? 1 : -1;

  return {
    overlap: minOverlap,
    nx: smallestAxis.x * sign,
    nz: smallestAxis.z * sign,
  };
}

export function getOBBCorners(box) {
  const rx = Math.cos(box.yaw);
  const rz = -Math.sin(box.yaw);
  const fx = -Math.sin(box.yaw);
  const fz = -Math.cos(box.yaw);

  return [
    { x: box.cx + rx * box.halfW + fx * box.halfL, z: box.cz + rz * box.halfW + fz * box.halfL }, // 右前
    { x: box.cx - rx * box.halfW + fx * box.halfL, z: box.cz - rz * box.halfW + fz * box.halfL }, // 左前
    { x: box.cx - rx * box.halfW - fx * box.halfL, z: box.cz - rz * box.halfW - fz * box.halfL }, // 左後
    { x: box.cx + rx * box.halfW - fx * box.halfL, z: box.cz + rz * box.halfW - fz * box.halfL }, // 右後
  ];
}

// 2D 射線對 OBB 求交距離 (用於泊車超聲波雷達)
function raycastOBB(ox, oz, dx, dz, maxDist, box) {
  // 轉換至 box 本地座標
  const relX = ox - box.cx;
  const relZ = oz - box.cz;
  const rx = Math.cos(box.yaw);
  const rz = -Math.sin(box.yaw);
  const fx = -Math.sin(box.yaw);
  const fz = -Math.cos(box.yaw);

  const localOriginX = relX * rx + relZ * rz;
  const localOriginY = relX * fx + relZ * fz;
  const localDirX = dx * rx + dz * rz;
  const localDirY = dx * fx + dz * fz;

  let tmin = 0;
  let tmax = maxDist;

  if (Math.abs(localDirX) < 1e-6) {
    if (localOriginX < -box.halfW || localOriginX > box.halfW) return Infinity;
  } else {
    const t1 = (-box.halfW - localOriginX) / localDirX;
    const t2 = (box.halfW - localOriginX) / localDirX;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));
    if (tmin > tmax) return Infinity;
  }

  if (Math.abs(localDirY) < 1e-6) {
    if (localOriginY < -box.halfL || localOriginY > box.halfL) return Infinity;
  } else {
    const t1 = (-box.halfL - localOriginY) / localDirY;
    const t2 = (box.halfL - localOriginY) / localDirY;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));
    if (tmin > tmax) return Infinity;
  }

  return tmin >= 0 && tmin <= maxDist ? tmin : Infinity;
}

export class CarPhysics {
  constructor() {
    this.maxSteerRad = (CAR_SPECS.maxSteerDeg * Math.PI) / 180;
    this.reset(0, 0, 0, 'D');
  }

  reset(x = 0, z = 0, yaw = 0, startGear = 'D') {
    this.x = x;           // 車身幾何中心 X
    this.z = z;           // 車身幾何中心 Z
    this.yaw = yaw;       // 航向角 (rad)，0 = 朝向 -Z
    this.speed = 0;       // 後軸線速度 (m/s)，正數前進，負數倒車
    this.steerNormalized = 0; // -1 (左盡? 注意：+1 = 左盡 +maxSteerRad，-1 = 右盡 -maxSteerRad)
    // 統一約定：steerAngle > 0 為左轉 (逆時針 yaw 增加)，steerAngle < 0 為右轉
    this.steerAngle = 0;
    this.wheelSpin = 0;

    this.gear = startGear;    // 'P' | 'R' | 'N' | 'D'
    this.handbrake = false;
    this.creepEnabled = true;
    this.autoCenterSteer = false; // 預設關閉自動回軚，方便鍵盤定住角度
    this.hasMovedInput = false; // 開局靜止保護，首次踩油/鬆迫力/轉波後啟動自動蠕行
    this.realisticMode = true;  // true: 真車波箱模式；false: 簡易方向鍵模式

    this.throttleInput = 0;
    this.brakeInput = 0;

    this.bumpCount = 0;
    this.shiftCount = 0;
    this.bumpCooldown = 0;
    this.lastHitLabel = '';

    this.sensors = {
      fl: Infinity,
      fm: Infinity,
      fr: Infinity,
      rl: Infinity,
      rm: Infinity,
      rr: Infinity,
      minDist: Infinity,
    };
  }

  setGear(newGear) {
    if (this.gear === newGear) return false;
    this.gear = newGear;
    this.hasMovedInput = true;
    if (newGear === 'D' || newGear === 'R') {
      this.shiftCount += 1;
    }
    return true;
  }

  getCarOBB() {
    return {
      cx: this.x,
      cz: this.z,
      halfW: CAR_SPECS.width / 2 - 0.02,
      halfL: CAR_SPECS.length / 2 - 0.02,
      yaw: this.yaw,
    };
  }

  update(dt, controls, colliders) {
    if (this.bumpCooldown > 0) this.bumpCooldown -= dt;

    // 1. 轉向處理 (steerDir: +1 左扭, -1 右扭)
    const steerRate = 1.15; // 約 0.87 秒由直軚扭盡 1.5 圈
    if (controls.targetSteer !== null) {
      // 滑鼠直接拖曳軚盤
      this.steerNormalized = Math.max(-1, Math.min(1, controls.targetSteer));
    } else {
      if (controls.steerLeft) {
        this.steerNormalized = Math.min(1, this.steerNormalized + steerRate * dt);
      } else if (controls.steerRight) {
        this.steerNormalized = Math.max(-1, this.steerNormalized - steerRate * dt);
      } else if (this.autoCenterSteer && Math.abs(this.speed) > 0.25) {
        // 車輛行駛中鬆手會有真實自動回正力矩 (Caster self-centering)
        const returnRate = Math.min(0.95, Math.abs(this.speed) * 0.28);
        if (Math.abs(this.steerNormalized) < returnRate * dt) {
          this.steerNormalized = 0;
        } else {
          this.steerNormalized -= Math.sign(this.steerNormalized) * returnRate * dt;
        }
      }
    }
    this.steerAngle = this.steerNormalized * this.maxSteerRad;

    // 2. 油門、迫力與波箱動力計算
    let gas = 0;
    let brake = 0;

    if (this.realisticMode) {
      gas = controls.up ? 1 : 0;
      brake = controls.down ? 1 : 0;
      if (gas > 0 || brake > 0) this.hasMovedInput = true;
    } else {
      // 簡易直覺方向鍵模式：按上自動入 D 前進，按下自動入 R 倒車
      if (controls.up) {
        if (this.speed < -0.15) {
          brake = 1;
        } else {
          if (this.gear !== 'D') this.setGear('D');
          gas = 1;
        }
      } else if (controls.down) {
        if (this.speed > 0.15) {
          brake = 1;
        } else {
          if (this.gear !== 'R') this.setGear('R');
          gas = 1;
        }
      } else {
        // 簡易模式鬆手自動柔和停定
        brake = 0.45;
      }
    }

    this.throttleInput = gas;
    this.brakeInput = brake;

    const isLocked = this.gear === 'P' || this.handbrake;
    const maxForwardSpeed = 5.2;  // 停車場安全上限 ~18.7 km/h
    const maxReverseSpeed = 3.2;  // 倒車安全上限 ~11.5 km/h
    const creepSpeed = 0.95;      // 真車自動波蠕行速度 ~3.4 km/h

    if (isLocked) {
      // P 波或拉手掣鎖死車輪
      const lockDecel = 14.0;
      if (Math.abs(this.speed) <= lockDecel * dt) {
        this.speed = 0;
      } else {
        this.speed -= Math.sign(this.speed) * lockDecel * dt;
      }
    } else {
      const gearDir = this.gear === 'D' ? 1 : this.gear === 'R' ? -1 : 0;

      // 迫力減速
      if (brake > 0) {
        const brakeDecel = 9.5 * brake;
        if (Math.abs(this.speed) <= brakeDecel * dt) {
          this.speed = 0;
        } else {
          this.speed -= Math.sign(this.speed) * brakeDecel * dt;
        }
      } else if (gearDir !== 0) {
        if (gas > 0) {
          // 踩油加速
          const accel = 3.6 * gas * gearDir;
          this.speed += accel * dt;
        } else if (this.realisticMode && this.creepEnabled && this.hasMovedInput) {
          // 真車自動波鬆迫力慢溜 (Creep)
          const targetCreep = creepSpeed * gearDir;
          const diff = targetCreep - this.speed;
          const creepAccel = 1.65;
          if (Math.abs(diff) <= creepAccel * dt) {
            this.speed = targetCreep;
          } else {
            this.speed += Math.sign(diff) * creepAccel * dt;
          }
        } else {
          // 自然滾動阻力
          const drag = 1.8;
          if (Math.abs(this.speed) <= drag * dt) this.speed = 0;
          else this.speed -= Math.sign(this.speed) * drag * dt;
        }
      } else {
        // N 空波滑行減速
        const drag = 1.5;
        if (Math.abs(this.speed) <= drag * dt) this.speed = 0;
        else this.speed -= Math.sign(this.speed) * drag * dt;
      }

      this.speed = Math.max(-maxReverseSpeed, Math.min(maxForwardSpeed, this.speed));
    }

    // 3. 真實後軸基準阿克曼單車運動學更新 (消除後輪側滑，真實呈現前輪外拋！)
    const halfWB = CAR_SPECS.wheelbase / 2;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);

    // 由車身幾何中心還原後軸中心位置
    let rearX = this.x - fx * halfWB;
    let rearZ = this.z - fz * halfWB;

    const dist = this.speed * dt;
    rearX += fx * dist;
    rearZ += fz * dist;

    if (Math.abs(this.steerAngle) > 0.0005 && Math.abs(dist) > 0.00001) {
      const dYaw = (dist / CAR_SPECS.wheelbase) * Math.tan(this.steerAngle);
      this.yaw += dYaw;
    }

    // 更新後軸對應的新車身幾何中心
    const nfx = -Math.sin(this.yaw);
    const nfz = -Math.cos(this.yaw);
    this.x = rearX + nfx * halfWB;
    this.z = rearZ + nfz * halfWB;
    this.wheelSpin += dist / CAR_SPECS.wheelRadius;

    // 4. OBB 碰撞檢測與真實阻擋反彈
    let collidedItem = null;
    const carBox = this.getCarOBB();

    for (const obs of colliders) {
      const hit = testOBBOverlap(carBox, obs);
      if (hit) {
        // 推出重疊距離
        const push = hit.overlap + 0.015;
        this.x += hit.nx * push;
        this.z += hit.nz * push;
        carBox.cx = this.x;
        carBox.cz = this.z;

        this.speed = -this.speed * 0.18;
        if (Math.abs(this.speed) < 0.12) this.speed = 0;
        collidedItem = obs;
      }
    }

    let triggeredBump = false;
    if (collidedItem && this.bumpCooldown <= 0) {
      this.bumpCount += 1;
      this.bumpCooldown = 0.85;
      this.lastHitLabel = collidedItem.label || '障礙物';
      triggeredBump = true;
    }

    // 5. 更新前後 6 區泊車超聲波感應器
    this.updateSensors(colliders);

    return {
      triggeredBump,
      hitLabel: this.lastHitLabel,
    };
  }

  updateSensors(colliders) {
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);

    const halfW = CAR_SPECS.width / 2;
    const halfL = CAR_SPECS.length / 2;
    const maxRange = 2.2;

    // 感應器安裝位置 (本地 x, 本地向前 +f 距離, 基準朝向角偏移)
    const mounts = [
      { key: 'fl', lx: -halfW + 0.08, lf: halfL - 0.04, baseYaw: this.yaw + 0.35 },
      { key: 'fm', lx: 0,             lf: halfL,        baseYaw: this.yaw },
      { key: 'fr', lx: halfW - 0.08,  lf: halfL - 0.04, baseYaw: this.yaw - 0.35 },
      { key: 'rl', lx: -halfW + 0.08, lf: -halfL + 0.04, baseYaw: this.yaw + Math.PI - 0.35 },
      { key: 'rm', lx: 0,             lf: -halfL,        baseYaw: this.yaw + Math.PI },
      { key: 'rr', lx: halfW - 0.08,  lf: -halfL + 0.04, baseYaw: this.yaw + Math.PI + 0.35 },
    ];

    let overallMin = Infinity;
    const fanAngles = [-0.22, 0, 0.22];

    for (const m of mounts) {
      const ox = this.x + rx * m.lx + fx * m.lf;
      const oz = this.z + rz * m.lx + fz * m.lf;
      let best = Infinity;

      for (const aOff of fanAngles) {
        const rayYaw = m.baseYaw + aOff;
        const dx = -Math.sin(rayYaw);
        const dz = -Math.cos(rayYaw);
        for (const obs of colliders) {
          const d = raycastOBB(ox, oz, dx, dz, maxRange, obs);
          if (d < best) best = d;
        }
      }

      this.sensors[m.key] = best;
      if (best < overallMin) overallMin = best;
    }

    this.sensors.minDist = overallMin;
  }
}
