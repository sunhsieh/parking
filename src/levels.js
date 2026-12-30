// 香港右軚 3D 泊車學堂 — 6 大經典關卡與即時師傅口訣邏輯

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export const LEVELS = [
  {
    id: 'lv1-basic-l-left',
    tag: '第 1 關 · 新手入門',
    name: '露天車場：左邊 L位倒車入庫',
    desc: '闊落通道練習最基本 90° 倒車泊位。學習「向前拉斜偷位 → 入 R 波扭左軚 → 睇左右鏡回直」。',
    indoor: false,
    spawn: { x: 0.9, z: 6.8, yaw: 0, gear: 'D' },
    target: {
      x: -4.6,
      z: 0.0,
      yaw: -Math.PI / 2, // 車尾向西(-X)，車頭朝東(+X)面向車道
      width: 2.65,
      length: 5.2,
      allowBothHeadings: false,
    },
    lines: [
      // 主通道中心虛線及旁邊車位線
      { x: -4.6, z: -2.65, w: 5.2, l: 0.1, color: 0x94a3b8 },
      { x: -4.6, z: -5.30, w: 5.2, l: 0.1, color: 0x94a3b8 },
      { x: -4.6, z:  2.65, w: 5.2, l: 0.1, color: 0x94a3b8 },
      { x: -4.6, z:  5.30, w: 5.2, l: 0.1, color: 0x94a3b8 },
      { x: 1.5, z: 0, w: 0.12, l: 22, color: 0xfacc15 },
    ],
    props: [
      { type: 'kerb', x: -7.5, z: 0, w: 0.5, l: 24, h: 0.25, label: '車場後石壆' },
      { type: 'kerb', x:  5.4, z: 0, w: 0.5, l: 24, h: 0.25, label: '右側路壆' },
      { type: 'kerb', x: -1.0, z: -12.2, w: 13.5, l: 0.5, h: 0.25, label: '前方石壆' },
      { type: 'kerb', x: -1.0, z:  12.2, w: 13.5, l: 0.5, h: 0.25, label: '後方石壆' },
      { type: 'cone', x: -2.1, z: -1.45, label: '車位角雪糕筒' },
      { type: 'cone', x: -2.1, z:  1.45, label: '車位角雪糕筒' },
      { type: 'sign', x: -7.1, z: 0, yaw: Math.PI / 2, title: 'P 練習位', sub: '車尾泊入', bg: '#007a5e' },
    ],
    parkedCars: [
      { x: -4.6, z:  3.98, yaw: -Math.PI / 2, color: 0x64748b, plate: 'HK 2318' },
      { x: -4.6, z: -3.98, yaw: -Math.PI / 2, color: 0x0f766e, plate: 'NT 9012' },
    ],
    getTip(car) {
      const angErr = Math.abs(normalizeAngle(car.yaw - (-Math.PI / 2)));
      if (car.z > -2.2 && car.gear === 'D' && car.x > -1.5) {
        return {
          step: '步驟 1/4 · 向前偷位',
          text: '踩油門 [W/↑] 向前駛過目標車位，同時微扭右軚 [D] 令車頭略向右斜（方便車尾對準左邊袋口）。',
        };
      }
      if (car.gear === 'D' && car.z <= -2.2) {
        return {
          step: '步驟 2/4 · 停定入後波',
          text: '位置夠喇！踩迫力 [S/↓] 停定，按 [Shift] 或 [R] 轉入 R 倒車波，並向左扭軚 [A]。',
        };
      }
      if (car.gear === 'R' && angErr > 0.24) {
        return {
          step: '步驟 3/4 · 睇鏡倒車入彎',
          text: '扭左軚 [A] 慢溜倒車，留意上方「左、右倒後鏡」避開兩邊雪糕筒與鄰車（紅虛線係車頭外拋範圍）。',
        };
      }
      return {
        step: '步驟 4/4 · 回直軚泊正',
        text: '車身差不多平行喇！按 [X] 回直軚盤，慢慢倒後至綠色車位正中，踩迫力停定或入 [P] 波完成！',
      };
    },
  },

  {
    id: 'lv2-hk-street-s',
    tag: '第 2 關 · 香港必學',
    name: '街邊八達通錶位：左邊 S位平行泊車',
    desc: '香港左上右落最常用街邊錶位！練習師傅經典三步口訣：平排前車 → 扭左入 45° → 回直 → 扭右收車頭。',
    indoor: false,
    spawn: { x: 0.45, z: 5.2, yaw: 0, gear: 'D' },
    target: {
      x: -2.15,
      z: 0.0,
      yaw: 0, // 與馬路平行朝向 -Z
      width: 2.25,
      length: 5.9,
      allowBothHeadings: false,
    },
    lines: [
      // 香港街邊雙黃線及行車分界虛線
      { x: 1.4, z: -8, w: 0.12, l: 3.0, color: 0xffffff },
      { x: 1.4, z:  0, w: 0.12, l: 3.0, color: 0xffffff },
      { x: 1.4, z:  8, w: 0.12, l: 3.0, color: 0xffffff },
      { x: 4.15, z: 0, w: 0.08, l: 28, color: 0xfacc15 },
      { x: 4.30, z: 0, w: 0.08, l: 28, color: 0xfacc15 },
    ],
    props: [
      // 左邊行人路石壆及香港咪錶
      { type: 'kerb', x: -3.95, z: 0, w: 1.2, l: 30, h: 0.22, color: 0x94a3b8, label: '左邊行人路石壆' },
      { type: 'kerb', x:  4.75, z: 0, w: 0.6, l: 30, h: 0.22, color: 0x94a3b8, label: '對面線石壆' },
      { type: 'kerb', x:  0.4, z: -15.2, w: 9.8, l: 0.5, h: 0.25, label: '街尾路障' },
      { type: 'kerb', x:  0.4, z:  15.2, w: 9.8, l: 0.5, h: 0.25, label: '街頭路障' },
      { type: 'meter', x: -3.55, z: -1.4 },
      { type: 'meter', x: -3.55, z:  4.6 },
      { type: 'sign', x: -3.65, z: -3.3, yaw: 0.2, title: 'P 錶位', sub: '八達通 / 易泊車', bg: '#005bbb' },
    ],
    parkedCars: [
      { x: -2.15, z: -6.05, yaw: 0, color: 0xd97706, plate: 'HK 1997', label: '前車 (HK 1997)' },
      { x: -2.15, z:  6.05, yaw: 0, color: 0x475569, plate: 'KL 6688', label: '後車 (KL 6688)' },
    ],
    getTip(car) {
      if (car.gear === 'D' && car.z > -4.6) {
        return {
          step: 'S位口訣 1/4 · 平排前車',
          text: '直駛上前與前車 (橙色 HK 1997) 平排，保持約半米橫距，車尾對齊後踩迫力停定轉 [R] 波。',
        };
      }
      if (car.gear !== 'R' && car.z <= -4.6) {
        return {
          step: 'S位口訣 1/4 · 轉入 R 波',
          text: '靚位！踩住迫力按 [Shift] 或 [R] 入後波，準備倒後至後輪貼近前車車尾時扭盡左軚。',
        };
      }
      if (car.gear === 'R' && car.x > -0.75 && car.yaw > -0.62) {
        return {
          step: 'S位口訣 2/4 · 扭盡左軚入 45°',
          text: '按住 [A] 扭盡左軚慢慢倒車，令車尾斜切約 40°–45° 插入錶位（留意右倒後鏡搵後車車頭！）。',
        };
      }
      if (car.gear === 'R' && car.x > -1.45 && car.yaw <= -0.52) {
        return {
          step: 'S位口訣 3/4 · 回直軚斜退',
          text: '右鏡見到後車全個車頭喇！即刻按 [X] 回直軚盤，斜線後退至左尾輪接近白線、車頭過到前車尾。',
        };
      }
      return {
        step: 'S位口訣 4/4 · 扭盡右軚收車頭',
        text: '車頭夠位過前車尾！按住 [D] 扭盡右軚繼續慢溜，將車頭收返入錶位至平行石壆，回直停定即成！',
      };
    },
  },

  {
    id: 'lv3-hk-exam-3pt',
    tag: '第 3 關 · 考牌乙部',
    name: '香港路試乙部：窄路泊位掉頭（三手軚）',
    desc: '模擬運輸署考牌場「三手軚窄路掉頭」！四圍石壆絕不可掂壆，完成 180° 掉頭駛入出口綠格。',
    indoor: false,
    // 玩家由右側向西(-X)駛入 (yaw = +Math.PI / 2 代表車頭朝向 -X)
    spawn: { x: 4.8, z: -1.45, yaw: Math.PI / 2, gear: 'D' },
    target: {
      x: 4.8,
      z: 1.55,
      yaw: -Math.PI / 2, // 掉頭 180° 後車頭朝東(+X)駛出
      width: 2.55,
      length: 5.0,
      allowBothHeadings: false,
    },
    lines: [
      { x: 0.5, z: 0.05, w: 13.5, l: 0.1, color: 0xfacc15 },
      // 考場下方袋口泊位白線
      { x: -2.2, z: 3.6, w: 2.8, l: 0.12, color: 0xffffff },
    ],
    props: [
      // 北面長石壆 (第一手軚向前貼近但不可撞壆！)
      { type: 'kerb', x: 0.2, z: -4.25, w: 15.6, l: 0.45, h: 0.26, color: 0xe2e8f0, label: '考場北面石壆 (忌撞壆!)' },
      // 西面盡頭石壆
      { type: 'kerb', x: -7.4, z: 0.4, w: 0.45, l: 9.6, h: 0.26, color: 0xe2e8f0, label: '考場盡頭石壆' },
      // 南面石壆 (留有 x = -3.8 至 -0.6 的考場袋口位供第二手倒車借位！)
      { type: 'kerb', x: -5.6, z: 4.25, w: 3.6, l: 0.45, h: 0.26, color: 0xf59e0b, label: '袋口左側黃壆' },
      { type: 'kerb', x: -2.2, z: 5.45, w: 3.3, l: 0.45, h: 0.26, color: 0xf59e0b, label: '袋口底部石壆 (忌撞壆!)' },
      { type: 'kerb', x: -3.8, z: 4.85, w: 0.35, l: 1.4, h: 0.26, color: 0xf59e0b, label: '袋口角位石壆' },
      { type: 'kerb', x: -0.6, z: 4.85, w: 0.35, l: 1.4, h: 0.26, color: 0xf59e0b, label: '袋口角位石壆' },
      { type: 'kerb', x:  3.7, z: 4.25, w: 8.6, l: 0.45, h: 0.26, color: 0xe2e8f0, label: '考場南面石壆' },
      // 東面封尾防出界
      { type: 'kerb', x: 8.2, z: 0.0, w: 0.45, l: 8.9, h: 0.26, color: 0x64748b, label: '考場邊界' },
      { type: 'sign', x: -7.0, z: -3.7, yaw: Math.PI / 3, title: '乙部試場', sub: '泊位掉頭 忌掂石壆', bg: '#b45309' },
    ],
    parkedCars: [],
    getTip(car) {
      const targetDiff = Math.abs(normalizeAngle(car.yaw - (-Math.PI / 2)));
      if (car.gear === 'D' && car.yaw > 0.3) {
        return {
          step: '第 1 手軚 (D波向前)',
          text: '慢速駛至袋口對面（約 x = -1 附近），扭盡右軚 [D] 令車頭轉向北面石壆，離壆約 30cm 前踩迫力停定（臨停前可回少少軚）！',
        };
      }
      if (car.gear !== 'R' && car.yaw <= 0.3 && car.yaw > -1.0 && car.z < 0.5) {
        return {
          step: '準備第 2 手軚',
          text: '停定後拉手掣/踩實迫力，按 [Shift] 或 [R] 轉入後波，扭盡左軚 [A] 倒後借入南面黃色袋口位！',
        };
      }
      if (car.gear === 'R') {
        return {
          step: '第 2 手軚 (R波入袋口)',
          text: '扭盡左軚 [A] 慢溜倒後入袋口，睇實倒後鏡同雷達距離，千祈唔好撞底壆！夠位轉彎即停轉 [D] 波。',
        };
      }
      if (targetDiff > 0.25) {
        return {
          step: '第 3 手軚 (D波扭右駛出)',
          text: '入 [D] 波扭盡右軚 [D] 駛出通道，對正前方綠色出口格時回直軚盤！',
        };
      }
      return {
        step: '最後一步 · 駛入出口停定',
        text: '靚仔掉頭！直駛入綠色完成格內踩迫力完全停定即可合格！',
      };
    },
  },

  {
    id: 'lv4-estate-l-right',
    tag: '第 4 關 · 屋苑室內場',
    name: '屋苑停車場：右邊 L位倒車入庫',
    desc: '香港右軚司機坐右邊，泊右邊 L 位可以親眼望住右鏡同右柱角位，練習精準貼柱入庫！',
    indoor: true,
    spawn: { x: -0.8, z: 7.2, yaw: 0, gear: 'D' },
    target: {
      x: 4.5,
      z: 0.0,
      yaw: Math.PI / 2, // 車尾向東(+X)，車頭朝西(-X)面向行車道
      width: 2.50,
      length: 5.1,
      allowBothHeadings: false,
    },
    lines: [
      { x: 4.5, z: -2.55, w: 5.1, l: 0.1, color: 0xffffff },
      { x: 4.5, z:  2.55, w: 5.1, l: 0.1, color: 0xffffff },
      { x: -1.1, z: 0, w: 0.1, l: 20, color: 0xfacc15 },
    ],
    props: [
      { type: 'wall', x:  7.35, z: 0, w: 0.4, l: 22, h: 2.8, label: '停車場東牆' },
      { type: 'wall', x: -4.45, z: 0, w: 0.4, l: 22, h: 2.8, label: '停車場西牆' },
      { type: 'wall', x:  1.45, z: -11.0, w: 12.2, l: 0.4, h: 2.8, label: '通道盡頭牆' },
      { type: 'wall', x:  1.45, z:  11.0, w: 12.2, l: 0.4, h: 2.8, label: '通道入口牆' },
      { type: 'pillar', x: 2.2, z:  1.52, w: 0.55, l: 0.55, label: '車位右側黃黑柱' },
      { type: 'pillar', x: 2.2, z: -3.95, w: 0.55, l: 0.55, label: '前方石柱' },
    ],
    parkedCars: [
      { x: 4.5, z: -3.80, yaw: Math.PI / 2, color: 0x1e40af, plate: 'HK 9981' },
      { x: 4.5, z:  3.85, yaw: Math.PI / 2, color: 0x991b1b, plate: 'YV 3321' },
    ],
    getTip(car) {
      // 修正鄰車提示
      const angErr = Math.abs(normalizeAngle(car.yaw - Math.PI / 2));
      if (car.gear === 'D' && car.z > -2.5) {
        return {
          step: '右邊 L位 1/3 · 向左偷位',
          text: '向前駛過右邊黃黑石柱，微扭左軚 [A] 令車身略偏左（小心唔好太貼左牆），過車位後停定入 [R] 波。',
        };
      }
      if (car.gear === 'R' && angErr > 0.22) {
        return {
          step: '右邊 L位 2/3 · 右鏡睇柱入彎',
          text: '扭右軚 [D] 慢溜倒車！發揮香港右軚優勢：望實右倒後鏡（或按 [2] 司機位按 [E] 望右鏡）貼住石柱入彎，同時小心左車頭掃西牆！',
        };
      }
      return {
        step: '右邊 L位 3/3 · 回直入庫',
        text: '車身對正車位！按 [X] 回直軚盤，睇中鏡及後雷達距離，退至綠格中間停定！',
      };
    },
  },

  {
    id: 'lv5-hell-mall-pillars',
    tag: '第 5 關 · 地獄商場位',
    name: '舊區商場地獄場：極窄通道孖柱死角位',
    desc: '香港司機惡夢！5.4 米窄巷配左右孖大柱加隔離貼線七人車，一不小心車頭外拋即擦牆，需用「兩手軚」偷位！',
    indoor: true,
    spawn: { x: 0.35, z: 7.4, yaw: 0, gear: 'D' },
    target: {
      x: -4.45,
      z: 0.0,
      yaw: -Math.PI / 2,
      width: 2.38,
      length: 5.05,
      allowBothHeadings: false,
    },
    lines: [
      { x: -4.45, z: -2.4, w: 5.0, l: 0.1, color: 0xffffff },
      { x: -4.45, z:  2.4, w: 5.0, l: 0.1, color: 0xffffff },
    ],
    props: [
      // 通道極窄：左車位口在 x = -1.9，右邊實牆在 x = +3.55 (淨通道僅 5.45m!)
      { type: 'wall', x: -7.2, z: 0, w: 0.45, l: 22, h: 2.9, color: 0x475569, label: '車位後背牆' },
      { type: 'wall', x:  3.65, z: 0, w: 0.45, l: 22, h: 2.9, color: 0x475569, label: '窄巷對面死角牆 (小心車頭外拋!)' },
      { type: 'wall', x: -1.8, z: -10.8, w: 11.2, l: 0.45, h: 2.9, label: '商場盡頭牆' },
      { type: 'wall', x: -1.8, z:  10.8, w: 11.2, l: 0.45, label: '商場入口牆' },
      // 經典香港商場夾口孖柱！
      { type: 'pillar', x: -2.05, z: -1.50, w: 0.58, l: 0.58, label: '左車位口孖柱(北)' },
      { type: 'pillar', x: -2.05, z:  1.50, w: 0.58, l: 0.58, label: '左車位口孖柱(南)' },
      { type: 'sign', x: -6.9, z: 0, yaw: Math.PI / 2, title: '地獄柱位', sub: '小心車頭掃右牆', bg: '#991b1b' },
    ],
    parkedCars: [
      { x: -4.5, z: -3.62, yaw: -Math.PI / 2, color: 0x1e293b, plate: 'BOSS 888', label: '隔離貼線豪車' },
      { x: -4.5, z:  3.62, yaw: -Math.PI / 2, color: 0xcbd5e1, plate: 'FU 7721', label: '南側私家車' },
    ],
    getTip(car) {
      const angErr = Math.abs(normalizeAngle(car.yaw - (-Math.PI / 2)));
      if (car.gear === 'D' && car.x > -1.5 && car.z > -2.5) {
        return {
          step: '地獄位秘訣 1/3 · 極限斜拉',
          text: '通道極窄！駛過南柱後盡量貼近右牆斜拉 35°（睇實橙色軌跡線唔好擦右牆），再入 [R] 波。',
        };
      }
      if (car.gear === 'R' && angErr > 0.32 && car.sensors.fr < 0.35) {
        return {
          step: '⚠️ 車頭就快擦右牆！用「兩手軚」修正',
          text: '右前角太貼牆喇！即停入 [D] 波扭右軚向前拉直少少偷位，再轉返 [R] 波扭左軚入庫！',
        };
      }
      if (car.gear === 'R' && angErr > 0.2) {
        return {
          step: '地獄位秘訣 2/3 · 穿過孖柱',
          text: '慢溜穿過左右兩條黃黑大石柱！若唔夠位一次過入，隨時停低入 [D] 波向前修一修角度（香港商場必備兩手軚）。',
        };
      }
      return {
        step: '地獄位秘訣 3/3 · 精準收尾',
        text: '最難嘅孖柱過咗喇！按 [X] 回直軚盤慢慢退到底（留意後雷達唔好撞背牆），停定過關！',
      };
    },
  },

  {
    id: 'lv6-free-roam',
    tag: '第 6 關 · 自由練習',
    name: '綜合訓練場：斜位泊車及自由視角練習',
    desc: '45° 斜位泊車（車頭或車尾泊入均可！）加寬闊空地，適合切換「右軚司機位 [2]」練習擰頭睇鏡與扭軚手感。',
    indoor: false,
    spawn: { x: 2.2, z: 8.5, yaw: 0, gear: 'D' },
    target: {
      x: -3.8,
      z: -1.5,
      yaw: -Math.PI / 4, // 45度斜位
      width: 2.65,
      length: 5.3,
      allowBothHeadings: true, // 車頭直入或車尾倒後入皆可！
    },
    lines: [
      { x: 2.2, z: 0, w: 0.12, l: 24, color: 0xffffff },
    ],
    props: [
      { type: 'kerb', x: -9.5, z: 0, w: 0.5, l: 28, h: 0.24, label: '西邊石壆' },
      { type: 'kerb', x:  9.5, z: 0, w: 0.5, l: 28, h: 0.24, label: '東邊石壆' },
      { type: 'kerb', x:  0, z: -14.2, w: 19.5, l: 0.5, h: 0.24, label: '北邊石壆' },
      { type: 'kerb', x:  0, z:  14.2, w: 19.5, l: 0.5, h: 0.24, label: '南邊石壆' },
      { type: 'cone', x: -1.6, z: -4.2 },
      { type: 'cone', x: -1.4, z:  1.1 },
      { type: 'sign', x: -7.2, z: -4.5, yaw: Math.PI / 4, title: '45° 斜位', sub: '頭入 / 尾入皆可', bg: '#0284c7' },
    ],
    parkedCars: [
      { x: -3.8, z: -5.4, yaw: -Math.PI / 4, color: 0x0284c7, plate: 'HK 2026' },
    ],
    getTip() {
      return {
        step: '自由訓練貼士',
        text: '按 [2] 切換「右軚司機位」並用 [Q / E / V] 體驗真車擰頭睇左右鏡及後窗！45° 斜位支援車頭直入或倒車泊入。',
      };
    },
  },
];
