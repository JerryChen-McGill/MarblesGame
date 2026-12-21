(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const playButton = document.getElementById('playButton');
  const playLabel = document.getElementById('playLabel');
  const startButton = document.getElementById('startButton');
  const startLabel = document.getElementById('startLabel');
  const shareButton = document.getElementById('shareButton');
  const posterShareButton = document.getElementById('posterShareButton');
  const posterShareStatus = document.getElementById('posterShareStatus');
  const commentShareButton = document.getElementById('commentShareButton');
  const commentShareStatus = document.getElementById('commentShareStatus');
  const shareStatus = document.getElementById('shareStatus');
  const welcomePanel = document.getElementById('welcomePanel');
  const levelSelectPanel = document.getElementById('levelSelectPanel');
  const levelPath = document.getElementById('levelPath');
  const levelPathScroll = document.getElementById('levelPathScroll');
  const levelSelectFooter = document.getElementById('levelSelectFooter');
  const levelSelectStatus = document.getElementById('levelSelectStatus');
  const levelProgressRetry = document.getElementById('levelProgressRetry');
  const backHomeButton = document.getElementById('backHomeButton');
  const levelSelectShortcut = document.getElementById('levelSelectShortcut');
  const resultPanel = document.getElementById('resultPanel');
  const resultKicker = document.getElementById('resultKicker');
  const resultLevel = document.getElementById('resultLevel');
  const resultScore = document.getElementById('resultScore');
  const summaryHits = document.getElementById('summaryHits');
  const summaryHitScore = document.getElementById('summaryHitScore');
  const summaryLifeBonus = document.getElementById('summaryLifeBonus');
  const summarySpeedBonus = document.getElementById('summarySpeedBonus');
  const leaderboardButton = document.getElementById('leaderboardButton');
  const homeLeaderboardButton = document.getElementById('homeLeaderboardButton');
  const rankInlineStatus = document.getElementById('rankInlineStatus');
  const leaderboardDialog = document.getElementById('leaderboardDialog');
  const rankClose = document.getElementById('rankClose');
  const rankRefresh = document.getElementById('rankRefresh');
  const rankList = document.getElementById('rankList');
  const rankFootnote = document.getElementById('rankFootnote');
  const rankCaption = document.getElementById('rankCaption');
  const rankMePeriod = document.getElementById('rankMePeriod');
  const rankMePosition = document.getElementById('rankMePosition');
  const rankMeScore = document.getElementById('rankMeScore');
  const rankTabs = document.querySelectorAll('.rank-tabs [data-period]');
  const restartButton = document.getElementById('restartButton');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayCopy = document.getElementById('overlayCopy');
  const scoreNode = document.getElementById('score');
  const livesNode = document.getElementById('lives');
  const levelNode = document.getElementById('level');
  const bestNode = document.getElementById('bestScore');
  const soundButton = document.getElementById('soundButton');
  const TAU = Math.PI * 2;
  // Raise the C-major melody an octave so the notes stay clear on phone speakers.
  const jingleBellsNotes = [
    'E5', 'E5', 'E5', 'E5', 'E5', 'E5',
    'E5', 'G5', 'C5', 'D5', 'E5',
    'F5', 'F5', 'F5', 'F5', 'F5', 'E5', 'E5', 'E5', 'E5',
    'E5', 'D5', 'D5', 'E5', 'D5', 'G5',
    'E5', 'E5', 'E5', 'E5', 'E5', 'E5',
    'E5', 'G5', 'C5', 'D5', 'E5',
    'F5', 'F5', 'F5', 'F5', 'F5', 'E5', 'E5', 'E5', 'E5',
    'G5', 'G5', 'F5', 'D5', 'C5'
  ];
  const noteFrequencies = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let state = 'ready';
  let score = 0;
  let best = 0;
  let bricksBroken = 0;
  let brickHits = 0;
  let levelScoreAtStart = 0;
  let levelElapsedSeconds = 0;
  let lastLevelBonus = { hitScore: 0, lifeBonus: 0, speedBonus: 0 };
  let lives = 3;
  let level = 1;
  const maxLevel = 40;
  let unlockedLevel = maxLevel;
  let completedLevel = 0;
  let progressStorageState = 'unloaded';
  let progressStorageTool = null;
  let progressLoadPromise = null;
  let progressSavePromise = Promise.resolve(true);
  let bestStorageTool = null;
  let bestStorageReady = false;
  let levelAdvancePending = false;
  let paddle = { x: 0, y: 0, w: 88, h: 12, targetX: 0, vx: 0, wideUntil: 0 };
  const paddleBottomInset = 78;
  let impactShake = { at: -1, strength: 0, duration: 170 };
  let balls = [];
  let bricks = [];
  let walls = [];
  let achievementBoardScene = null;
  let particles = [];
  let drops = [];
  let pointerDown = false;
  let lastTime = 0;
  let soundOn = true;
  let hapticClientSupported = false;
  let audioContext = null;
  let combo = 0;
  let message = '';
  let messageUntil = 0;
  let frameRequest = 0;
  let recorderCanvas = null;
  let recorderContext = null;
  let recorderTimer = 0;
  let liveRecording = null;
  let recordingEndTimer = 0;
  let replayTimeline = null;
  let replayBrickObjects = [];
  let replayBrickKey = '';
  let replayBrickScene = [];
  let preparedRecordingResult = null;
  let recordingReady = false;
  let recordingFailure = '';
  let recordingFilePath = '';
  let sharing = false;
  let leaderboardAvailable = false;
  let leaderboardPeriod = 'all';
  let pendingLeaderboardScore = null;
  const leaderboardBoard = 2;
  const rankCache = {};
  const rankRequests = {};
  const myRankCache = {};
  const myRankRequests = {};
  let videoSaveSupported = null;
  let videoSaveCheckPromise = null;
  const maxPublishedVideoBytes = 7 * 1024 * 1024;
  const levelProgressStorageKey = 'tandantplanet.level-progress.v1';
  const bestScoreStorageKey = 'tandantplanet.best-score.v1';
  const maxBalls = 30;
  const stars = Array.from({ length: 48 }, (_, i) => ({
    x: ((i * 71 + 23) % 997) / 997,
    y: ((i * 131 + 37) % 991) / 991,
    r: (i % 4 === 0 ? 1.5 : 0.7) + (i % 5) * 0.12,
    phase: i * 1.7
  }));
  const palettes = [
    ['#ff83b4', '#ffa56e', '#ffd66f', '#77e2c8', '#8ea6ff'],
    ['#76e5d3', '#7bb6ff', '#af9aff', '#ff8eb9', '#ffd177'],
    ['#ffad71', '#ff7d9f', '#b29aff', '#83d8ff', '#75e4bb']
  ];

  bestNode.textContent = formatCount(best);

  function formatScore(value) { return String(Math.max(0, value)).padStart(4, '0'); }
  function formatCount(value) { return String(Math.max(0, Math.floor(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function persistBestScore(value) {
    if (!bestStorageReady || !bestStorageTool) return;
    try {
      const pending = bestStorageTool.setStorage({ key: bestScoreStorageKey, data: JSON.stringify(value) });
      if (pending && typeof pending.catch === 'function') pending.catch(function () {});
    } catch (_) {}
  }
  async function ensureBestScoreLoaded() {
    const miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.getStorage !== 'function' || typeof miniTool.setStorage !== 'function') return;

    let launchOptions = window.xhs && window.xhs.launchOptions;
    let buildVersion = Number(launchOptions && launchOptions.miniToolEnv && launchOptions.miniToolEnv.buildVersion);
    if ((!Number.isSafeInteger(buildVersion) || buildVersion <= 0) && typeof miniTool.getLaunchOptions === 'function') {
      try {
        launchOptions = await miniTool.getLaunchOptions();
        buildVersion = Number(launchOptions && launchOptions.miniToolEnv && launchOptions.miniToolEnv.buildVersion);
      } catch (_) {
        buildVersion = 0;
      }
    }
    const clientVersion = Number.isSafeInteger(buildVersion) && buildVersion > 0 ? Math.floor(buildVersion / 1000) : 0;
    if (clientVersion < 9460) return;

    try {
      const result = await miniTool.getStorage({ key: bestScoreStorageKey });
      if (!result || (result.errMsg && result.errMsg !== 'getStorage:ok')) throw new Error('最高分读取失败');
      let savedBest = 0;
      if (result.data !== null && result.data !== '') {
        if (typeof result.data !== 'string') throw new Error('最高分存档格式无效');
        savedBest = JSON.parse(result.data);
        if (typeof savedBest !== 'number' || !Number.isSafeInteger(savedBest) || savedBest < 0) throw new Error('最高分存档格式无效');
      }
      bestStorageTool = miniTool;
      bestStorageReady = true;
      best = Math.max(best, savedBest);
      bestNode.textContent = formatCount(best);
      if (best > savedBest) persistBestScore(best);
    } catch (_) {}
  }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function roundedRect(context, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + w - radius, y);
    context.quadraticCurveTo(x + w, y, x + w, y + radius);
    context.lineTo(x + w, y + h - radius);
    context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    context.lineTo(x + radius, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    paddle.y = height - paddleBottomInset;
    paddle.x = clamp(paddle.x || width / 2, 44, width - 44);
    paddle.targetX = paddle.x;
    paddle.vx = 0;
    if (balls.length === 1 && !balls[0].launched) {
      balls[0].x = paddle.x;
      balls[0].y = paddle.y - 15;
    }
  }

  function updateHud() {
    scoreNode.textContent = formatScore(score);
    livesNode.textContent = Array.from({ length: 3 }, (_, i) => i < lives ? '♥' : '♡').join(' ');
    levelNode.textContent = `第 ${level} 关`;
  }

  function makeSilhouetteLevelLayout() {
    const cols = Math.max(16, Math.floor((width - 24 + 2) / 16));
    const rows = 20;
    const gap = 2;
    const tile = clamp((width - 24 - gap * (cols - 1)) / cols, 11, 14);
    const step = tile + gap;
    const totalWidth = cols * tile + (cols - 1) * gap;
    const left = (width - totalWidth) / 2;
    const top = Math.max(40, height * 0.09);
    const frame = { left: 1, right: cols - 2, top: 1, bottom: rows - 2 };
    let scale = 1;
    const shapeId = level - 21;
    const centerY = 0.49;
    const colors = palettes[(level - 1) % palettes.length];
    const cells = [];
    const mask = {};
    const key = function (row, col) { return row + ':' + col; };
    const ellipse = function (x, y, cx, cy, rx, ry) {
      const dx = (x - cx) / rx; const dy = (y - cy) / ry;
      return dx * dx + dy * dy <= 1;
    };
    const polygon = function (x, y, points) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const xi = points[i][0]; const yi = points[i][1];
        const xj = points[j][0]; const yj = points[j][1];
        if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi + 0.000001) + xi) inside = !inside;
      }
      return inside;
    };
    const capsule = function (x, y, ax, ay, bx, by, radius) {
      const dx = bx - ax; const dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      return ellipse(x, y, ax + t * dx, ay + t * dy, radius, radius * 1.12);
    };
    const isInsideShape = function (x, y) {
      const px = x / scale; const py = centerY + (y - centerY) / scale;
      const theta = Math.atan2(py - centerY, px);
      const radius = Math.sqrt(px * px + (py - centerY) * (py - centerY) * 1.8);
      switch (shapeId) {
        case 0: {
          const treeY = (py - 0.17) / 0.63;
          if (treeY >= 0 && treeY <= 1) {
            const tier = Math.min(7, Math.floor(treeY * 8));
            if (Math.abs(px) <= [0.10,0.19,0.29,0.39,0.50,0.61,0.72,0.83][tier]) return true;
          }
          return Math.abs(px) <= 0.14 && py >= 0.76 && py <= 0.91 ||
            polygon(px,py,[[0,0.08],[0.07,0.17],[0.17,0.17],[0.09,0.24],[0.12,0.34],[0,0.28],[-0.12,0.34],[-0.09,0.24],[-0.17,0.17],[-0.07,0.17]]);
        }
        case 1: return polygon(px,py,[[0,0.88],[-0.19,0.72],[-0.62,0.50],[-0.69,0.40],[-0.66,0.30],[-0.55,0.24],[-0.42,0.24],[-0.25,0.39],[0,0.52],[0.25,0.39],[0.42,0.24],[0.55,0.24],[0.66,0.30],[0.69,0.40],[0.62,0.50],[0.19,0.72]]);
        case 2: {
          const star = [];
          for (let i = 0; i < 10; i += 1) {
            const angle = -Math.PI / 2 + i * Math.PI / 5;
            const r = i % 2 === 0 ? 0.86 : 0.48;
            star.push([Math.cos(angle) * r, centerY + Math.sin(angle) * r * 0.84]);
          }
          return polygon(px,py,star);
        }
        case 3: return capsule(px,py,0,0.10,0,0.88,0.13) || capsule(px,py,-0.76,centerY,0.76,centerY,0.13) || capsule(px,py,-0.58,0.19,0.58,0.79,0.105) || capsule(px,py,0.58,0.19,-0.58,0.79,0.105);
        case 4: return polygon(px,py,[[-0.47,0.28],[-0.34,0.17],[-0.20,0.15],[0.20,0.15],[0.34,0.17],[0.47,0.28],[0.63,0.69],[0.51,0.82],[0.25,0.75],[0,0.85],[-0.25,0.75],[-0.51,0.82],[-0.63,0.69]]) || (Math.abs(px)<0.12 && py>=0.78&&py<0.91);
        case 5: return polygon(px,py,[[-0.57,0.18],[-0.30,0.10],[0.02,0.10],[0.29,0.20],[0.38,0.36],[0.34,0.48],[0.17,0.54],[-0.12,0.49],[-0.24,0.42],[-0.28,0.85],[-0.58,0.85],[-0.55,0.36],[-0.41,0.27],[-0.27,0.29],[-0.19,0.37],[-0.08,0.38],[0.07,0.37],[0.13,0.31],[0.02,0.26],[-0.30,0.27]]);
        case 6: return polygon(px,py,[[-0.28,0.27],[0,0.08],[0.28,0.27],[0.28,0.66],[0.63,0.85],[0.60,0.94],[0.10,0.81],[0.10,0.90],[-0.10,0.90],[-0.10,0.81],[-0.60,0.94],[-0.63,0.85],[-0.28,0.66]]) ;
        case 7: return (radius <= 0.67 + 0.14 * Math.cos(theta * 6)) || (Math.abs(px)<0.10 && py>=0.64 && py<0.94) || (ellipse(px,py,-0.26,0.78,0.25,0.12) || ellipse(px,py,0.26,0.78,0.25,0.12));
        case 8: return polygon(px,py,[[-0.62,0.31],[0.62,0.31],[0.62,0.85],[-0.62,0.85]]) || polygon(px,py,[[-0.68,0.18],[0.68,0.18],[0.68,0.37],[-0.68,0.37]]) || polygon(px,py,[[-0.20,0.16],[-0.48,0.06],[-0.33,0.02],[0,0.17],[0.33,0.02],[0.48,0.06],[0.20,0.22]]);
        case 9: return ellipse(px,py,0,0.68,0.42,0.25) || ellipse(px,py,0,0.43,0.32,0.21) || ellipse(px,py,0,0.23,0.23,0.17) || polygon(px,py,[[-0.30,0.19],[-0.22,0.07],[0.22,0.07],[0.30,0.19]]);
        case 10: return ellipse(px,py,-0.08,0.53,0.59,0.32) || polygon(px,py,[[-0.56,0.50],[-0.92,0.25],[-0.88,0.73]]) || polygon(px,py,[[0.12,0.68],[0.46,0.84],[0.47,0.57]]);
        case 11: return polygon(px,py,[[-0.67,0.43],[0,0.08],[0.67,0.43],[0.58,0.51],[0.58,0.88],[-0.58,0.88],[-0.58,0.51]]);
        case 12: return ellipse(px,py,0,0.34,0.72,0.30) || polygon(px,py,[[-0.43,0.45],[0.43,0.45],[0.34,0.87],[-0.34,0.87]]);
        case 13: return ellipse(px,py,-0.36,0.34,0.37,0.27) || ellipse(px,py,0.36,0.34,0.37,0.27) || ellipse(px,py,-0.35,0.67,0.35,0.23) || ellipse(px,py,0.35,0.67,0.35,0.23) || capsule(px,py,0,0.15,0,0.87,0.09);
        case 14: return ellipse(px,py,-0.08,0.61,0.55,0.23) || ellipse(px,py,0.27,0.34,0.25,0.23) || polygon(px,py,[[0.39,0.38],[0.81,0.45],[0.42,0.53]]) || polygon(px,py,[[-0.48,0.77],[-0.18,0.77],[-0.35,0.92]]) || polygon(px,py,[[0.12,0.78],[0.40,0.78],[0.26,0.92]]);
        case 15: return polygon(px,py,[[-0.70,0.17],[-0.14,0.17],[-0.14,0.43],[0.14,0.43],[0.14,0.17],[0.70,0.17],[0.70,0.35],[0.42,0.35],[0.42,0.64],[0.70,0.73],[0.82,0.87],[0.67,0.95],[0.48,0.82],[0,0.72],[-0.48,0.82],[-0.67,0.95],[-0.82,0.87],[-0.70,0.73],[-0.42,0.64],[-0.42,0.35],[-0.70,0.35]]);
        case 16: return ellipse(px,py,-0.24,0.58,0.43,0.31) || ellipse(px,py,0.24,0.58,0.43,0.31) || ellipse(px,py,0,0.65,0.50,0.27) || capsule(px,py,0,0.19,0.05,0.36,0.07) || polygon(px,py,[[0.02,0.17],[0.28,0.08],[0.20,0.23]]);
        case 17: return polygon(px,py,[[-0.72,0.49],[-0.55,0.37],[-0.30,0.37],[-0.16,0.19],[0.30,0.19],[0.54,0.42],[0.70,0.49],[0.72,0.77],[-0.72,0.77]]) || ellipse(px,py,-0.42,0.78,0.22,0.16) || ellipse(px,py,0.42,0.78,0.22,0.16);
        case 18: return ellipse(px,py,-0.42,0.49,0.43,0.35) || ellipse(px,py,0,0.43,0.50,0.38) || ellipse(px,py,0.42,0.48,0.38,0.32) || ellipse(px,py,0,0.69,0.64,0.22);
        default: return polygon(px,py,[[-0.88,0.22],[-0.64,0.67],[-0.35,0.48],[0,0.74],[0.35,0.48],[0.64,0.67],[0.88,0.22],[0.76,0.90],[-0.76,0.90]]) || (Math.abs(px)<0.82&&py>0.60&&py<0.90);
      }
    };
    const names = ['圣诞树','爱心','五角星','雪花','铃铛','拐杖糖','火箭','花朵','礼物盒','雪人','小鱼','小木屋','蘑菇','蝴蝶','小鸭','船锚','苹果','小汽车','云朵','皇冠'];
    const targetBricks = 48 + (level - 21) * 4;
    function collectMask() {
      const result = {};
      for (let row = frame.top + 1; row < frame.bottom; row += 1) {
        for (let col = frame.left + 1; col < frame.right; col += 1) {
          const x = ((col + 0.5) / cols) * 2 - 1;
          const y = (row + 0.5) / rows;
          if (isInsideShape(x, y)) result[key(row, col)] = {
            row: row, col: col, x: x / scale, y: centerY + (y - centerY) / scale
          };
        }
      }
      return result;
    }
    let lowScale = 0.3; let highScale = 1.8; let bestCount = -1; let bestMask = {};
    let nextCount = Infinity; let nextMask = {};
    for (let attempt = 0; attempt < 18; attempt += 1) {
      scale = (lowScale + highScale) / 2;
      const candidate = collectMask();
      const count = Object.keys(candidate).length;
      if (count <= targetBricks && count > bestCount) { bestCount = count; bestMask = candidate; }
      if (count >= targetBricks && count < nextCount) { nextCount = count; nextMask = candidate; }
      if (count < targetBricks) lowScale = scale; else highScale = scale;
    }
    Object.keys(bestMask).forEach(function (cellKey) { mask[cellKey] = bestMask[cellKey]; });
    let selected = Object.keys(mask);
    if (selected.length < targetBricks) {
      const additions = Object.keys(nextMask).filter(function (cellKey) { return !mask[cellKey]; });
      additions.sort(function (a, b) {
        const cellA = nextMask[a]; const cellB = nextMask[b];
        const distanceToShape = function (cell) {
          return selected.reduce(function (minimum, selectedKey) {
            const parts = selectedKey.split(':').map(Number);
            return Math.min(minimum, Math.abs(cell.row-parts[0]) + Math.abs(cell.col-parts[1]));
          }, Infinity);
        };
        return distanceToShape(cellA) - distanceToShape(cellB);
      });
      additions.slice(0, targetBricks-selected.length).forEach(function (cellKey) { mask[cellKey] = nextMask[cellKey]; });
      selected = Object.keys(mask);
    }
    const brickMap = {};
    selected.forEach(function (cellKey) {
      const parts = cellKey.split(':'); const row = Number(parts[0]); const col = Number(parts[1]);
      const cell = mask[cellKey];
      brickMap[cellKey] = true;
      let color = colors[(row + col) % colors.length];
      const px = cell.x; const py = cell.y;
      if (shapeId === 0) {
        const ornaments = [[-0.30,0.42],[0.30,0.42],[-0.43,0.56],[0.43,0.56],[-0.55,0.70],[-0.18,0.70],[0.18,0.70],[0.55,0.70]];
        color = py > 0.76 && Math.abs(px) < 0.16 ? '#88552e' : (py < 0.22 && Math.abs(px) < 0.12 ? '#ffd34e' : '#35bd69');
        if (ornaments.some(function (p) { return Math.abs(px-p[0])<0.07 && Math.abs(py-p[1])<0.04; })) color = '#e74757';
      } else if (shapeId === 1) color = Math.abs(px)<0.14 && py>0.4&&py<0.55 ? '#ff9aab' : '#f14d70';
      else if (shapeId === 2) color = py < 0.48 ? '#ffd34e' : '#f3a827';
      else if (shapeId === 3) color = (Math.abs(px)<0.11 || Math.abs(py-centerY)<0.085) ? '#8feaff' : '#54bde3';
      else if (shapeId === 4) color = py>0.76&&Math.abs(px)<0.15 ? '#e84f54' : (py<0.35 ? '#ffe073' : '#f3b933');
      else if (shapeId === 5) color = (Math.floor((px+0.8)*12 + py*4)%2===0) ? '#e64b52' : '#fff0dc';
      else if (shapeId === 6) color = py<0.42&&Math.abs(px)<0.22 ? '#f6f4ed' : (py>0.62&&Math.abs(px)>0.3 ? '#ec5961' : '#b7dff5');
      else if (shapeId === 7) color = py>0.70 ? '#3dba68' : (Math.sqrt(px*px+(py-centerY)*(py-centerY))<0.19 ? '#ffd64f' : '#f06da5');
      else if (shapeId === 8) color = Math.abs(px)<0.12 || (py>0.28&&py<0.39) ? '#ffd24c' : '#d94c75';
      else if (shapeId === 9) color = py>0.55&&py<0.65 ? '#ed5361' : (py<0.23 ? '#cb424d' : '#f0f5f6');
      else if (shapeId === 10) color = Math.abs(px)>0.54 ? '#f29a42' : '#4cb9d0';
      else if (shapeId === 11) color = py<0.43 ? '#bd4850' : (Math.abs(px)<0.14&&py>0.60 ? '#8b593d' : (Math.abs(px)>0.25&&py>0.51&&py<0.66 ? '#67b8e8' : '#e7bc82'));
      else if (shapeId === 12) color = py<0.46 ? (((row+col)%4===0)?'#fff4dd':'#e85051') : '#f5d9ad';
      else if (shapeId === 13) color = Math.abs(px)<0.12 ? '#ffd34f' : (Math.abs(py-centerY)<0.12 ? '#f2a5e9' : '#9d7bec');
      else if (shapeId === 14) color = Math.abs(px)>0.50&&py<0.56 ? '#ef923f' : (py<0.45&&Math.abs(px)<0.16 ? '#242e45' : '#ffcf46');
      else if (shapeId === 15) color = py<0.27&&Math.abs(px)<0.22 ? '#e6b73f' : '#8ca9c7';
      else if (shapeId === 16) color = py<0.25 ? '#4bbf70' : (py<0.39&&Math.abs(px)<0.13 ? '#76513a' : '#e94959');
      else if (shapeId === 17) color = py>0.73 ? '#46516b' : (py<0.46 ? '#9be1f4' : (Math.abs(px)>0.55 ? '#ffd24f' : '#4e91df'));
      else if (shapeId === 18) color = py>0.72 ? '#4bbce1' : '#f1f7fb';
      else color = py>0.65 ? '#d99c26' : (Math.abs(px)<0.10&&py<0.45 ? '#e54d59' : '#ffcb45');
      const hard = level >= 25 && (row * 3 + col) % 4 === 0;
      const triple = level >= 34 && (row + col * 2) % 13 === 0;
      const double = level >= 25 && (hard || (row + col * 2) % 7 === 0);
      const hp = triple ? 3 : (double ? 2 : 1);
      cells.push({ type: 'brick', x: left + col * step, y: top + row * step, w: tile, h: tile, hp: hp, maxHp: hp,
        color: color, row: row, col: col });
    });

    let wallMap = {};
    selected.forEach(function (cellKey) {
      const parts = cellKey.split(':'); const row = Number(parts[0]); const col = Number(parts[1]);
      [[row-1,col-1],[row-1,col],[row-1,col+1],[row,col-1],[row,col+1],[row+1,col-1],[row+1,col],[row+1,col+1]].forEach(function (neighbor) {
        const wallKey = key(neighbor[0], neighbor[1]);
        if (!brickMap[wallKey] && neighbor[0] >= frame.top && neighbor[0] <= frame.bottom && neighbor[1] >= frame.left && neighbor[1] <= frame.right) {
          wallMap[wallKey] = { row: neighbor[0], col: neighbor[1] };
        }
      });
    });
    const centerCol = selected.reduce(function (sum, cellKey) { return sum + Number(cellKey.split(':')[1]); }, 0) / selected.length;
    const centerRow = selected.reduce(function (sum, cellKey) { return sum + Number(cellKey.split(':')[0]); }, 0) / selected.length;
    const sides = level <= 25 ? ['bottom','left','right','topLeft','topRight'] :
      (level <= 30 ? ['bottom','left','right'] : (level <= 35 ? ['left','right'] : ['bottom']));
    function getWallCells(sourceMap) {
      const wallCells = Object.keys(sourceMap).map(function (wallKey) { return sourceMap[wallKey]; });
      const removed = {};
      const chosenGates = [];
      sides.forEach(function (side) {
        const score = function (wall) {
          if (side === 'bottom') return (frame.bottom-wall.row)*100 + Math.abs(wall.col-centerCol);
          if (side === 'top') return (wall.row-frame.top)*100 + Math.abs(wall.col-centerCol);
          if (side === 'topLeft') return (wall.row-frame.top)*100 + (wall.col-frame.left);
          if (side === 'topRight') return (wall.row-frame.top)*100 + (frame.right-wall.col);
          if (side === 'left') return (wall.col-frame.left)*100 + Math.abs(wall.row-centerRow);
          return (frame.right-wall.col)*100 + Math.abs(wall.row-centerRow);
        };
        const horizontal = side === 'bottom' || side === 'top' || side === 'topLeft' || side === 'topRight';
        let bestPair = null; let bestScore = Infinity;
        wallCells.forEach(function (first, firstIndex) {
          if (removed[firstIndex]) return;
          wallCells.forEach(function (second, secondIndex) {
            if (secondIndex <= firstIndex || removed[secondIndex]) return;
            const dr = second.row - first.row; const dc = second.col - first.col;
            if (horizontal ? (dr !== 0 || Math.abs(dc) !== 1) : (dc !== 0 || Math.abs(dr) !== 1)) return;
            const pair = [first, second];
            const separated = chosenGates.every(function (gate) {
              return pair.every(function (point) {
                return Math.max(Math.abs(point.row - gate.row), Math.abs(point.col - gate.col)) > 1;
              });
            });
            if (!separated) return;
            const candidateScore = score(first) + score(second);
            if (candidateScore < bestScore) { bestScore = candidateScore; bestPair = [firstIndex, secondIndex]; }
          });
        });
        if (!bestPair) return;
        bestPair.forEach(function (index) { removed[index] = true; chosenGates.push(wallCells[index]); });
      });
      return wallCells.filter(function (_,index) { return !removed[index]; });
    }
    function allBricksReachable(wallCells) {
      const wallSet = {};
      wallCells.forEach(function (wall) { wallSet[key(wall.row,wall.col)] = true; });
      const startRow = rows - 1; const startCol = Math.floor(cols / 2);
      const queue = [[startRow,startCol]]; const visited = {};
      visited[key(startRow,startCol)] = true;
      for (let index = 0; index < queue.length; index += 1) {
        const current = queue[index];
        [[-1,0],[1,0],[0,-1],[0,1]].forEach(function (delta) {
          const row = current[0] + delta[0]; const col = current[1] + delta[1]; const cellKey = key(row,col);
          if (row < 0 || row >= rows || col < 0 || col >= cols || wallSet[cellKey] || visited[cellKey]) return;
          visited[cellKey] = true; queue.push([row,col]);
        });
      }
      return selected.every(function (cellKey) { return visited[cellKey]; });
    }
    let wallsToDraw = getWallCells(wallMap);
    if (!allBricksReachable(wallsToDraw)) {
      const points = selected.map(function (cellKey) {
        const parts = cellKey.split(':'); return { x:Number(parts[1]), y:Number(parts[0]) };
      }).sort(function (a,b) { return a.x-b.x || a.y-b.y; });
      const cross = function (origin,a,b) { return (a.x-origin.x)*(b.y-origin.y)-(a.y-origin.y)*(b.x-origin.x); };
      const lower=[]; const upper=[];
      points.forEach(function (point) { while(lower.length>=2&&cross(lower[lower.length-2],lower[lower.length-1],point)<=0)lower.pop(); lower.push(point); });
      for(let index=points.length-1;index>=0;index-=1){const point=points[index];while(upper.length>=2&&cross(upper[upper.length-2],upper[upper.length-1],point)<=0)upper.pop();upper.push(point);}
      const hull=lower.slice(0,-1).concat(upper.slice(0,-1));
      const hullMap={};
      function distanceToHull(x,y){let minimum=Infinity;for(let index=0;index<hull.length;index+=1){const a=hull[index];const b=hull[(index+1)%hull.length];const dx=b.x-a.x;const dy=b.y-a.y;const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);const px=a.x+t*dx;const py=a.y+t*dy;minimum=Math.min(minimum,Math.sqrt((x-px)*(x-px)+(y-py)*(y-py)));}return minimum;}
      for(let row=frame.top;row<=frame.bottom;row+=1){for(let col=frame.left;col<=frame.right;col+=1){const cellKey=key(row,col);if(brickMap[cellKey])continue;const insideHull=polygon(col,row,hull.map(function(point){return[point.x,point.y];}));const distance=distanceToHull(col,row);if(!insideHull&&distance>0.25&&distance<=1.55)hullMap[cellKey]={row:row,col:col};}}
      wallsToDraw = getWallCells(hullMap);
    }
    wallsToDraw.forEach(function (wall) {
      cells.push({ type:'wall', x:left+wall.col*step, y:top+wall.row*step, w:tile, h:tile, row:wall.row, col:wall.col });
    });
    return cells;
  }
  function makeLevelLayout() {
    if (level >= 21) {
      const silhouette = makeSilhouetteLevelLayout();
      markBonusBricks(silhouette, level);
      return silhouette;
    }
    const cols = Math.max(16, Math.floor((width - 24 + 2) / 16));
    const rows = 20;
    const gap = 2;
    const tile = clamp((width - 24 - gap * (cols - 1)) / cols, 11, 14);
    const step = tile + gap;
    const totalWidth = cols * tile + (cols - 1) * gap;
    const left = (width - totalWidth) / 2;
    const top = Math.max(40, height * 0.09);
    const cells = [];
    const wallCells = {};
    const frame = { left: 1, right: cols - 2, top: 1, bottom: rows - 2 };

    function key(row, col) { return row + ':' + col; }
    function addWall(row, col) {
      if (row < frame.top || row > frame.bottom || col < frame.left || col > frame.right) return;
      wallCells[key(row, col)] = true;
    }

    // Each board has a rectangular enclosure and a deliberate entrance. Later
    // entrances move sideways and narrow slightly, so the ball's route matters.
    const openingWidth = level <= 5 ? 3 : (level <= 12 ? 2 : 1);
    const openingCenter = level <= 5 ? Math.floor(cols / 2) :
      frame.left + 2 + ((level * 5) % Math.max(1, cols - 6));
    const openingStart = clamp(openingCenter - Math.floor(openingWidth / 2), frame.left + 1, frame.right - openingWidth);
    for (let row = frame.top; row <= frame.bottom; row += 1) {
      for (let col = frame.left; col <= frame.right; col += 1) {
        const boundary = row === frame.top || row === frame.bottom || col === frame.left || col === frame.right;
        const entrance = row === frame.bottom && col >= openingStart && col < openingStart + openingWidth;
        if (boundary && !entrance) addWall(row, col);
      }
    }

    // Inner wall motifs change by level; each tier adds another staggered
    // baffle while leaving routes between the wall ends.
    if (level > 1) {
      const tier = 1 + Math.floor((level - 2) / 5);
      const mode = (level - 2) % 5;
      const insideWidth = frame.right - frame.left - 1;
      const insideHeight = frame.bottom - frame.top - 2;
      if (mode === 0) {
        for (let rail = 0; rail < tier; rail += 1) {
          const col = frame.left + 2 + Math.round((rail + 1) * (insideWidth - 4) / (tier + 1));
          for (let row = frame.top + 2; row < frame.bottom - 1; row += 1) {
            if ((row + rail * 2 + level) % 6 > 1) addWall(row, col);
          }
        }
      } else if (mode === 1) {
        for (let shelf = 0; shelf < tier; shelf += 1) {
          const row = frame.top + 3 + Math.round((shelf + 1) * (insideHeight - 4) / (tier + 1));
          for (let col = frame.left + 1; col < frame.right; col += 1) {
            if ((col + shelf * 3 + level) % 7 > 1) addWall(row, col);
          }
        }
      } else if (mode === 2) {
        for (let rail = 0; rail < tier; rail += 1) {
          for (let row = frame.top + 2; row < frame.bottom - 1; row += 1) {
            const span = Math.max(3, insideWidth - 3);
            const col = frame.left + 2 + ((row * (rail + 2) + level * 3 + rail * 5) % span);
            if ((row + rail) % 5 !== 0) addWall(row, col);
          }
        }
      } else if (mode === 3) {
        const centerCol = Math.floor(cols / 2);
        for (let row = frame.top + 2; row < frame.bottom - 1; row += 1) {
          if ((row + level) % 6 > 1) addWall(row, centerCol);
        }
        for (let shelf = 0; shelf < tier; shelf += 1) {
          const row = frame.top + 4 + shelf * 3;
          if (row >= frame.bottom - 1) break;
          for (let col = frame.left + 2; col < frame.right - 1; col += 1) {
            if ((col + shelf + level) % 8 > 1) addWall(row, col);
          }
        }
      } else {
        for (let shelf = 0; shelf < tier + 1; shelf += 1) {
          const row = frame.top + 3 + shelf * 3;
          if (row >= frame.bottom - 1) break;
          const direction = shelf % 2 === 0 ? 1 : -1;
          const startCol = direction > 0 ? frame.left + 1 : frame.right - 1;
          const endCol = direction > 0 ? frame.right : frame.left;
          for (let col = startCol; direction > 0 ? col < endCol : col > endCol; col += direction) {
            if ((col + shelf * 2 + level) % 8 > 1) addWall(row, col);
          }
        }
      }
    }

    const colors = palettes[(level - 1) % palettes.length];
    const firstLevelTree = [1, 3, 5, 3, 5, 7, 9, 5, 7, 9, 11];
    const firstLevelOrnaments = {
      '0:0': '#ffd177',
      '2:1': '#ff6685', '2:3': '#af9aff',
      '4:2': '#ffd177',
      '5:1': '#af9aff', '5:5': '#ff6685',
      '6:2': '#ff6685', '6:4': '#af9aff', '6:6': '#ffd177',
      '7:2': '#ff6685',
      '8:1': '#ffd177', '8:5': '#af9aff',
      '9:1': '#ff6685', '9:4': '#af9aff', '9:7': '#ff6685',
      '10:1': '#af9aff', '10:3': '#ffd177', '10:7': '#ff6685', '10:9': '#af9aff'
    };
    if (level === 1) {
      const center = Math.floor(cols / 2);
      const treeStartRow = frame.top + 2;
      firstLevelTree.forEach(function (brickWidth, index) {
        const row = treeStartRow + index;
        const firstCol = center - Math.floor(brickWidth / 2);
        for (let offset = 0; offset < brickWidth; offset += 1) {
          const col = firstCol + offset;
          const x = left + col * step;
          const y = top + row * step;
          const color = firstLevelOrnaments[index + ':' + offset] || '#77e2c8';
          cells.push({ type: 'brick', x: x, y: y, w: tile, h: tile, hp: 1, maxHp: 1,
            color: color, row: row, col: col });
        }
      });
      for (let trunkStep = 0; trunkStep < 2; trunkStep += 1) {
        const trunkRow = treeStartRow + firstLevelTree.length + trunkStep;
        for (let offset = -1; offset <= 1; offset += 1) {
          const col = center + offset;
          cells.push({ type: 'brick', x: left + col * step, y: top + trunkRow * step, w: tile, h: tile,
            hp: 1, maxHp: 1, color: '#d69564', row: trunkRow, col: col });
        }
      }
    } else {
      function motifMetric(nx, ny) {
        const y = ny - 0.48;
        const theta = Math.atan2(y * 1.5, nx);
        const radius = Math.sqrt(nx * nx + y * y * 2.25);
        const ring = function (cx, cy, rx, ry) {
          return Math.abs(Math.sqrt(((nx - cx) / rx) * ((nx - cx) / rx) + ((ny - cy) / ry) * ((ny - cy) / ry)) - 1);
        };
        if (level === 2) return radius;
        if (level === 3) return Math.abs(nx) + Math.abs(y) * 1.55;
        if (level === 4) return Math.abs(nx) - (0.08 + ny * 0.72);
        if (level === 5) return Math.abs(nx - 0.46 * Math.sin(ny * 9));
        if (level === 6) return Math.abs(radius - 0.43);
        if (level === 7) return Math.min(ring(-0.36, 0.43, 0.27, 0.23), ring(0.36, 0.43, 0.27, 0.23));
        if (level === 8) return Math.min(Math.abs(nx) * 1.4, Math.abs(y) * 2.1);
        if (level === 9) return Math.abs(radius - (0.08 + (theta + Math.PI) * 0.075));
        if (level === 10) return radius / (0.57 + 0.22 * Math.cos(theta * 5));
        if (level === 11) return Math.abs(nx - (ny - 0.48) * 0.82);
        if (level === 12) return Math.min(Math.abs(nx - 0.36 * Math.sin(ny * 12)), Math.abs(nx + 0.36 * Math.sin(ny * 12)));
        if (level === 13) return Math.abs(nx) + Math.max(0, 0.56 - ny) * 0.42;
        if (level === 14) return Math.abs(radius - (0.20 + 0.13 * Math.cos(theta * 4)));
        if (level === 15) return radius * Math.abs(Math.sin(theta * 3));
        if (level === 16) return Math.abs(radius - (0.30 + 0.12 * Math.sin(theta * 2)));
        if (level === 17) return Math.max(Math.abs(nx) * 0.86, Math.abs(y) * 1.3);
        if (level === 18) return Math.min(Math.abs(y - 0.23 * Math.sin(nx * 6)), Math.abs(y + 0.23 * Math.sin(nx * 6)));
        if (level === 19) return Math.min(ring(-0.4, 0.42, 0.23, 0.2), ring(0, 0.42, 0.23, 0.2), ring(0.4, 0.42, 0.23, 0.2));
        return Math.abs(radius - (0.06 + (theta + Math.PI) * 0.065));
      }

      const candidates = [];
      for (let row = frame.top + 1; row < frame.bottom; row += 1) {
        for (let col = frame.left + 1; col < frame.right; col += 1) {
          if (wallCells[key(row, col)]) continue;
          const nx = ((col + 0.5) / cols) * 2 - 1;
          const ny = (row + 0.5) / rows;
          candidates.push({ row: row, col: col, metric: motifMetric(nx, ny) });
        }
      }
      candidates.sort(function (a, b) { return a.metric - b.metric || a.row - b.row || a.col - b.col; });
      const targetBricks = 34 + (level - 1) * 5;
      candidates.slice(0, targetBricks).forEach(function (cell) {
        const hard = level >= 8 && (cell.row * 3 + cell.col) % 4 === 0;
        const triple = level >= 17 && (cell.row + cell.col * 2) % 13 === 0;
        const double = level >= 5 && (hard || (cell.row + cell.col * 2) % 7 === 0);
        const hp = triple ? 3 : (double ? 2 : 1);
        const x = left + cell.col * step;
        const y = top + cell.row * step;
        cells.push({ type: 'brick', x: x, y: y, w: tile, h: tile, hp: hp, maxHp: hp,
          color: colors[(cell.row + cell.col) % colors.length], row: cell.row, col: cell.col });
      });
    }

    Object.keys(wallCells).forEach(function (cellKey) {
      const parts = cellKey.split(':');
      const row = Number(parts[0]); const col = Number(parts[1]);
      cells.push({ type: 'wall', x: left + col * step, y: top + row * step, w: tile, h: tile, row: row, col: col });
    });
    markBonusBricks(cells, level);
    return cells;
  }

  function markBonusBricks(cells, levelNumber) {
    const brickCells = cells.filter(function (cell) { return cell.type === 'brick'; });
    if (!brickCells.length) return;

    // Keep special bricks near one fifth of the board, with all three reward
    // families represented and spread around the board.
    const bonusCount = Math.min(brickCells.length, Math.max(3, Math.round(brickCells.length * 0.2)));
    const selected = [];
    let nextIndex = (levelNumber * 37) % brickCells.length;
    selected.push(brickCells[nextIndex]);
    while (selected.length < bonusCount) {
      let best = null;
      let bestDistance = -1;
      const startIndex = (levelNumber * 17 + selected.length * 13) % brickCells.length;
      for (let offset = 0; offset < brickCells.length; offset += 1) {
        const candidate = brickCells[(startIndex + offset) % brickCells.length];
        if (selected.indexOf(candidate) !== -1) continue;
        let nearest = Infinity;
        selected.forEach(function (placed) {
          const rowDistance = candidate.row - placed.row;
          const colDistance = candidate.col - placed.col;
          nearest = Math.min(nearest, rowDistance * rowDistance + colDistance * colDistance);
        });
        if (nearest > bestDistance) { bestDistance = nearest; best = candidate; }
      }
      if (!best) break;
      selected.push(best);
    }

    const kinds = ['heart', 'wide', 'multi'];
    const counts = { heart: Math.floor(bonusCount / 3), wide: Math.floor(bonusCount / 3), multi: Math.floor(bonusCount / 3) };
    for (let extra = 0; extra < bonusCount % 3; extra += 1) {
      counts[kinds[(levelNumber + extra) % kinds.length]] += 1;
    }
    let kindIndex = levelNumber % kinds.length;
    let multiVariant = levelNumber % 2 === 0 ? 2 : 3;
    selected.forEach(function (brick) {
      let attempts = 0;
      while (attempts < kinds.length && counts[kinds[kindIndex]] <= 0) {
        kindIndex = (kindIndex + 1) % kinds.length;
        attempts += 1;
      }
      let kind = kinds[kindIndex];
      counts[kind] -= 1;
      if (kind === 'multi') {
        kind = 'multi' + multiVariant;
        multiVariant = multiVariant === 2 ? 3 : 2;
      }
      brick.bonus = kind;
      brick.bonusColor = kind === 'heart' ? '#ff8fb5' : (kind === 'wide' ? '#65ead0' : '#b39aff');
      brick.color = brick.bonusColor;
      kindIndex = (kindIndex + 1) % kinds.length;
    });
  }

  function resetLevel() {
    const layout = makeLevelLayout();
    bricks = layout.filter(cell => cell.type === 'brick');
    walls = layout.filter(cell => cell.type === 'wall');
    bricksBroken = 0;
    brickHits = 0;
    paddle.w = level >= 8 ? 78 : (level >= 5 ? 83 : 88);
    paddle.wideUntil = 0;
    paddle.y = height - paddleBottomInset;
    balls = [{ x: paddle.x, y: paddle.y - 15, vx: 0, vy: 0, r: 6.5, launched: false, trail: [] }];
    drops = [];
    particles = [];
    combo = 0;
    achievementBoardScene = {
      width: width,
      height: height,
      walls: walls.map(function (wall) { return Object.assign({}, wall); }),
      bricks: bricks.map(function (brick) { return Object.assign({}, brick); }),
      drops: [],
      particles: [],
      balls: balls.map(function (ball) { return Object.assign({}, ball, { trail: [] }); }),
      paddle: Object.assign({}, paddle),
      message: '',
      messageUntil: 0
    };
  }

  function startLevel(selectedLevel, preserveRun) {
    const targetLevel = Math.floor(Number(selectedLevel));
    if (sharing || targetLevel < 1 || targetLevel > unlockedLevel || targetLevel > maxLevel) return;
    if (!preserveRun) { score = 0; lives = 3; }
    level = targetLevel; state = 'playing';
    levelScoreAtStart = score;
    levelElapsedSeconds = 0;
    lastLevelBonus = { hitScore: 0, lifeBonus: 0, speedBonus: 0 };
    paddle.x = width / 2; paddle.targetX = paddle.x; paddle.vx = 0;
    resetLevel();
    updateHud();
    resultPanel.classList.add('hidden');
    welcomePanel.classList.add('hidden');
    levelSelectPanel.classList.add('hidden');
    levelSelectShortcut.classList.add('hidden');
    overlay.classList.add('hidden');
    beginRecording();
    playTone(520, 0.07, 'sine');
  }

  function getMiniTool() {
    return window.xhs && window.xhs.miniTool;
  }

  async function initializeHaptics() {
    const miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.vibrateShort !== 'function') return;
    let options = window.xhs && window.xhs.launchOptions;
    let buildVersion = Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion);
    if ((!Number.isFinite(buildVersion) || buildVersion <= 0) && typeof miniTool.getLaunchOptions === 'function') {
      try {
        options = await miniTool.getLaunchOptions();
        buildVersion = Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion);
      } catch (_) { return; }
    }
    hapticClientSupported = Number.isFinite(buildVersion) && Math.floor(buildVersion / 1000) >= 9500;
  }

  function vibrateOnImpact(strength) {
    const miniTool = getMiniTool();
    if (window.xhs) {
      if (!hapticClientSupported || !miniTool || typeof miniTool.vibrateShort !== 'function') return;
      try {
        const pending = miniTool.vibrateShort({ type: strength });
        if (pending && typeof pending.catch === 'function') pending.catch(function () {});
      } catch (_) { /* 触觉反馈失败不影响游戏 */ }
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(strength === 'medium' ? 120 : 1); } catch (_) {}
    }
  }

  async function ensureLevelProgressLoaded(forceReload) {
    if (progressLoadPromise) return progressLoadPromise;
    if (!forceReload && progressStorageState !== 'unloaded') return;

    progressStorageState = 'loading';
    progressLoadPromise = (async () => {
      const miniTool = getMiniTool();
      if (!miniTool) {
        progressStorageState = 'unavailable';
        return;
      }

      const xhs = window.xhs;
      let launchOptions = xhs && xhs.launchOptions;
      let buildVersion = Number(launchOptions && launchOptions.miniToolEnv && launchOptions.miniToolEnv.buildVersion);
      if ((!Number.isSafeInteger(buildVersion) || buildVersion <= 0) && typeof miniTool.getLaunchOptions === 'function') {
        try {
          launchOptions = await miniTool.getLaunchOptions();
          buildVersion = Number(launchOptions && launchOptions.miniToolEnv && launchOptions.miniToolEnv.buildVersion);
        } catch (_) {
          buildVersion = 0;
        }
      }

      const clientVersion = Number.isSafeInteger(buildVersion) && buildVersion > 0 ? Math.floor(buildVersion / 1000) : 0;
      if (clientVersion < 9460 || typeof miniTool.getStorage !== 'function' || typeof miniTool.setStorage !== 'function') {
        progressStorageState = 'unavailable';
        return;
      }

      progressStorageTool = miniTool;
      try {
        const result = await miniTool.getStorage({ key: levelProgressStorageKey });
        if (!result || (result.errMsg && result.errMsg !== 'getStorage:ok')) throw new Error('本地进度读取失败');
        const savedData = result.data;
        if (savedData === null || savedData === '') {
          progressStorageState = 'ready';
          return;
        }
        if (typeof savedData !== 'string') throw new Error('本地进度格式无效');
        const savedProgress = JSON.parse(savedData);
        const savedUnlocked = Number(savedProgress && savedProgress.unlockedLevel);
        const savedCompleted = Number(savedProgress && savedProgress.completedLevel);
        const oldSave = savedProgress.version === 1 && Number.isInteger(savedUnlocked) && Number.isInteger(savedCompleted) &&
          savedUnlocked >= 1 && savedUnlocked <= 10 && savedCompleted >= 0 && savedCompleted <= 10 &&
          savedUnlocked === Math.min(savedCompleted + 1, 10);
        const previousTwentyLevelSave = savedProgress.version === 2 && savedCompleted === 20 && savedUnlocked === 20;
        const currentSave = savedProgress.version === 2 && Number.isInteger(savedUnlocked) && Number.isInteger(savedCompleted) &&
          savedUnlocked >= 1 && savedUnlocked <= maxLevel && savedCompleted >= 0 && savedCompleted <= maxLevel &&
          (savedUnlocked === Math.min(savedCompleted + 1, maxLevel) || previousTwentyLevelSave);
        if (!oldSave && !currentSave) {
          throw new Error('本地进度格式无效');
        }
        completedLevel = Math.max(completedLevel, savedCompleted);
        unlockedLevel = Math.max(unlockedLevel, Math.min(completedLevel + 1, maxLevel));
        progressStorageState = 'ready';
        if (oldSave || previousTwentyLevelSave) await saveLevelProgress();
      } catch (_) {
        progressStorageState = 'read-error';
      }
    })();

    try {
      await progressLoadPromise;
    } catch (_) {
      progressStorageState = 'read-error';
    } finally {
      progressLoadPromise = null;
    }
  }

  function updateLevelProgressView() {
    levelSelectFooter.classList.add('hidden');
    levelProgressRetry.classList.add('hidden');
    if (progressStorageState === 'read-error') {
      levelSelectStatus.textContent = '进度读取失败，旧存档未修改。';
      levelProgressRetry.textContent = '重试读取';
      levelProgressRetry.classList.remove('hidden');
      levelSelectFooter.classList.remove('hidden');
    } else if (progressStorageState === 'unavailable') {
      levelSelectStatus.textContent = '本机暂不支持保存关卡进度。';
      levelSelectFooter.classList.remove('hidden');
    } else if (progressStorageState === 'saving') {
      levelSelectStatus.textContent = '';
    } else if (progressStorageState === 'write-error') {
      levelSelectStatus.textContent = '进度未能保存。';
      levelProgressRetry.textContent = '重试保存';
      levelProgressRetry.classList.remove('hidden');
      levelSelectFooter.classList.remove('hidden');
    } else if (progressStorageState === 'loading' || progressStorageState === 'unloaded') {
      levelSelectStatus.textContent = '';
    } else {
      levelSelectStatus.textContent = '';
    }

    levelPath.innerHTML = '';
    for (let number = 1; number <= maxLevel; number += 1) {
      const nodeState = number <= completedLevel ? 'completed' : (number <= unlockedLevel ? 'unlocked' : 'locked');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'level-node';
      button.setAttribute('data-state', nodeState);
      const storageReadBlocked = progressStorageState === 'loading' || progressStorageState === 'unloaded';
      button.disabled = nodeState === 'locked' || storageReadBlocked;
      button.setAttribute('data-unavailable', storageReadBlocked ? 'true' : 'false');
      button.setAttribute('aria-label', storageReadBlocked ? '第 ' + number + ' 关，进度读取中或失败' :
        (nodeState === 'locked' ? '第 ' + number + ' 关，未解锁' : '开始第 ' + number + ' 关'));

      const disc = document.createElement('span');
      disc.className = 'level-node-disc';
      disc.textContent = nodeState === 'locked' ? '🔒' : String(number);
      button.appendChild(disc);
      button.addEventListener('click', () => startLevel(number));
      levelPath.appendChild(button);
    }
  }

  function openLevelSelect() {
    if (sharing) return;
    overlay.classList.remove('hidden', 'result-overlay');
    welcomePanel.classList.add('hidden');
    resultPanel.classList.add('hidden');
    levelSelectPanel.classList.remove('hidden');
    levelSelectShortcut.classList.add('hidden');
    levelSelectStatus.textContent = '';
    levelProgressRetry.classList.add('hidden');
    levelPath.innerHTML = '';
    levelPathScroll.scrollTop = 0;
    ensureLevelProgressLoaded(false).then(updateLevelProgressView);
  }

  function showWelcomeHome() {
    overlay.classList.remove('hidden', 'result-overlay');
    levelSelectPanel.classList.add('hidden');
    resultPanel.classList.add('hidden');
    welcomePanel.classList.remove('hidden');
    if (state === 'over') {
      overlayTitle.textContent = '本关未通关';
      overlayCopy.textContent = '第 ' + level + ' 关';
      overlayCopy.classList.remove('hidden');
      startLabel.textContent = '重试本关';
      levelSelectShortcut.classList.remove('hidden');
    } else {
      overlayTitle.textContent = '弹弹星球';
      overlayCopy.classList.add('hidden');
      startLabel.textContent = '开始游戏';
      levelSelectShortcut.classList.add('hidden');
    }
  }

  async function saveLevelProgress() {
    if (!progressStorageTool || (progressStorageState !== 'ready' && progressStorageState !== 'write-error')) return false;
    progressStorageState = 'saving';
    progressSavePromise = (async () => {
      try {
        const result = await progressStorageTool.setStorage({
          key: levelProgressStorageKey,
          data: JSON.stringify({ version: 2, unlockedLevel: unlockedLevel, completedLevel: completedLevel })
        });
        if (!result || result.errMsg !== 'setStorage:ok') throw new Error('本地进度保存未确认');
        progressStorageState = 'ready';
        return true;
      } catch (_) {
        progressStorageState = 'write-error';
        return false;
      }
    })();
    await progressSavePromise;
    if (!levelSelectPanel.classList.contains('hidden')) updateLevelProgressView();
    return progressStorageState === 'ready';
  }

  function markCurrentLevelCompleted() {
    completedLevel = Math.max(completedLevel, level);
    unlockedLevel = Math.max(unlockedLevel, Math.min(level + 1, maxLevel));
    if (progressStorageState === 'ready' || progressStorageState === 'write-error') {
      saveLevelProgress();
    }
  }

  async function retryLevelProgress() {
    if (progressStorageState === 'read-error' || progressStorageState === 'unloaded') {
      progressStorageState = 'unloaded';
      await ensureLevelProgressLoaded(true);
      updateLevelProgressView();
    } else if (progressStorageState === 'write-error') {
      await saveLevelProgress();
      updateLevelProgressView();
    }
  }

  async function canUseVideoSave(miniTool) {
    if (!miniTool || typeof miniTool.saveMediaToPhotosAlbum !== 'function') return false;
    if (videoSaveSupported !== null) return videoSaveSupported;
    if (videoSaveCheckPromise) return videoSaveCheckPromise;
    videoSaveCheckPromise = (async () => {
      const xhs = window.xhs;
      let launchOptions = xhs && xhs.launchOptions;
      let env = launchOptions && launchOptions.miniToolEnv;
      let buildVersion = Number(env && env.buildVersion);
      if ((!Number.isFinite(buildVersion) || buildVersion <= 0) && typeof miniTool.getLaunchOptions === 'function') {
        try {
          launchOptions = await miniTool.getLaunchOptions();
          env = launchOptions && launchOptions.miniToolEnv;
          buildVersion = Number(env && env.buildVersion);
        } catch (_) { buildVersion = 0; }
      }
      videoSaveSupported = Number.isFinite(buildVersion) && buildVersion > 0 && Math.floor(buildVersion / 1000) >= 9560;
      return videoSaveSupported;
    })();
    const supported = await videoSaveCheckPromise;
    videoSaveCheckPromise = null;
    return supported;
  }

  function createRecorderCanvas() {
    if (recorderCanvas) return true;
    const targetWidth = 480;
    const targetHeight = Math.max(640, Math.min(960, Math.round(targetWidth * height / Math.max(1, width))));
    recorderCanvas = document.createElement('canvas');
    recorderCanvas.width = targetWidth;
    recorderCanvas.height = targetHeight;
    recorderContext = recorderCanvas.getContext('2d');
    return !!recorderContext;
  }

  function captureReplayScene(now) {
    // Only brick HP changes during a level. Share each immutable board revision
    // across frames instead of cloning hundreds of unchanged bricks every tick.
    const brickKey = replayBrickObjects.map(brick => brick.hp).join(',');
    if (brickKey !== replayBrickKey) {
      replayBrickKey = brickKey;
      replayBrickScene = replayBrickObjects.filter(brick => brick.hp > 0).map(brick => Object.assign({}, brick));
    }
    return {
      width: width, height: height, level: level, score: score,
      bricks: replayBrickScene, walls: walls, paddle: Object.assign({}, paddle),
      balls: balls.map(ball => ({ x: ball.x, y: ball.y, r: ball.r, trail: ball.trail.map(point => ({ x: point.x, y: point.y })) })),
      drops: drops.map(drop => ({ x: drop.x, y: drop.y, kind: drop.kind })),
      particles: particles.slice(-80).map(particle => ({ x: particle.x, y: particle.y, r: particle.r, age: particle.age, life: particle.life, color: particle.color })),
      message: now < messageUntil ? message : '', messageUntil: messageUntil,
      shake: Object.assign({}, impactShake),
      time: now, ending: false
    };
  }

  function drawReplayFrame(sourceMilliseconds) {
    const capturedFrame = replayTimeline && replayTimeline.frameAt(sourceMilliseconds);
    if (!capturedFrame) throw new Error('本局回放画面尚未准备好');
    const scene = capturedFrame.scene;
    const out = recorderContext;
    out.fillStyle = '#0b1228';
    out.fillRect(0, 0, recorderCanvas.width, recorderCanvas.height);
    out.save();
    out.translate(0, 34);
    out.scale(recorderCanvas.width / scene.width, (recorderCanvas.height - 74) / scene.height);
    renderScene(out, scene, scene.time);
    out.restore();
    out.fillStyle = '#eef2ff'; out.font = '700 16px sans-serif'; out.textAlign = 'left'; out.textBaseline = 'middle';
    out.fillText('弹弹星球', 18, 18);
    out.textAlign = 'right'; out.fillStyle = '#b9c5e8';
    out.fillText('第 ' + scene.level + ' 关  ·  ' + formatScore(scene.score) + ' 分', recorderCanvas.width - 18, 18);
    out.textAlign = 'center'; out.fillStyle = '#9debd9'; out.font = '600 12px sans-serif';
    out.fillText(scene.ending ? '本关通关 ✦ 来挑战我的记录' : '拖动挡板，接住每一颗星', recorderCanvas.width / 2, recorderCanvas.height - 20);
  }

  function setShareState(message, enabled) {
    shareStatus.textContent = message || '';
    shareButton.disabled = !enabled || sharing;
    shareButton.textContent = sharing ? '正在保存并打开发布页…' : (enabled ? '发布本局视频' : '当前设备暂不支持录屏发布');
  }

  function canRecordGameAudio() {
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      audioContext = audioContext || new AudioCtor();
      return typeof audioContext.createMediaStreamDestination === 'function';
    } catch (_) {
      return false;
    }
  }

  function beginRecording() {
    window.clearInterval(recorderTimer); recorderTimer = 0;
    window.clearTimeout(recordingEndTimer); recordingEndTimer = 0;
    if (liveRecording) liveRecording.stop(new Error('已开始新的一局'));
    liveRecording = null;
    preparedRecordingResult = null; recordingReady = false; recordingFailure = '';
    recordingFilePath = '';
    const captureCanvas = createRecorderCanvas();
    const Recorder = window.MediaRecorder;
    const hasAudio = canRecordGameAudio();
    replayTimeline = null;
    if (!captureCanvas || !recorderCanvas.captureStream || !Recorder || typeof Recorder.isTypeSupported !== 'function' ||
      !hasAudio || typeof window.StarReplayTimeline !== 'function' || typeof window.StarLiveRecording !== 'function') {
      recordingFailure = '当前设备缺少带音效的 MP4 录制能力，游戏仍可正常玩。';
      return;
    }
    const mime = ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'video/mp4'].find(type => Recorder.isTypeSupported(type));
    if (!mime) {
      recordingFailure = '当前设备无法生成带游戏音效的 MP4 录屏，游戏仍可正常玩。';
      return;
    }
    replayTimeline = new window.StarReplayTimeline(performance.now());
    replayBrickObjects = bricks.slice(); replayBrickKey = ''; replayBrickScene = [];
    const timeline = replayTimeline;
    resumeAudioFromUserAction();
    timeline.capture(captureReplayScene(timeline.startedAt), timeline.startedAt, true);
    try {
      // Prime the audio graph during the first 10s, before the clip begins.
      liveRecording = new window.StarLiveRecording(recorderCanvas, audioContext, mime, completed => {
        if (liveRecording !== completed) return;
        if (completed.error) recordingFailure = completed.error.message;
        if (timeline.finished) { recordingReady = !!completed.blob && !recordingFailure; refreshShareControls(); }
      }, true);
    } catch (error) { recordingFailure = error.message || '本局录屏启动失败'; }

    recorderTimer = window.setInterval(() => {
      if (timeline.finished) { window.clearInterval(recorderTimer); recorderTimer = 0; return; }
      const now = performance.now();
      if (timeline.shouldCapture(now, false)) timeline.capture(captureReplayScene(now), now, false);
      const elapsed = now - timeline.startedAt;
      if (elapsed >= timeline.windowStart && liveRecording && !liveRecording.started && !recordingFailure) {
        try {
          if (audioContext.state !== 'running' || document.hidden) throw new Error('录屏被设备暂停，请重新玩一局');
          drawReplayFrame(elapsed);
          const session = liveRecording;
          session.start();
          recordingEndTimer = window.setTimeout(() => session.stop(), Math.max(0, timeline.windowEnd - elapsed));
        } catch (error) { recordingFailure = error.message || '本局录屏启动失败'; }
      }
      if (liveRecording && liveRecording.active && elapsed <= timeline.windowEnd) drawReplayFrame(elapsed);
      if (timeline.captureLocked) {
        if (liveRecording) liveRecording.stop();
        window.clearInterval(recorderTimer); recorderTimer = 0;
      }
    }, 1000 / 12);
  }

  function finishRecording() {
    window.clearInterval(recorderTimer); recorderTimer = 0;
    window.clearTimeout(recordingEndTimer); recordingEndTimer = 0;
    if (liveRecording) liveRecording.stop();
    if (!replayTimeline || recordingFailure) { recordingReady = false; return; }
    const now = performance.now();
    const finalScene = captureReplayScene(now);
    finalScene.ending = true;
    replayTimeline.finish(finalScene, now);
    render(now);
    if (replayTimeline.unavailable) {
      recordingFailure = '本局不足 10 秒，无法截取第 10–20 秒的视频片段。';
      recordingReady = false;
      refreshShareControls();
      return;
    }
    recordingReady = !!(liveRecording && liveRecording.blob && !liveRecording.error);
    if (!liveRecording || !liveRecording.started) recordingFailure = '本局未录下视频，请重新玩一局';
    refreshShareControls();
  }

  async function refreshShareControls() {
    const miniTool = getMiniTool();
    const platformReady = miniTool && typeof miniTool.writeTempFile === 'function' &&
      typeof miniTool.postNote === 'function' && await canUseVideoSave(miniTool);
    if (state !== 'levelClear' && state !== 'win') return;
    if (!platformReady) {
      setShareState('需要支持视频发布的小红书客户端 9.56+；浏览器预览不支持此流程。', false);
    } else if (recordingReady) {
      setShareState(replayTimeline && replayTimeline.duration < 10000 ? '已选取原速第 10 秒至通关的画面与同步音效。' : '已选取原速第 10–20 秒、共 10 秒的片段，保留同步游戏音效。', true);
    } else {
      setShareState(recordingFailure || '正在生成本关录屏…', false);
    }
  }

  function blobAsDataUri(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const separator = result.lastIndexOf(',');
        if (separator < 0 || separator === result.length - 1) {
          reject(new Error('录屏数据格式无效'));
          return;
        }
        // Normalize the header to a plain MP4 data URI. In particular, do not
        // pass through `;codecs="...,..."`, whose comma breaks some decoders.
        resolve('data:video/mp4;base64,' + result.slice(separator + 1));
      };
      reader.onerror = () => reject(new Error('无法读取录屏数据'));
      reader.readAsDataURL(blob);
    });
  }

  function resumeAudioFromUserAction() {
    if (!audioContext || audioContext.state !== 'suspended') return Promise.resolve(true);
    try {
      return audioContext.resume().then(() => audioContext.state === 'running', () => false);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function loadRecordedVideo(filePath) {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.style.position = 'fixed';
      video.style.left = '-10000px';
      video.style.top = '0';
      video.style.width = '1px';
      video.style.height = '1px';
      video.style.opacity = '0';
      video.style.pointerEvents = 'none';
      let loadTimer = 0;
      let finished = false;
      const finish = (error) => {
        if (finished) return;
        finished = true;
        window.clearTimeout(loadTimer);
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('error', onError);
        if (error) {
          if (video.parentNode) video.parentNode.removeChild(video);
          reject(error);
        } else {
          resolve(video);
        }
      };
      const onLoaded = () => {
        if (!Number.isFinite(video.duration) || video.duration <= 0) {
          finish(new Error('无法读取本局视频时长'));
          return;
        }
        finish(null);
      };
      const onError = () => finish(new Error('设备无法读取本局 MP4 视频'));
      video.addEventListener('loadedmetadata', onLoaded);
      video.addEventListener('error', onError);
      document.body.appendChild(video);
      loadTimer = window.setTimeout(() => finish(new Error('读取本局视频超时，请稍后重试')), 30000);
      try {
        video.src = filePath;
        video.load();
      } catch (_) {
        finish(new Error('设备无法打开本局 MP4 视频'));
      }
    });
  }

  async function keepVideoExportScreenOn(enabled) {
    const miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.setKeepScreenOn !== 'function' || !await canUseVideoSave(miniTool)) return;
    try { await miniTool.setKeepScreenOn({ keepScreenOn: enabled }); } catch (_) { /* optional on older clients */ }
  }

  async function prepareRecordingForShare(miniTool, audioResumePromise) {
    if (preparedRecordingResult) return preparedRecordingResult;
    if (!replayTimeline || !replayTimeline.finished) throw new Error('本局回放尚未准备好');
    if (!liveRecording) throw new Error('本局未录下视频，请重新玩一局');
    const session = liveRecording;
    await keepVideoExportScreenOn(true);
    try {
      const recorded = await session.completion;
      if (session.error) throw session.error;
      if (!recorded) throw new Error('本局未录下有效视频，请重新玩一局');
      if (!window.StarMp4Export) throw new Error('视频封装组件未加载，请重新打开游戏');
      shareStatus.textContent = '正在整理视频文件…';
      const expectedSeconds = replayTimeline.plan().outputSeconds;
      const normalized = await window.StarMp4Export.normalize(recorded, expectedSeconds);
      const result = normalized.blob;
      if (result.size > maxPublishedVideoBytes) throw new Error('本局视频文件过大，请重新玩一局');
      const file = await miniTool.writeTempFile({ data: await blobAsDataUri(result) });
      if (!file || !file.filePath) throw new Error('本局视频临时文件创建失败');
      const video = await loadRecordedVideo(file.filePath);
      try {
        if (Math.abs(video.duration - normalized.seconds) > 0.5 || video.duration > expectedSeconds + 1) {
          throw new Error('视频时间戳校验失败，请重新玩一局');
        }
        video.pause();
      } finally {
        video.removeAttribute('src');
        try { video.load(); } catch (_) { /* cleanup is best effort */ }
        if (video.parentNode) video.parentNode.removeChild(video);
      }
      preparedRecordingResult = result;
      recordingFilePath = file.filePath;
      return preparedRecordingResult;
    } finally { await keepVideoExportScreenOn(false); }
  }

  async function saveAndPublishRecording() {
    if (!recordingReady || !replayTimeline || !replayTimeline.finished || sharing) return;
    const audioResumePromise = resumeAudioFromUserAction();
    let platformReady = false;
    sharing = true; setShareState('', false);
    playButton.disabled = true; restartButton.disabled = true; posterShareButton.disabled = true; commentShareButton.disabled = true;
    try {
      const miniTool = getMiniTool();
      if (!miniTool || typeof miniTool.writeTempFile !== 'function' || typeof miniTool.postNote !== 'function' || !await canUseVideoSave(miniTool)) {
        throw new Error('需要支持统一媒体保存的 9.56+ 小红书客户端。');
      }
      platformReady = true;
      shareStatus.textContent = '正在准备本局视频，请保持页面打开…';
      await prepareRecordingForShare(miniTool, audioResumePromise);
      // Publishing uses the local MP4 directly.
      const filePath = recordingFilePath;
      if (!filePath) throw new Error('本局视频文件尚未准备好');
      const cover = recorderCanvas.toDataURL('image/jpeg', 0.72);
      const content = '我在弹弹星球连续闯关到第 ' + level + ' 关，本关撞砖 ' + formatCount(brickHits) + ' 次，这段挑战拿下 ' + formatCount(score) + ' 分！连击、剩余生命和通关速度都会加分，一起来比比手速和准度～\n\n#小红书小工具 #弹弹星球 #小工具游戏 #小游戏 #手速挑战 #解压小游戏 #休闲游戏 #创意设计 #WebCoding';
      await miniTool.postNote({
        title: '弹弹星球通关挑战',
        content: content,
        pageType: 'video_publish',
        mediaInfo: { video_resources: { video_url: filePath, cover_url: cover } }
      });
      shareStatus.textContent = '视频和文案已带入发布页；可通过“添加组件 → 小工具”关联弹弹星球。';
    } catch (error) {
      shareStatus.textContent = '没有完成视频准备或打开发布页：' + (error && (error.message || error.errMsg) ? (error.message || error.errMsg) : '请稍后重试');
    } finally {
      sharing = false;
      playButton.disabled = false; restartButton.disabled = false;
      posterShareButton.disabled = false; commentShareButton.disabled = false;
      setShareState(shareStatus.textContent, recordingReady && platformReady);
    }
  }

  async function createAchievementPoster(runScore) {
    const cover = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('封面图加载失败，请重试。'));
      image.src = './assets/home-background.png';
    });
    const poster = document.createElement('canvas');
    poster.width = cover.naturalWidth;
    poster.height = cover.naturalHeight;
    const g = poster.getContext('2d');
    if (!g) throw new Error('无法生成成绩海报');
    g.drawImage(cover, 0, 0);

    // Center the score block on the pill printed into the cover.
    const centerX = poster.width * 0.507;
    const scoreY = poster.height * 0.626;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ecf2ff'; g.font = '700 46px sans-serif';
    g.fillText('本局得分', centerX, poster.height * 0.532);

    const gold = g.createLinearGradient(0, scoreY - 56, 0, scoreY + 56);
    gold.addColorStop(0, '#fff3c4'); gold.addColorStop(1, '#ffd15f');
    g.fillStyle = gold; g.font = '900 144px Arial, sans-serif';
    g.shadowColor = 'rgba(255, 192, 80, .32)'; g.shadowBlur = 22;
    g.fillText(formatCount(runScore), centerX, scoreY, poster.width * 0.8);
    g.shadowBlur = 0;

    g.fillStyle = '#dce8ff'; g.font = '700 36px sans-serif';
    g.fillText('下一颗星，等你来点亮！', centerX, poster.height * 0.727);
    return poster.toDataURL('image/jpeg', 0.9);
  }
  async function publishAchievementPoster() {
    if ((state !== 'levelClear' && state !== 'win') || sharing) return;
    const miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.postNote !== 'function') {
      posterShareStatus.textContent = '当前小红书客户端暂不支持发布图片笔记。';
      return;
    }
    sharing = true;
    posterShareStatus.textContent = '正在生成通关海报并打开图文发布页…';
    posterShareButton.disabled = true; commentShareButton.disabled = true; shareButton.disabled = true;
    playButton.disabled = true; restartButton.disabled = true;
    try {
      const posterData = await createAchievementPoster(score);
      let imageUrl = posterData;
      if (typeof miniTool.writeTempFile === 'function') {
        const imageFile = await miniTool.writeTempFile({ data: posterData });
        if (!imageFile || !imageFile.filePath) throw new Error('海报临时文件创建失败');
        imageUrl = imageFile.filePath;
      }
      const title = level === maxLevel ? '弹弹星球四十关全通' : '弹弹星球通关海报';
      const content = '第 ' + level + ' 关通关啦！✨\n这一局拿下 ' + formatCount(score) + ' 分，撞碎 ' + formatCount(brickHits) + ' 次星星砖，通关时还剩 ' + lives + ' 颗生命。连击、准度和节奏都刚刚好～\n下一关继续冲！来和我比比谁的连续闯关分更高？\n\n#弹弹星球 #小红书小游戏 #小红书小工具 #小工具游戏 #弹球游戏 #手速挑战 #解压小游戏 #休闲游戏 #闯关游戏 #创意设计';
      await miniTool.postNote({
        title: title,
        content: content,
        pageType: 'photo_publish',
        mediaInfo: { image_resources: [{ url: imageUrl }] }
      });
      posterShareStatus.textContent = '图片和文案已带入发布页。请点“添加组件 → 小工具”，再选“弹弹星球”挂载到笔记。';
    } catch (error) {
      posterShareStatus.textContent = '没有完成打开图片发布页：' + (error && (error.message || error.errMsg) ? (error.message || error.errMsg) : '请稍后重试');
    } finally {
      sharing = false;
      posterShareButton.disabled = false; commentShareButton.disabled = false; playButton.disabled = false; restartButton.disabled = false;
      shareButton.disabled = !recordingReady || !videoSaveSupported;
    }
  }

  function createLevelComment(levelNumber) {
    const messages = [
      '我通关了弹弹星球第 ' + levelNumber + ' 关！真的很好玩，推荐你也来试试～',
      '我打通了第 ' + levelNumber + ' 关！这关有点难，不信你自己试试看～',
      '弹弹星球第 ' + levelNumber + ' 关终于过啦！你能不能也通关？来挑战一下～'
    ];
    return messages[(levelNumber - 1) % messages.length];
  }

  function createLevelLayoutCommentImage() {
    const scene = achievementBoardScene;
    if (!scene || scene.width <= 0 || scene.height <= 0 || !scene.bricks.length) {
      throw new Error('本关砖块布局截图暂不可用。');
    }
    const cells = scene.bricks.concat(scene.walls);
    const boardBottom = Math.min(scene.height, Math.max.apply(null,
      cells.map(function (cell) { return cell.y + cell.h; })) + 18);
    const imageWidth = 720;
    const scale = imageWidth / scene.width;
    const imageCanvas = document.createElement('canvas');
    imageCanvas.width = imageWidth;
    imageCanvas.height = Math.max(1, Math.ceil(boardBottom * scale));
    const imageContext = imageCanvas.getContext('2d');
    if (!imageContext) throw new Error('本关砖块布局截图暂不可用。');
    imageContext.scale(scale, scale);
    const layoutScene = Object.assign({}, scene, {
      balls: [],
      drops: [],
      particles: [],
      paddle: Object.assign({}, scene.paddle, { y: boardBottom + 100 }),
      message: '',
      messageUntil: 0
    });
    renderScene(imageContext, layoutScene, performance.now());
    return imageCanvas.toDataURL('image/jpeg', 0.9);
  }

  async function publishLevelComment() {
    if ((state !== 'levelClear' && state !== 'win') || sharing) return;
    const miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.interactionOpenApi !== 'function') {
      commentShareStatus.textContent = '当前小红书客户端暂不支持评论功能。';
      return;
    }

    sharing = true;
    commentShareButton.disabled = true;
    playButton.disabled = true;
    restartButton.disabled = true;
    posterShareButton.disabled = true;
    commentShareStatus.textContent = '正在生成本关截图并打开评论区…';
    try {
      let buildVersion = readRankBuildVersion(window.xhs && window.xhs.launchOptions);
      if (!buildVersion && typeof miniTool.getLaunchOptions === 'function') {
        try {
          buildVersion = readRankBuildVersion(await miniTool.getLaunchOptions());
        } catch (_) { buildVersion = 0; }
      }
      if (buildVersion < 9490) {
        throw new Error('评论功能需要小红书客户端 9.49 或更新版本。');
      }
      if (typeof miniTool.writeTempFile !== 'function') {
        throw new Error('当前客户端暂不支持添加评论图片。');
      }

      const screenshotFile = await miniTool.writeTempFile({ data: createLevelLayoutCommentImage() });
      if (!screenshotFile || !screenshotFile.filePath) {
        throw new Error('本关布局截图文件创建失败。');
      }

      const snapshotInfo = JSON.stringify({
        game: '弹弹星球',
        page: 'level-result',
        level: level,
        maxLevel: maxLevel,
        score: score,
        lives: lives
      });
      const result = await miniTool.interactionOpenApi({
        payload: {
          action: 'post_comment',
          content: createLevelComment(level),
          media_bean: [{
            media_type: 'image',
            cover_image_url: screenshotFile.filePath
          }],
          miniToolSnapshotInfo: snapshotInfo
        },
        saveToAlbum: false
      });
      if (!result || result.routed !== true) {
        throw new Error('评论区暂时无法打开，请从笔记评论区进入小工具后重试。');
      }
      commentShareStatus.textContent = '评论草稿已带入评论区，请检查后点发布。';
    } catch (error) {
      commentShareStatus.textContent = '没有打开评论区：' + (error && (error.message || error.errMsg) ? (error.message || error.errMsg) : '请稍后重试');
    } finally {
      sharing = false;
      commentShareButton.disabled = false;
      playButton.disabled = false;
      restartButton.disabled = false;
      posterShareButton.disabled = false;
    }
  }

  async function continueAfterClear() {
    if (sharing || levelAdvancePending) return;
    if (state === 'win') { openLevelSelect(); return; }
    if (state !== 'levelClear') return;
    levelAdvancePending = true;
    playButton.disabled = true;
    try {
      await progressSavePromise;
      startLevel(Math.min(level + 1, maxLevel), true);
    } finally {
      levelAdvancePending = false;
      playButton.disabled = false;
    }
  }

  function launchBall() {
    const ball = balls.find(item => !item.launched);
    if (!ball) return;
    ball.launched = true;
    const direction = (paddle.x / width - 0.5) * 0.22;
    const speed = 300 + level * 12;
    ball.vx = direction * speed;
    ball.vy = -Math.sqrt(speed * speed - ball.vx * ball.vx);
    playTone(560, 0.06, 'triangle');
  }

  function showOverlay(kind) {
    overlay.classList.remove('hidden');
    const isResult = kind === 'level' || kind === 'win';
    overlay.classList.toggle('result-overlay', isResult);
    levelSelectPanel.classList.add('hidden');
    welcomePanel.classList.toggle('hidden', isResult);
    resultPanel.classList.toggle('hidden', !isResult);
    levelSelectShortcut.classList.toggle('hidden', kind !== 'over');
    if (kind === 'win') {
      resultKicker.textContent = '四十关全通';
      playLabel.textContent = '再玩一局';
    } else if (kind === 'level') {
      resultKicker.textContent = '本关通关';
      playLabel.textContent = '下一关';
    } else if (kind === 'over') {
      overlayTitle.textContent = '本关未通关';
      overlayCopy.textContent = '第 ' + level + ' 关 · ' + formatScore(score) + ' 分';
      overlayCopy.classList.remove('hidden');
      startLabel.textContent = '重试本关';
    } else {
      overlayTitle.textContent = '弹弹星球';
      overlayCopy.classList.add('hidden');
      startLabel.textContent = '开始游戏';
    }
    if (isResult) {
      resultLevel.textContent = '第 ' + level + ' 关';
      resultScore.textContent = formatCount(score);
      summaryHits.textContent = formatCount(brickHits) + ' 次';
      summaryHitScore.textContent = formatCount(lastLevelBonus.hitScore);
      summaryLifeBonus.textContent = '+' + formatCount(lastLevelBonus.lifeBonus);
      summarySpeedBonus.textContent = '+' + formatCount(lastLevelBonus.speedBonus);
      commentShareStatus.textContent = '';
      commentShareButton.disabled = false;
      restartButton.disabled = false;
      playButton.disabled = false;
      shareButton.textContent = '发布本局视频';
      shareButton.disabled = true;
      refreshShareControls();
    } else {
      shareStatus.textContent = '';
      shareButton.disabled = true;
    }
    bestNode.textContent = formatCount(best);
  }

  function saveBest() {
    if (score <= best) return;
    best = score;
    bestNode.textContent = formatCount(best);
    persistBestScore(best);
  }

  function rankMiniTool() {
    const xhs = window.xhs;
    return xhs && xhs.miniTool;
  }

  function readRankBuildVersion(launchOptions) {
    const environment = launchOptions && launchOptions.miniToolEnv;
    return Math.floor((Number(environment && environment.buildVersion) || 0) / 1000);
  }

  function addLevelClearBonus() {
    const elapsedSeconds = Math.max(1, levelElapsedSeconds);
    const hitScore = Math.max(0, score - levelScoreAtStart);
    const lifeBonus = lives * 200;
    const speedBonus = Math.round(30000 / (elapsedSeconds + 30));
    lastLevelBonus = { hitScore: hitScore, lifeBonus: lifeBonus, speedBonus: speedBonus };
    score += lifeBonus + speedBonus;
    updateHud();
  }

  async function submitLeaderboardScore(scoreToSubmit) {
    scoreToSubmit = Number.isFinite(scoreToSubmit) ? scoreToSubmit : score;
    if (!Number.isFinite(scoreToSubmit) || scoreToSubmit <= 0 || scoreToSubmit > 1000000) return;
    if (!leaderboardAvailable) {
      pendingLeaderboardScore = Math.max(pendingLeaderboardScore || 0, scoreToSubmit);
      return;
    }
    const miniTool = rankMiniTool();
    try {
      await miniTool.submitScore({ board: leaderboardBoard, score: scoreToSubmit });
      rankInlineStatus.textContent = '';
      if (pendingLeaderboardScore !== null && pendingLeaderboardScore <= scoreToSubmit) pendingLeaderboardScore = null;
      Object.keys(rankCache).forEach(period => { rankCache[period] = null; });
      Object.keys(myRankCache).forEach(period => { myRankCache[period] = null; });
    } catch (error) {
      // A failed score submission must not hide the leaderboard itself. Rank
      // list access and score submission can have different platform states;
      // keep the result-page entry available and retry the best pending score
      // on a later clear.
      pendingLeaderboardScore = Math.max(pendingLeaderboardScore || 0, scoreToSubmit);
      rankInlineStatus.textContent = '本次表现分暂未提交，之后通关时会再更新。';
    }
  }

  async function initializeLeaderboard() {
    const xhs = window.xhs;
    const miniTool = rankMiniTool();
    if (!xhs || !miniTool || typeof miniTool.getRankList !== 'function' || typeof miniTool.submitScore !== 'function') return;
    let buildVersion = readRankBuildVersion(xhs.launchOptions);
    if (!buildVersion && typeof miniTool.getLaunchOptions === 'function') {
      try { buildVersion = readRankBuildVersion(await miniTool.getLaunchOptions()); } catch (_) { return; }
    }
    if (buildVersion < 9510) return;
    try {
      const result = await miniTool.getRankList({ board: leaderboardBoard, period: 'all' });
      if (!result || !Array.isArray(result.data)) throw new Error('排行榜响应格式无效');
      leaderboardAvailable = true;
      rankCache.all = { at: Date.now(), data: result.data };
      leaderboardButton.classList.remove('hidden');
      homeLeaderboardButton.classList.remove('hidden');
      if (pendingLeaderboardScore !== null) submitLeaderboardScore(pendingLeaderboardScore);
    } catch (error) {
      if (error && (error.errCode === 1005 || error.errCode === 1006)) return;
      leaderboardAvailable = true;
      leaderboardButton.classList.remove('hidden');
      homeLeaderboardButton.classList.remove('hidden');
      if (pendingLeaderboardScore !== null) submitLeaderboardScore(pendingLeaderboardScore);
    }
  }

  function hideLeaderboard() {
    leaderboardDialog.classList.add('hidden');
    leaderboardDialog.setAttribute('aria-hidden', 'true');
  }

  function disableLeaderboard() {
    leaderboardAvailable = false;
    leaderboardButton.classList.add('hidden');
    homeLeaderboardButton.classList.add('hidden');
    hideLeaderboard();
  }

  function openLeaderboard() {
    if (!leaderboardAvailable) return;
    leaderboardDialog.classList.remove('hidden');
    leaderboardDialog.setAttribute('aria-hidden', 'false');
    renderLeaderboard(leaderboardPeriod);
  }

  async function refreshLeaderboard() {
    if (!leaderboardAvailable || rankRefresh.disabled) return;
    rankRefresh.disabled = true;
    rankCache[leaderboardPeriod] = null;
    myRankCache[leaderboardPeriod] = null;
    try { await renderLeaderboard(leaderboardPeriod); }
    finally { window.setTimeout(function () { rankRefresh.disabled = false; }, 900); }
  }

  async function getRankData(period) {
    const cached = rankCache[period];
    if (cached && Date.now() - cached.at < 45000) return cached.data;
    if (rankRequests[period]) return rankRequests[period];
    const miniTool = rankMiniTool();
    const request = (async function () {
      const delays = [0, 500, 1000, 2000, 4000];
      let lastError = null;
      for (let i = 0; i < delays.length; i += 1) {
        if (delays[i]) await new Promise(function (resolve) { window.setTimeout(resolve, delays[i]); });
        try {
          const result = await miniTool.getRankList({ board: leaderboardBoard, period: period });
          if (!result || !Array.isArray(result.data)) throw new Error('排行榜响应格式无效');
          const data = result.data;
          rankCache[period] = { at: Date.now(), data: data };
          return data;
        } catch (error) {
          lastError = error;
          if (error && (error.errCode === 1005 || error.errCode === 1006)) { disableLeaderboard(); throw error; }
          if (!error || error.errCode !== 2002 || i === delays.length - 1) throw error;
        }
      }
      throw lastError || new Error('排行榜暂不可用');
    }());
    rankRequests[period] = request;
    try { return await request; } finally { delete rankRequests[period]; }
  }

  async function getMyRankData(period) {
    const cached = myRankCache[period];
    if (cached && Date.now() - cached.at < 45000) return cached.data;
    if (myRankRequests[period]) return myRankRequests[period];
    const miniTool = rankMiniTool();
    if (!miniTool || typeof miniTool.getMyRank !== 'function') return { status: 'UNSUPPORTED' };
    const request = (async function () {
      const result = await miniTool.getMyRank({ board: leaderboardBoard, period: period });
      if (!result || typeof result.status !== 'string') throw new Error('个人排名响应格式无效');
      const data = { status: result.status, rank: result.rank, score: result.score };
      myRankCache[period] = { at: Date.now(), data: data };
      return data;
    }());
    myRankRequests[period] = request;
    try { return await request; } finally { delete myRankRequests[period]; }
  }

  function renderMyRank(period) {
    const labels = { all: '总榜', week: '周榜', day: '日榜' };
    rankMePeriod.textContent = (labels[period] || '排行榜') + ' · 我的成绩';
    rankMePosition.textContent = '读取中…';
    rankMeScore.textContent = '';
    return getMyRankData(period).then(function (result) {
      if (leaderboardDialog.classList.contains('hidden') || leaderboardPeriod !== period) return;
      if (result.status === 'EXACT' && Number.isFinite(Number(result.rank))) {
        rankMePosition.textContent = '第 ' + formatCount(Number(result.rank)) + ' 名';
        rankMeScore.textContent = '本期最佳 ' + formatCount(Number(result.score) || 0) + ' 分';
      } else if (result.status === 'OVER_LIMIT') {
        rankMePosition.textContent = '500+';
        rankMeScore.textContent = '继续挑战，冲进前 500';
      } else if (result.status === 'NO_SCORE' || result.status === 'NOT_PARTICIPATING') {
        rankMePosition.textContent = '暂无排名';
        rankMeScore.textContent = '通关并提交成绩后，这里会显示你的名次';
      } else if (result.status === 'UNSUPPORTED') {
        rankMePosition.textContent = '暂无个人名次';
        rankMeScore.textContent = '当前客户端未提供个人排名查询';
      } else {
        rankMePosition.textContent = '暂不可用';
        rankMeScore.textContent = '稍后刷新再试';
      }
    }).catch(function (error) {
      if (error && (error.errCode === 1005 || error.errCode === 1006)) disableLeaderboard();
      if (leaderboardDialog.classList.contains('hidden') || leaderboardPeriod !== period) return;
      rankMePosition.textContent = '暂不可用';
      rankMeScore.textContent = '稍后刷新再试';
    });
  }

  async function renderLeaderboard(period) {
    leaderboardPeriod = period;
    rankCaption.textContent = '榜单按连续闯关表现分排序';
    rankTabs.forEach(function (tab) { tab.setAttribute('aria-selected', tab.getAttribute('data-period') === period ? 'true' : 'false'); });
    const myRankPromise = renderMyRank(period);
    rankList.textContent = '';
    const loading = document.createElement('li');
    loading.className = 'rank-empty';
    loading.textContent = '正在读取排行榜…';
    rankList.appendChild(loading);
    rankFootnote.textContent = '昵称由小红书平台提供；此游戏不会收集或保存个人资料。';
    try {
      const data = await getRankData(period);
      if (leaderboardDialog.classList.contains('hidden') || leaderboardPeriod !== period) return;
      rankList.textContent = '';
      if (!data.length) {
        const empty = document.createElement('li');
        empty.className = 'rank-empty';
        empty.textContent = '还没有成绩，来拿下第一名吧！';
        rankList.appendChild(empty);
        await myRankPromise;
        return;
      }
      data.slice(0, 20).forEach(function (entry, index) {
        const row = document.createElement('li');
        row.className = 'rank-row';
        const position = document.createElement('span');
        position.className = 'rank-number';
        const rank = Number(entry.rank) || index + 1;
        row.setAttribute('data-place', rank <= 3 ? String(rank) : 'other');
        position.textContent = String(rank);
        const nickname = document.createElement('span');
        nickname.className = 'rank-name';
        nickname.textContent = entry.nickname || '小红薯';
        const points = document.createElement('span');
        points.className = 'rank-score';
        points.textContent = formatCount(entry.score || 0) + ' 分';
        row.appendChild(position);
        row.appendChild(nickname);
        row.appendChild(points);
        rankList.appendChild(row);
      });
      await myRankPromise;
    } catch (error) {
      if (error && (error.errCode === 1005 || error.errCode === 1006)) return;
      if (!leaderboardAvailable) return;
      rankList.textContent = '';
      const unavailable = document.createElement('li');
      unavailable.className = 'rank-empty';
      unavailable.textContent = error && error.errCode === 2002 ? '榜单正在准备中，请稍后再试。' : '排行榜暂时无法读取，请稍后重试。';
      rankList.appendChild(unavailable);
      await myRankPromise;
    }
  }

  function playTone(frequency, duration, type) {
    if (!soundOn) return;
    if (replayTimeline && !replayTimeline.finished) replayTimeline.addTone(frequency, duration, type, performance.now());
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type || 'sine';
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      gain.gain.setValueAtTime(0.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      if (liveRecording && liveRecording.active) gain.connect(liveRecording.audio);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { /* sound is optional in restricted WebViews */ }
  }

  function burst(x, y, color, amount) {
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * TAU;
      const speed = 35 + Math.random() * 125;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.35 + Math.random() * 0.36, age: 0, r: 1.4 + Math.random() * 2.3, color });
    }
  }

  function circleHitsRect(ball, rect) {
    const x = clamp(ball.x, rect.x, rect.x + rect.w);
    const y = clamp(ball.y, rect.y, rect.y + rect.h);
    const dx = ball.x - x; const dy = ball.y - y;
    return dx * dx + dy * dy <= ball.r * ball.r;
  }

  function bounceFromRect(ball, rect, dt) {
    const oldX = ball.x - ball.vx * dt;
    const oldY = ball.y - ball.vy * dt;
    if (oldY + ball.r <= rect.y) {
      ball.y = rect.y - ball.r - 0.1; ball.vy = -Math.abs(ball.vy);
    } else if (oldY - ball.r >= rect.y + rect.h) {
      ball.y = rect.y + rect.h + ball.r + 0.1; ball.vy = Math.abs(ball.vy);
    } else if (oldX + ball.r <= rect.x) {
      ball.x = rect.x - ball.r - 0.1; ball.vx = -Math.abs(ball.vx);
    } else if (oldX - ball.r >= rect.x + rect.w) {
      ball.x = rect.x + rect.w + ball.r + 0.1; ball.vx = Math.abs(ball.vx);
    } else {
      const left = ball.x + ball.r - rect.x;
      const right = rect.x + rect.w - (ball.x - ball.r);
      const top = ball.y + ball.r - rect.y;
      const bottom = rect.y + rect.h - (ball.y - ball.r);
      const penetration = Math.min(left, right, top, bottom);
      if (penetration === left) { ball.x = rect.x - ball.r - 0.1; ball.vx = -Math.abs(ball.vx); }
      else if (penetration === right) { ball.x = rect.x + rect.w + ball.r + 0.1; ball.vx = Math.abs(ball.vx); }
      else if (penetration === top) { ball.y = rect.y - ball.r - 0.1; ball.vy = -Math.abs(ball.vy); }
      else { ball.y = rect.y + rect.h + ball.r + 0.1; ball.vy = Math.abs(ball.vy); }
    }
  }

  function hitBrick(ball, brick, dt) {
    bounceFromRect(ball, brick, dt);
    brick.hp -= 1;
    brickHits += 1;
    combo += 1;
    score += 10 + Math.min(combo, 10) * 2;
    burst(clamp(ball.x, brick.x, brick.x + brick.w), clamp(ball.y, brick.y, brick.y + brick.h), brick.color, brick.hp <= 0 ? 11 : 5);
    if (level === 1) {
      const note = jingleBellsNotes[(brickHits - 1) % jingleBellsNotes.length];
      playTone(noteFrequencies[note], 0.16, 'triangle');
    } else {
      playTone(brick.hp <= 0 ? 760 + Math.min(combo, 8) * 25 : 430, 0.045, 'sine');
    }
    if (brick.hp <= 0) {
      const index = bricks.indexOf(brick);
      if (index >= 0) { bricks.splice(index, 1); bricksBroken += 1; }
      if (brick.bonus) drops.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, vy: 95, kind: brick.bonus, age: 0 });
    }
  }

  function splitBalls(multiplier) {
    // 每个已发射的球按道具标记变成 2 个或 3 个，总球数封顶 maxBalls。
    // 剩余空位在所有球之间均匀分配：优先保证每个球都能 +1，再给还有余量的球 +2，
    // 这样球多时也不会出现「前面的球分完、后面的球一个都分不到」的情况。
    const originals = balls.filter(ball => ball.launched);
    if (!originals.length) return 0;
    const slots = maxBalls - balls.length;
    if (slots <= 0) return 0;

    // ×2 每个球分出 1 个，×3 则分出 2 个。
    const roundOffsets = multiplier === 2 ? [-0.28] : [-0.28, 0.28];
    const additions = [];
    let remaining = slots;
    for (let round = 0; round < roundOffsets.length && remaining > 0; round++) {
      for (const source of originals) {
        if (remaining <= 0) break;
        const offset = roundOffsets[round];
        const speed = Math.hypot(source.vx, source.vy);
        const angle = Math.atan2(source.vy, source.vx);
        additions.push({
          x: source.x, y: source.y,
          vx: Math.cos(angle + offset) * speed,
          vy: Math.sin(angle + offset) * speed,
          r: source.r, launched: true, trail: []
        });
        remaining -= 1;
      }
    }
    balls.push.apply(balls, additions);
    return additions.length;
  }

  function triggerPaddleHitFeedback(now, hitOffset) {
    impactShake = { at: now, strength: 3.4, duration: 170, bias: hitOffset };
    vibrateOnImpact('medium');
  }

  function getImpactShakeOffset(now, shake) {
    if (!shake || shake.at < 0 || !shake.strength) return null;
    const t = (now - shake.at) / shake.duration;
    if (t < 0 || t >= 1) return null;
    const decay = (1 - t) * (1 - t);
    const phase = t * Math.PI * 5;
    return {
      x: Math.sin(phase * 1.3) * shake.strength * (0.22 + Math.abs(shake.bias || 0) * 0.14) * decay,
      y: Math.sin(phase) * shake.strength * decay
    };
  }

  function update(dt, now) {
    if (state !== 'playing') return;
    levelElapsedSeconds += dt;
    const previousPaddleX = paddle.x;
    paddle.x += (paddle.targetX - paddle.x) * Math.min(1, dt * 17);
    paddle.x = clamp(paddle.x, paddle.w / 2 + 8, width - paddle.w / 2 - 8);
    paddle.vx = clamp((paddle.x - previousPaddleX) / Math.max(dt, 0.001), -900, 900);
    const basePaddleWidth = level >= 8 ? 78 : (level >= 5 ? 83 : 88);
    if (now > paddle.wideUntil && paddle.w > basePaddleWidth) paddle.w += (basePaddleWidth - paddle.w) * Math.min(1, dt * 3);

    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      if (!ball.launched) { ball.x = paddle.x; ball.y = paddle.y - 15; continue; }
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 6) ball.trail.shift();
      let hit = false;
      let lost = false;
      const speed = Math.hypot(ball.vx, ball.vy);
      const stepCount = Math.max(1, Math.ceil(speed * dt / Math.max(2, ball.r * 0.45)));
      const stepDt = dt / stepCount;
      for (let step = 0; step < stepCount; step += 1) {
        const previousY = ball.y;
        ball.x += ball.vx * stepDt;
        ball.y += ball.vy * stepDt;

        if (ball.x - ball.r < 7) { ball.x = ball.r + 7; ball.vx = Math.abs(ball.vx); }
        if (ball.x + ball.r > width - 7) { ball.x = width - ball.r - 7; ball.vx = -Math.abs(ball.vx); }
        if (ball.y - ball.r < 8) { ball.y = ball.r + 8; ball.vy = Math.abs(ball.vy); }

        if (ball.vy > 0 && previousY + ball.r <= paddle.y && ball.y + ball.r >= paddle.y &&
          ball.x + ball.r >= paddle.x - paddle.w / 2 && ball.x - ball.r <= paddle.x + paddle.w / 2) {
          ball.y = paddle.y - ball.r - 0.1;
          const hitOffset = clamp((ball.x - paddle.x) / (paddle.w / 2), -0.9, 0.9);
          const outSpeed = clamp(Math.hypot(ball.vx, ball.vy) + 4, 320, 440);
          const angle = hitOffset * 1.05;
          const spin = clamp(paddle.vx * 0.2, -90, 90);
          const maxVx = outSpeed * 0.87;
          ball.vx = clamp(Math.sin(angle) * outSpeed + spin, -maxVx, maxVx);
          ball.vy = -Math.sqrt(Math.max(outSpeed * outSpeed - ball.vx * ball.vx, 1));
          combo = 0; playTone(330, 0.055, 'triangle'); triggerPaddleHitFeedback(now, hitOffset);
        }

        let collision = false;
        for (const wall of walls) {
          if (circleHitsRect(ball, wall)) {
            bounceFromRect(ball, wall, stepDt);
            vibrateOnImpact('light');
            playTone(300, 0.035, 'sine');
            collision = true; hit = true; break;
          }
        }
        if (!collision) for (const brick of bricks) {
          if (circleHitsRect(ball, brick)) {
            hitBrick(ball, brick, stepDt);
            vibrateOnImpact('light');
            collision = true; hit = true; break;
          }
        }
        if (ball.y - ball.r > height) { lost = true; break; }
      }
      if (lost) { balls.splice(i, 1); continue; }
      if (hit) updateHud();
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i]; drop.y += drop.vy * dt; drop.age += dt;
      if (drop.y > paddle.y - 5 && drop.y < paddle.y + 15 && Math.abs(drop.x - paddle.x) < paddle.w / 2 + 9) {
        if (drop.kind === 'wide') { paddle.w = 125; paddle.wideUntil = now + 8500; message = '挡板加宽！'; }
        else if (drop.kind === 'heart') { lives = Math.min(3, lives + 1); message = '多一颗心！'; updateHud(); }
        else {
          const multiplier = drop.kind === 'multi2' ? 2 : 3;
          const added = splitBalls(multiplier);
          message = added ? '每个球 ×' + multiplier + '！' : (balls.length >= maxBalls ? '球数已达上限' : '先发球再吃道具哦');
        }
        messageUntil = now + 1100; playTone(880, 0.12, 'sine'); drops.splice(i, 1);
      } else if (drop.y > height + 20) drops.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy = p.vy * 0.985 + 16 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }

    if (!balls.length) {
      lives -= 1; updateHud(); combo = 0;
      if (lives <= 0) { state = 'over'; saveBest(); showOverlay('over'); playTone(160, 0.24, 'sawtooth'); }
      else { balls = [{ x: paddle.x, y: paddle.y - 15, vx: 0, vy: 0, r: 6.5, launched: false, trail: [] }]; message = '接住了！点一下继续'; messageUntil = now + 1500; playTone(240, 0.12, 'sine'); }
    }

    if (!bricks.length) {
      addLevelClearBonus();
      markCurrentLevelCompleted();
      saveBest();
      submitLeaderboardScore();
      if (level >= maxLevel) { state = 'win'; playTone(960, 0.22, 'triangle'); finishRecording(); showOverlay('win'); }
      else { state = 'levelClear'; playTone(690, 0.12, 'triangle'); finishRecording(); showOverlay('level'); }
    }
    if (score > best) bestNode.textContent = formatCount(score);
  }

  function drawBackground(now, context, sceneWidth, sceneHeight) {
    context = context || ctx;
    sceneWidth = sceneWidth || width; sceneHeight = sceneHeight || height;
    if (context === ctx) context.clearRect(0, 0, sceneWidth, sceneHeight);
    else { context.fillStyle = '#0b1228'; context.fillRect(0, 0, sceneWidth, sceneHeight); }
    for (const star of stars) {
      const alpha = 0.22 + (Math.sin(now / 750 + star.phase) + 1) * 0.18;
      context.globalAlpha = alpha;
      context.fillStyle = '#e4eaff';
      context.beginPath(); context.arc(star.x * sceneWidth, star.y * sceneHeight, star.r, 0, TAU); context.fill();
    }
    context.globalAlpha = 1;
    const glow = context.createRadialGradient(sceneWidth * 0.5, sceneHeight * 0.76, 1, sceneWidth * 0.5, sceneHeight * 0.76, sceneWidth * 0.48);
    glow.addColorStop(0, 'rgba(126,117,255,.04)'); glow.addColorStop(1, 'rgba(126,117,255,0)');
    context.fillStyle = glow; context.fillRect(0, 0, sceneWidth, sceneHeight);
  }

  function drawBrick(brick, context) {
    context = context || ctx;
    const radius = Math.min(3, brick.w * 0.2);
    context.save();
    roundedRect(context, brick.x, brick.y + 1, brick.w, brick.h, radius); context.fillStyle = '#060b1d70'; context.fill();
    const bonusStyle = brick.bonus ? {
      heart: { fill: '#71334d', mark: '#ff8fb5', icon: '♥' },
      wide: { fill: '#164b4a', mark: '#65ead0', icon: '↔' },
      multi2: { fill: '#45376d', mark: '#c3adff', icon: '×2' },
      multi3: { fill: '#45376d', mark: '#c3adff', icon: '×3' }
    }[brick.bonus] : null;
    const gradient = context.createLinearGradient(brick.x, brick.y, brick.x + brick.w, brick.y + brick.h);
    gradient.addColorStop(0, bonusStyle ? bonusStyle.fill : brick.color); gradient.addColorStop(1, bonusStyle ? bonusStyle.fill : brick.color);
    roundedRect(context, brick.x, brick.y, brick.w, brick.h, radius); context.fillStyle = gradient; context.fill();
    context.globalAlpha = 0.34; roundedRect(context, brick.x + 1, brick.y + 1, brick.w - 2, Math.max(2, brick.h * 0.18), Math.max(1, radius - 1)); context.fillStyle = '#fff'; context.fill();
    if (bonusStyle) {
      const size = Math.min(brick.w, brick.h);
      context.globalAlpha = 1;
      roundedRect(context, brick.x + 0.6, brick.y + 0.6, brick.w - 1.2, brick.h - 1.2, radius);
      context.lineWidth = Math.max(1, size * 0.08); context.strokeStyle = bonusStyle.mark; context.stroke();
      context.fillStyle = bonusStyle.mark;
      context.font = '700 ' + Math.max(7, size * (brick.bonus.indexOf('multi') === 0 ? 0.54 : 0.76)) + 'px system-ui, sans-serif';
      context.textAlign = 'center'; context.textBaseline = 'middle';
      context.shadowColor = bonusStyle.mark; context.shadowBlur = 4;
      context.fillText(bonusStyle.icon, brick.x + brick.w / 2, brick.y + brick.h / 2 + 0.4);
      context.shadowBlur = 0;
      if (brick.maxHp > 1) {
        const badgeRadius = Math.max(2.3, size * 0.18);
        context.beginPath(); context.arc(brick.x + brick.w - badgeRadius, brick.y + badgeRadius, badgeRadius, 0, TAU);
        context.fillStyle = '#17152b'; context.fill();
        context.fillStyle = '#fff'; context.font = '700 ' + Math.max(4, size * 0.34) + 'px system-ui, sans-serif';
        context.fillText(String(brick.hp), brick.x + brick.w - badgeRadius, brick.y + badgeRadius + 0.2);
      }
    } else if (brick.maxHp > 1) {
      context.globalAlpha = 0.95; context.fillStyle = '#2b244b'; context.font = '700 ' + Math.max(7, brick.w * 0.55) + 'px system-ui'; context.textAlign = 'center'; context.textBaseline = 'middle';
      context.fillText(String(brick.hp), brick.x + brick.w / 2, brick.y + brick.h / 2 + 1);
    }
    context.restore();
  }

  function drawWall(wall, context) {
    context = context || ctx;
    const radius = Math.min(3, wall.w * 0.2);
    context.save();
    roundedRect(context, wall.x, wall.y + 1, wall.w, wall.h, radius); context.fillStyle = '#10172d'; context.fill();
    roundedRect(context, wall.x, wall.y, wall.w, wall.h - 1, radius); context.fillStyle = '#53658a'; context.fill();
    context.globalAlpha = 0.72; roundedRect(context, wall.x + 1, wall.y + 1, wall.w - 2, Math.max(2, wall.h * 0.16), 1); context.fillStyle = '#b7c8ed'; context.fill();
    context.restore();
  }

  function drawPaddle(now, context, paddleState) {
    context = context || ctx;
    paddleState = paddleState || paddle;
    const active = now < paddleState.wideUntil;
    context.save(); context.shadowColor = active ? '#65ead0' : '#aaa0ff'; context.shadowBlur = 17;
    const gradient = context.createLinearGradient(paddleState.x - paddleState.w / 2, paddleState.y, paddleState.x + paddleState.w / 2, paddleState.y + paddleState.h);
    gradient.addColorStop(0, active ? '#a7fff0' : '#d3ceff'); gradient.addColorStop(0.48, active ? '#60e9cf' : '#9e8cff'); gradient.addColorStop(1, active ? '#36bda9' : '#7261e6');
    roundedRect(context, paddleState.x - paddleState.w / 2, paddleState.y, paddleState.w, paddleState.h, 7); context.fillStyle = gradient; context.fill();
    context.shadowBlur = 0; roundedRect(context, paddleState.x - paddleState.w * 0.19, paddleState.y + 3, paddleState.w * 0.38, 2.4, 2); context.fillStyle = '#fff9'; context.fill(); context.restore();
  }

  function drawBall(ball, context) {
    context = context || ctx;
    for (let i = 0; i < ball.trail.length; i++) {
      const point = ball.trail[i]; context.globalAlpha = (i / ball.trail.length) * 0.22;
      context.fillStyle = '#a7a0ff'; context.beginPath(); context.arc(point.x, point.y, ball.r * (i / ball.trail.length), 0, TAU); context.fill();
    }
    context.globalAlpha = 1; context.save(); context.shadowColor = '#d4ecff'; context.shadowBlur = 18;
    const gradient = context.createRadialGradient(ball.x - 2, ball.y - 2, 1, ball.x, ball.y, ball.r * 1.5);
    gradient.addColorStop(0, '#fff'); gradient.addColorStop(0.46, '#e3f6ff'); gradient.addColorStop(1, '#98aeff');
    context.fillStyle = gradient; context.beginPath(); context.arc(ball.x, ball.y, ball.r, 0, TAU); context.fill(); context.restore();
  }

  function renderScene(context, scene, now) {
    const ctx = context;
    const width = scene.width; const height = scene.height;
    const walls = scene.walls; const bricks = scene.bricks;
    const drops = scene.drops; const particles = scene.particles; const balls = scene.balls;
    const message = scene.message; const messageUntil = scene.messageUntil;
    if (!width || !height) return;
    drawBackground(now, context, width, height);
    const shake = getImpactShakeOffset(now, scene.shake);
    if (shake) { ctx.save(); ctx.translate(shake.x, shake.y); }
    for (const wall of walls) drawWall(wall, context);
    for (const brick of bricks) drawBrick(brick, context);
    for (const drop of drops) {
      const dropColor = drop.kind === 'wide' ? '#65ead0' : (drop.kind === 'heart' ? '#ff8fb5' : '#b39aff');
      const dropLabel = drop.kind === 'wide' ? '↔' : (drop.kind === 'heart' ? '♥' : (drop.kind === 'multi2' ? '×2' : '×3'));
      ctx.save(); ctx.shadowColor = dropColor; ctx.shadowBlur = 12;
      ctx.fillStyle = dropColor; ctx.beginPath(); ctx.arc(drop.x, drop.y, 10, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#192344'; ctx.font = '700 ' + (drop.kind.indexOf('multi') === 0 ? '9' : '11') + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(dropLabel, drop.x, drop.y + 0.5); ctx.restore();
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawPaddle(now, context, scene.paddle);
    for (const ball of balls) drawBall(ball, context);
    if (message && now < messageUntil) {
      ctx.save(); ctx.globalAlpha = Math.min(1, (messageUntil - now) / 200); ctx.textAlign = 'center'; ctx.font = '700 13px system-ui'; ctx.fillStyle = '#e3f5ff'; ctx.shadowColor = '#8680ff'; ctx.shadowBlur = 12; ctx.fillText(message, width / 2, Math.max(31, height * 0.61)); ctx.restore();
    }
    if (shake) ctx.restore();
  }

  function render(now) {
    renderScene(ctx, {
      width: width, height: height, walls: walls, bricks: bricks, drops: drops,
      particles: particles, balls: balls, paddle: paddle,
      shake: impactShake,
      message: state === 'playing' ? message : '', messageUntil: messageUntil
    }, now);
  }

  function frame(time) {
    frameRequest = 0;
    if (document.hidden) return;
    const dt = Math.min(0.032, Math.max(0, (time - lastTime) / 1000 || 0));
    lastTime = time;
    update(dt, time);
    render(time);
    frameRequest = requestAnimationFrame(frame);
  }

  function resumeFrames() {
    if (!document.hidden && !frameRequest) frameRequest = requestAnimationFrame(frame);
  }

  function initButtonFeedback() {
    let active = null;
    function pressOn(element, x, y) {
      if (!element || element.disabled) return;
      const rect = element.getBoundingClientRect();
      const scale = clamp(1 - 8 / Math.max(1, rect.width + rect.height), 0.9, 0.985);
      element.style.setProperty('--press-scale', scale.toFixed(4));
      if (x !== null && y !== null) {
        element.style.setProperty('--press-x', ((x - rect.left) / Math.max(1, rect.width) * 100).toFixed(1) + '%');
        element.style.setProperty('--press-y', ((y - rect.top) / Math.max(1, rect.height) * 100).toFixed(1) + '%');
      } else {
        element.style.setProperty('--press-x', '50%'); element.style.setProperty('--press-y', '50%');
      }
      element._pressAt = performance.now();
      window.clearTimeout(element._pressTimer);
      element.removeAttribute('data-release');
      element.setAttribute('data-pressed', '');
      active = element;
    }
    function pressOff(element) {
      if (!element || !element.hasAttribute('data-pressed')) return;
      const elapsed = performance.now() - (element._pressAt || 0);
      const delay = Math.max(0, 90 - elapsed);
      window.clearTimeout(element._pressTimer);
      element._pressTimer = window.setTimeout(() => {
        element.removeAttribute('data-pressed');
        element.setAttribute('data-release', '');
        window.setTimeout(() => element.removeAttribute('data-release'), 450);
      }, delay);
    }
    document.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const element = event.target.closest && event.target.closest('.ui-pressable');
      if (element) pressOn(element, event.clientX, event.clientY);
    }, { passive: true });
    window.addEventListener('pointerup', () => { pressOff(active); active = null; }, { passive: true });
    window.addEventListener('pointercancel', () => { pressOff(active); active = null; }, { passive: true });
    document.addEventListener('keydown', event => {
      if (event.repeat || (event.key !== ' ' && event.key !== 'Enter')) return;
      const element = event.target.closest && event.target.closest('.ui-pressable');
      if (element) pressOn(element, null, null);
    });
    document.addEventListener('keyup', event => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      const element = event.target.closest && event.target.closest('.ui-pressable');
      if (element) pressOff(element);
    });
    document.addEventListener('focusout', event => {
      const element = event.target.closest && event.target.closest('.ui-pressable');
      if (element) pressOff(element);
    });
  }

  function setPaddle(clientX) {
    const rect = canvas.getBoundingClientRect();
    paddle.targetX = clamp(clientX - rect.left, paddle.w / 2 + 8, width - paddle.w / 2 - 8);
  }

  canvas.addEventListener('pointerdown', event => {
    event.preventDefault(); pointerDown = true;
    try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* capture is optional */ }
    setPaddle(event.clientX);
    if (state === 'playing' && balls.some(ball => !ball.launched)) launchBall();
  });
  canvas.addEventListener('pointermove', event => { if (pointerDown || event.pointerType === 'mouse') setPaddle(event.clientX); });
  canvas.addEventListener('pointerup', () => { pointerDown = false; });
  canvas.addEventListener('pointercancel', () => { pointerDown = false; });
  startButton.addEventListener('click', () => {
    if (state === 'over') startLevel(level);
    else openLevelSelect();
  });
  levelSelectShortcut.addEventListener('click', openLevelSelect);
  backHomeButton.addEventListener('click', showWelcomeHome);
  levelProgressRetry.addEventListener('click', retryLevelProgress);
  playButton.addEventListener('click', continueAfterClear);
  shareButton.addEventListener('click', saveAndPublishRecording);
  posterShareButton.addEventListener('click', publishAchievementPoster);
  commentShareButton.addEventListener('click', publishLevelComment);
  restartButton.addEventListener('click', () => startLevel(level));
  leaderboardButton.addEventListener('click', openLeaderboard);
  homeLeaderboardButton.addEventListener('click', openLeaderboard);
  rankClose.addEventListener('click', hideLeaderboard);
  rankRefresh.addEventListener('click', refreshLeaderboard);
  rankTabs.forEach(function (tab) {
    tab.addEventListener('click', function () { renderLeaderboard(tab.getAttribute('data-period')); });
  });
  leaderboardDialog.addEventListener('click', function (event) {
    if (event.target === leaderboardDialog) hideLeaderboard();
  });
  window.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !leaderboardDialog.classList.contains('hidden')) hideLeaderboard();
  });
  overlay.addEventListener('click', event => {
    if (event.target !== overlay) return;
    if (state === 'levelClear') continueAfterClear();
  });
  soundButton.addEventListener('click', () => { soundOn = !soundOn; soundButton.setAttribute('aria-label', soundOn ? '关闭音效' : '打开音效'); soundButton.setAttribute('aria-pressed', String(soundOn)); soundButton.dataset.sound = soundOn ? 'on' : 'off'; if (soundOn) playTone(520, 0.06, 'sine'); });
  window.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); paddle.targetX = clamp(paddle.targetX + (event.key === 'ArrowLeft' ? -34 : 34), paddle.w / 2 + 8, width - paddle.w / 2 - 8);
    } else if ((event.key === ' ' || event.key === 'Enter') && state === 'playing') { launchBall(); }
  }, { passive: false });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && replayTimeline && !replayTimeline.finished) {
      if (!replayTimeline.captureLocked) {
        recordingFailure = '游戏切到后台，本关录屏已中断。';
        if (liveRecording) liveRecording.stop(new Error(recordingFailure));
        window.clearTimeout(recordingEndTimer); recordingEndTimer = 0;
      }
      window.clearInterval(recorderTimer); recorderTimer = 0;
    }
    if (document.hidden && frameRequest) { cancelAnimationFrame(frameRequest); frameRequest = 0; }
    else { lastTime = 0; resumeFrames(); }
  });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  resize(); updateHud(); ensureBestScoreLoaded(); resumeFrames(); initializeLeaderboard(); initializeHaptics();
  initButtonFeedback();
})();

