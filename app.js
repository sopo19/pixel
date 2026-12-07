(function () {
  'use strict';

  /* =========================================================
   * Shared Helpers: Sound Toggle, Toast, Progress Dots
   * ========================================================= */
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const soundLabel = document.getElementById('soundLabel');

  function syncSoundButton() {
    const on = window.PixelAudio.isEnabled();
    soundToggle.setAttribute('aria-pressed', String(on));
    soundIcon.textContent = on ? '🔊' : '🔇';
    soundLabel.textContent = on ? 'ხმა ჩართულია' : 'ხმა გამორთულია';
  }

  soundToggle.addEventListener('click', () => {
    window.PixelAudio.setEnabled(!window.PixelAudio.isEnabled());
    syncSoundButton();
  });
  syncSoundButton();

  // Toast notification helper
  let toastEl = null;
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  // 4-Level Tour State & Navigation
  let currentLevel = 1;
  let unlockedLevel = 1;
  const completedLevels = new Set();
  const LEVEL_EMOJIS = { 1: '🔍', 2: '🎨', 3: '🖌️', 4: '🏆' };

  const navPills = Array.from(document.querySelectorAll('.nav-pill[data-level]'));
  const levelNodes = Array.from(document.querySelectorAll('.level-node[data-level]'));
  const levelStages = Array.from(document.querySelectorAll('.level-stage[data-level-section]'));
  const startAdventureBtn = document.getElementById('startAdventureBtn');
  const toLevel2Btn = document.getElementById('toLevel2Btn');
  const toLevel3Btn = document.getElementById('toLevel3Btn');
  const toLevel4Btn = document.getElementById('toLevel4Btn');
  const level1MissionPill = document.getElementById('level1MissionPill');
  const level2MissionPill = document.getElementById('level2MissionPill');
  const level3MissionPill = document.getElementById('level3MissionPill');
  const levelMapEl = document.getElementById('levelMap');

  function syncLevelUI() {
    levelStages.forEach((sec) => {
      const lvl = Number(sec.dataset.levelSection);
      const active = lvl === currentLevel;
      sec.hidden = !active;
      sec.classList.toggle('active-level', active);
    });

    navPills.forEach((pill) => {
      const lvl = Number(pill.dataset.level);
      const isUnlocked = lvl <= unlockedLevel;
      const isDone = completedLevels.has(lvl);
      pill.classList.toggle('active', lvl === currentLevel);
      pill.classList.toggle('completed', isDone);
      pill.classList.toggle('locked', !isUnlocked);
      pill.setAttribute('aria-disabled', String(!isUnlocked));
      const badge = document.getElementById(`navBadge${lvl}`);
      if (badge) {
        badge.textContent = !isUnlocked ? '🔒' : isDone ? '✓' : String(lvl);
      }
    });

    levelNodes.forEach((node) => {
      const lvl = Number(node.dataset.level);
      const isUnlocked = lvl <= unlockedLevel;
      const isDone = completedLevels.has(lvl);
      node.classList.toggle('active', lvl === currentLevel);
      node.classList.toggle('completed', isDone);
      node.classList.toggle('locked', !isUnlocked);
      node.setAttribute('aria-disabled', String(!isUnlocked));
      const icon = document.getElementById(`mapIcon${lvl}`);
      if (icon) {
        icon.textContent = !isUnlocked ? '🔒' : isDone ? '✅' : LEVEL_EMOJIS[lvl];
      }
    });

    for (let i = 1; i <= 3; i++) {
      const conn = document.getElementById(`conn${i}`);
      if (conn) conn.classList.toggle('unlocked', unlockedLevel >= i + 1);
    }

    document.querySelectorAll('#heroProgressDots .dot').forEach((dot) => {
      const step = Number(dot.dataset.step);
      dot.classList.toggle('done', completedLevels.has(step));
      dot.classList.toggle('current', step === currentLevel && !completedLevels.has(step));
    });

    if (startAdventureBtn) {
      startAdventureBtn.textContent =
        currentLevel === 1 && unlockedLevel === 1
          ? '🚀 დავიწყოთ ტური 1'
          : `🚀 გააგრძელე ტური ${currentLevel}`;
    }
  }

  function goToLevel(lvl, scroll = true) {
    if (lvl > unlockedLevel) {
      window.PixelAudio.hint();
      showToast(`🔒 ჯერ დაასრულე ტური ${unlockedLevel}!`);
      return;
    }
    currentLevel = lvl;
    syncLevelUI();
    if (scroll) {
      const targetEl = document.getElementById(`part-${lvl}`) || levelMapEl;
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function markStepDone(stepNumber) {
    const firstTime = !completedLevels.has(stepNumber);
    completedLevels.add(stepNumber);
    if (stepNumber < 4 && unlockedLevel < stepNumber + 1) {
      unlockedLevel = stepNumber + 1;
    }

    if (stepNumber === 1) {
      toLevel2Btn.disabled = false;
      level1MissionPill.classList.add('done');
      level1MissionPill.textContent = '🎉 ტური 1 დასრულდა! მე-2 ტური გახსნილია!';
    } else if (stepNumber === 2) {
      toLevel3Btn.disabled = false;
      level2MissionPill.classList.add('done');
      level2MissionPill.textContent = '🎉 ტური 2 დასრულდა! მე-3 ტური გახსნილია!';
    } else if (stepNumber === 3) {
      toLevel4Btn.disabled = false;
      level3MissionPill.classList.add('done');
      level3MissionPill.textContent = '🎉 ტური 3 დასრულდა! ფინალური ტური გახსნილია!';
    }

    syncLevelUI();

    if (firstTime && stepNumber < 4) {
      window.PixelAudio.success();
      showToast(`🔓 ყოჩაღ! გაიხსნა ტური ${stepNumber + 1}!`);
    }
  }

  [...navPills, ...levelNodes].forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = Number(btn.dataset.level);
      if (lvl <= unlockedLevel) {
        window.PixelAudio.click();
      }
      goToLevel(lvl, true);
    });
  });

  if (startAdventureBtn) {
    startAdventureBtn.addEventListener('click', () => {
      window.PixelAudio.click();
      goToLevel(currentLevel, true);
    });
  }

  toLevel2Btn.addEventListener('click', () => {
    window.PixelAudio.click();
    goToLevel(2, true);
  });
  toLevel3Btn.addEventListener('click', () => {
    window.PixelAudio.click();
    goToLevel(3, true);
  });
  toLevel4Btn.addEventListener('click', () => {
    window.PixelAudio.click();
    goToLevel(4, true);
  });

  document.querySelectorAll('.prev-level-btn[data-goto-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.PixelAudio.click();
      goToLevel(Number(btn.dataset.gotoLevel), true);
    });
  });

  syncLevelUI();

  // Hero decorative 8x8 pixel mosaic
  (function initHeroMosaic() {
    const mosaic = document.getElementById('heroMosaic');
    if (!mosaic) return;
    const palette = [
      '#3b82f6', '#60a5fa', '#8b5cf6', '#ec4899',
      '#f59e0b', '#10b981', '#ef4444', '#22d3ee',
    ];
    // Cute smiley pattern on 8x8
    const pattern = [
      0,0,4,4,4,4,0,0,
      0,4,4,4,4,4,4,0,
      4,4,1,4,4,1,4,4,
      4,4,4,4,4,4,4,4,
      4,3,4,4,4,4,3,4,
      4,4,3,3,3,3,4,4,
      0,4,4,4,4,4,4,0,
      0,0,4,4,4,4,0,0,
    ];
    pattern.forEach((val, idx) => {
      const cell = document.createElement('div');
      cell.className = 'hero-mosaic-cell';
      if (val === 4) cell.style.background = '#facc15';
      else if (val === 1) cell.style.background = '#1e293b';
      else if (val === 3) cell.style.background = '#ef4444';
      else cell.style.background = palette[(idx + 2) % 3 === 0 ? 0 : 2] + '33';
      mosaic.appendChild(cell);
    });
  })();

  /* =========================================================
   * PART 1: What is a Pixel? (Interactive Zoom Explorer)
   * ========================================================= */
  const ART_PALETTES = {
    robot: {
      '.': [224, 242, 254], // sky background
      'B': [59, 130, 246],  // blue body
      'D': [30, 64, 175],   // dark blue outline/accent
      'S': [148, 163, 184], // silver antenna/ears
      'Y': [250, 204, 21],  // yellow eyes & antenna light
      'W': [255, 255, 255], // white shine
      'R': [239, 68, 68],   // red heart button
      'G': [16, 185, 129],  // green chest bar
    },
    rocket: {
      '.': [15, 23, 42],    // deep space
      'T': [253, 224, 71],  // star yellow
      'W': [248, 250, 252], // rocket white body
      'R': [239, 68, 68],   // red nose & fins
      'C': [56, 189, 248],  // window cyan
      'D': [30, 58, 138],   // window rim
      'O': [249, 115, 22],  // flame orange
      'Y': [250, 204, 21],  // flame yellow
    },
    heart: {
      '.': [253, 244, 255], // soft lavender sky
      'R': [239, 68, 68],   // red
      'O': [249, 115, 22],  // orange
      'Y': [250, 204, 21],  // yellow
      'G': [34, 197, 94],   // green
      'B': [59, 130, 246],  // blue
      'P': [168, 85, 247],  // purple
      'W': [255, 255, 255], // highlight
    },
  };

  // 16x16 pixel art grids
  const ART_MAPS = {
    robot: [
      '.......YY.......',
      '.......SS.......',
      '....DDDDDDDD....',
      '...DBBBBBBBBD...',
      '..SDBWYYYYWBD...',
      '..SDBYYYYYYBD...',
      '...DBBBBBBBBD...',
      '...DBDDDDDDBD...',
      '....DDDDDDDD....',
      '..DDBBBBBBBBDD..',
      '.DBBBRRBBGGBBBD.',
      '.DBBBRRBBGGBBBD.',
      '.D..BBBBBBBB..D.',
      '....DBB..BBD....',
      '....DBB..BBD....',
      '...DDDD..DDDD...',
    ],
    rocket: [
      '.T............T.',
      '.......RR.......',
      '......RRRR......',
      '.....RRRRRR.....',
      '..T..WWWWWW.....',
      '.....WWDDWW...T.',
      '....WWDDDDWW....',
      '....WWDCCWWW....',
      '....WWDDDDWW....',
      '...RWWWWWWWWR...',
      '..RRWWWWWWWWRR..',
      '.RRRWWWWWWWWRRR.',
      '.R..RRRRRRRR..R.',
      '.....OOYYOO.....',
      '..T..OYYYYO.....',
      '......OYYO....T.',
    ],
    heart: [
      '................',
      '..RRRR....RRRR..',
      '.RRRRRR..RRRRRR.',
      '.RRWWRRRRRRRRRR.',
      '.ROOOOOOOOOOOOO.',
      '.ROOOOOOOOOOOOO.',
      '..YYYYYYYYYYYY..',
      '..YYYYYYYYYYYY..',
      '...GGGGGGGGGG...',
      '...GGGGGGGGGG...',
      '....BBBBBBBB....',
      '.....BBBBBB.....',
      '......PPPP......',
      '.......PP.......',
      '................',
      '................',
    ],
  };

  const ZOOM_LEVELS = [1, 2, 4, 8, 16];
  const GRID_DIM = 16;

  const zoomCanvas = document.getElementById('zoomCanvas');
  const zoomCtx = zoomCanvas.getContext('2d');
  const zoomViewport = document.getElementById('zoomViewport');
  const zoomLevelText = document.getElementById('zoomLevelText');
  const zoomInBtn = document.getElementById('zoomInBtn');
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  const zoomResetBtn = document.getElementById('zoomResetBtn');
  const zoomHintPill = document.getElementById('zoomHintPill');
  const inspectorSwatch = document.getElementById('inspectorSwatch');
  const inspectorText = document.getElementById('inspectorText');
  const zoomDiscoveryBox = document.getElementById('zoomDiscoveryBox');
  const zoomDiscoveryStatus = document.getElementById('zoomDiscoveryStatus');
  const artSwitchBtns = Array.from(document.querySelectorAll('.picture-switcher .chip-btn'));

  let currentArtKey = 'robot';
  let zoomIndex = 0; // index into ZOOM_LEVELS
  let focusX = 8;    // pixel coordinate 0..16
  let focusY = 8;

  function getArtColorAt(px, py) {
    const map = ART_MAPS[currentArtKey];
    const pal = ART_PALETTES[currentArtKey];
    const clampedY = Math.max(0, Math.min(GRID_DIM - 1, py));
    const clampedX = Math.max(0, Math.min(GRID_DIM - 1, px));
    const ch = map[clampedY][clampedX];
    return pal[ch] || [255, 255, 255];
  }

  function renderZoomCanvas() {
    const size = zoomCanvas.width; // 384
    const zoom = ZOOM_LEVELS[zoomIndex];

    // How many pixels wide are visible at each zoom step
    const visibleMap = [16, 10, 6, 4, 2.5];
    const viewCells = visibleMap[zoomIndex];
    const cellSize = size / viewCells;

    const half = viewCells / 2;
    const startX = Math.max(0, Math.min(GRID_DIM - viewCells, focusX - half));
    const startY = Math.max(0, Math.min(GRID_DIM - viewCells, focusY - half));

    zoomCtx.clearRect(0, 0, size, size);

    for (let y = 0; y < GRID_DIM; y++) {
      for (let x = 0; x < GRID_DIM; x++) {
        const drawX = (x - startX) * cellSize;
        const drawY = (y - startY) * cellSize;
        if (
          drawX + cellSize < 0 ||
          drawY + cellSize < 0 ||
          drawX > size ||
          drawY > size
        ) {
          continue;
        }
        const [r, g, b] = getArtColorAt(x, y);
        zoomCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        // Slightly overlap at 1x to look completely seamless, show crisp grid when zoomed
        const pad = zoomIndex >= 2 ? 0 : 0.4;
        zoomCtx.fillRect(drawX, drawY, cellSize + pad, cellSize + pad);

        if (zoomIndex >= 2) {
          zoomCtx.strokeStyle =
            zoomIndex >= 3 ? 'rgba(15, 23, 42, 0.36)' : 'rgba(15, 23, 42, 0.18)';
          zoomCtx.lineWidth = zoomIndex >= 3 ? 2 : 1;
          zoomCtx.strokeRect(drawX, drawY, cellSize, cellSize);
        }
      }
    }

    // Update UI controls
    zoomLevelText.textContent = `${zoom}×`;
    zoomOutBtn.disabled = zoomIndex === 0;
    zoomInBtn.disabled = zoomIndex === ZOOM_LEVELS.length - 1;
    zoomViewport.classList.toggle('max-zoom', zoomIndex === ZOOM_LEVELS.length - 1);

    if (zoomIndex === 0) {
      zoomHintPill.textContent = '👆 დააჭირე სურათს გასადიდებლად!';
    } else if (zoomIndex < 3) {
      zoomHintPill.textContent = '🔍 კიდევ დააჭირე — კვადრატები უკეთ გამოჩნდება!';
    } else if (zoomIndex === 3) {
      zoomHintPill.textContent = '✨ ხედავ ფერად კვადრატებს? ეს პიქსელებია!';
    } else {
      zoomHintPill.textContent = '🎨 შეეხე ნებისმიერ პიქსელს მისი ფერის სანახავად!';
    }

    if (zoom >= 8) {
      markStepDone(1);
      zoomDiscoveryBox.classList.add('completed');
      zoomDiscoveryStatus.innerHTML =
        '🎉 <strong>ბრავო!</strong> შენ აღმოაჩინე პიქსელების ბადე — სურათი სწორედ ამ ფერადი კვადრატებისგან შედგება!';
    }

    // Save viewport bounds for click inspection
    zoomCanvas._viewState = { startX, startY, cellSize };
  }

  function inspectCanvasAtEvent(clientX, clientY) {
    const rect = zoomCanvas.getBoundingClientRect();
    const scale = zoomCanvas.width / rect.width;
    const cx = (clientX - rect.left) * scale;
    const cy = (clientY - rect.top) * scale;
    const state = zoomCanvas._viewState;
    if (!state) return null;

    const px = Math.floor(state.startX + cx / state.cellSize);
    const py = Math.floor(state.startY + cy / state.cellSize);
    if (px < 0 || px >= GRID_DIM || py < 0 || py >= GRID_DIM) return null;

    const [r, g, b] = getArtColorAt(px, py);
    inspectorSwatch.style.background = `rgb(${r}, ${g}, ${b})`;
    inspectorText.innerHTML = `პიქსელი (${px + 1}, ${py + 1}) — ფერი: <strong>RGB(${r}, ${g}, ${b})</strong>`;
    return { px, py };
  }

  zoomViewport.addEventListener('click', (e) => {
    const hit = inspectCanvasAtEvent(e.clientX, e.clientY);
    if (hit && zoomIndex < ZOOM_LEVELS.length - 1) {
      focusX = hit.px + 0.5;
      focusY = hit.py + 0.5;
    }
    if (zoomIndex < ZOOM_LEVELS.length - 1) {
      zoomIndex++;
      window.PixelAudio.zoom(zoomIndex);
      renderZoomCanvas();
    } else {
      window.PixelAudio.click();
    }
  });

  zoomViewport.addEventListener('mousemove', (e) => {
    if (zoomIndex >= 2) {
      inspectCanvasAtEvent(e.clientX, e.clientY);
    }
  });

  zoomViewport.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (zoomIndex < ZOOM_LEVELS.length - 1) {
        zoomIndex++;
        window.PixelAudio.zoom(zoomIndex);
        renderZoomCanvas();
      }
    }
  });

  zoomInBtn.addEventListener('click', () => {
    if (zoomIndex < ZOOM_LEVELS.length - 1) {
      zoomIndex++;
      window.PixelAudio.zoom(zoomIndex);
      renderZoomCanvas();
    }
  });

  zoomOutBtn.addEventListener('click', () => {
    if (zoomIndex > 0) {
      zoomIndex--;
      window.PixelAudio.zoomOut();
      renderZoomCanvas();
    }
  });

  zoomResetBtn.addEventListener('click', () => {
    zoomIndex = 0;
    focusX = 8;
    focusY = 8;
    window.PixelAudio.clear();
    renderZoomCanvas();
    inspectorSwatch.style.background = '#e2e8f0';
    inspectorText.textContent = 'გაადიდე სურათი და შეეხე ნებისმიერ პიქსელს მისი ფერის სანახავად!';
  });

  artSwitchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      artSwitchBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentArtKey = btn.dataset.art;
      focusX = 8;
      focusY = 8;
      window.PixelAudio.click();
      renderZoomCanvas();
    });
  });

  renderZoomCanvas();

  /* =========================================================
   * PART 2: RGB Experiment
   * ========================================================= */
  const sliderR = document.getElementById('sliderR');
  const sliderG = document.getElementById('sliderG');
  const sliderB = document.getElementById('sliderB');
  const outputR = document.getElementById('outputR');
  const outputG = document.getElementById('outputG');
  const outputB = document.getElementById('outputB');
  const badgeR = document.getElementById('badgeR');
  const badgeG = document.getElementById('badgeG');
  const badgeB = document.getElementById('badgeB');
  const giantPixel = document.getElementById('giantPixel');
  const lampR = document.getElementById('lampR');
  const lampG = document.getElementById('lampG');
  const lampB = document.getElementById('lampB');
  const rgbFormula = document.getElementById('rgbFormula');
  const rgbColorName = document.getElementById('rgbColorName');
  const randomRgbBtn = document.getElementById('randomRgbBtn');
  const sendRgbToArtistBtn = document.getElementById('sendRgbToArtistBtn');

  let rgbExperimentsCount = 0;

  function describeColorGeorgian(r, g, b) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max < 28) return 'შავი';
    if (min > 230) return 'თეთრი';
    if (max - min < 22) return 'ნაცრისფერი';

    if (r > 200 && g > 200 && b < 70) return 'ყვითელი';
    if (r < 70 && g > 200 && b > 200) return 'ცისფერი';
    if (r > 200 && g < 70 && b > 200) return 'იისფერი';
    if (r > 200 && g > 90 && g < 185 && b < 80) return 'ნარინჯისფერი';
    if (r > 190 && g < 150 && b > 120) return 'ვარდისფერი';
    if (r >= g && r >= b) return max > 150 ? 'წითელი' : 'მუქი წითელი';
    if (g >= r && g >= b) return max > 150 ? 'მწვანე' : 'მუქი მწვანე';
    return max > 150 ? 'ლურჯი' : 'მუქი ლურჯი';
  }

  function updateRgbView(countInteraction = false) {
    const r = Number(sliderR.value);
    const g = Number(sliderG.value);
    const b = Number(sliderB.value);

    outputR.textContent = r;
    outputG.textContent = g;
    outputB.textContent = b;
    badgeR.textContent = r;
    badgeG.textContent = g;
    badgeB.textContent = b;

    const colorStr = `rgb(${r}, ${g}, ${b})`;
    giantPixel.style.backgroundColor = colorStr;
    rgbFormula.textContent = `RGB(${r}, ${g}, ${b})`;
    rgbColorName.textContent = describeColorGeorgian(r, g, b);

    lampR.style.background = `linear-gradient(180deg, rgba(239,68,68,${(r / 255).toFixed(2)}), rgb(${r},0,0))`;
    lampG.style.background = `linear-gradient(180deg, rgba(34,197,94,${(g / 255).toFixed(2)}), rgb(0,${g},0))`;
    lampB.style.background = `linear-gradient(180deg, rgba(59,130,246,${(b / 255).toFixed(2)}), rgb(0,0,${b}))`;

    if (countInteraction) {
      rgbExperimentsCount++;
      const countSpan = document.getElementById('rgbMissionCount');
      if (countSpan && rgbExperimentsCount <= 3) {
        countSpan.textContent = rgbExperimentsCount;
      }
      if (rgbExperimentsCount >= 3) {
        markStepDone(2);
      }
    }
  }

  [sliderR, sliderG, sliderB].forEach((slider) => {
    slider.addEventListener('input', () => {
      window.PixelAudio.tick();
      updateRgbView(true);
    });
  });

  document.querySelectorAll('.step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const channel = btn.dataset.channel;
      const delta = Number(btn.dataset.delta);
      const map = { r: sliderR, g: sliderG, b: sliderB };
      const target = map[channel];
      if (!target) return;
      const next = Math.max(0, Math.min(255, Number(target.value) + delta));
      target.value = next;
      window.PixelAudio.click();
      updateRgbView(true);
    });
  });

  document.querySelectorAll('.preset-chip[data-rgb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [r, g, b] = btn.dataset.rgb.split(',').map(Number);
      sliderR.value = r;
      sliderG.value = g;
      sliderB.value = b;
      window.PixelAudio.success();
      updateRgbView(true);
    });
  });

  randomRgbBtn.addEventListener('click', () => {
    sliderR.value = Math.floor(Math.random() * 256);
    sliderG.value = Math.floor(Math.random() * 256);
    sliderB.value = Math.floor(Math.random() * 256);
    window.PixelAudio.paint(Math.floor(Math.random() * 6));
    updateRgbView(true);
  });

  updateRgbView(false);

  /* =========================================================
   * PART 3: Pixel Artist (12x12 Grid)
   * ========================================================= */
  const ARTIST_SIZE = 12;
  const DEFAULT_PALETTE = [
    { name: 'წითელი', color: '#ef4444' },
    { name: 'ნარინჯისფერი', color: '#f97316' },
    { name: 'ყვითელი', color: '#facc15' },
    { name: 'მწვანე', color: '#22c55e' },
    { name: 'ცისფერი', color: '#38bdf8' },
    { name: 'ლურჯი', color: '#2563eb' },
    { name: 'იისფერი', color: '#8b5cf6' },
    { name: 'ვარდისფერი', color: '#ec4899' },
    { name: 'ყავისფერი', color: '#92400e' },
    { name: 'შავი', color: '#1e293b' },
    { name: 'ნაცრისფერი', color: '#94a3b8' },
    { name: 'თეთრი', color: '#ffffff' },
  ];

  const paletteGrid = document.getElementById('paletteGrid');
  const pixelGrid = document.getElementById('pixelGrid');
  const activeSwatch = document.getElementById('activeSwatch');
  const activeToolText = document.getElementById('activeToolText');
  const brushToolBtn = document.getElementById('brushToolBtn');
  const eraseToolBtn = document.getElementById('eraseToolBtn');
  const clearGridBtn = document.getElementById('clearGridBtn');
  const restartGridBtn = document.getElementById('restartGridBtn');
  const downloadArtBtn = document.getElementById('downloadArtBtn');
  const paintedCountEl = document.getElementById('paintedCount');

  let paletteColors = [...DEFAULT_PALETTE];
  let selectedColor = DEFAULT_PALETTE[0].color;
  let selectedColorName = DEFAULT_PALETTE[0].name;
  let isErasing = false;
  let isPointerDrawing = false;
  let cells = []; // array of 144 cell DOM elements
  let cellColors = new Array(ARTIST_SIZE * ARTIST_SIZE).fill('');
  let currentTemplateKey = 'heart';
  let userPaintSteps = 0;

  function updateToolUI() {
    brushToolBtn.classList.toggle('active', !isErasing);
    eraseToolBtn.classList.toggle('active', isErasing);
    if (isErasing) {
      activeSwatch.style.background = '#ffffff';
      activeToolText.textContent = 'საშლელი (წაშლა)';
    } else {
      activeSwatch.style.background = selectedColor;
      activeToolText.textContent = `ფუნჯი — ${selectedColorName}`;
    }
  }

  function renderPalette() {
    paletteGrid.innerHTML = '';
    paletteColors.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.style.background = item.color;
      btn.title = item.name;
      btn.setAttribute('aria-label', `ფერი: ${item.name}`);
      if (!isErasing && item.color.toLowerCase() === selectedColor.toLowerCase()) {
        btn.classList.add('active');
      }
      btn.addEventListener('click', () => {
        selectedColor = item.color;
        selectedColorName = item.name;
        isErasing = false;
        window.PixelAudio.click();
        renderPalette();
        updateToolUI();
      });
      paletteGrid.appendChild(btn);
    });
  }

  function updatePaintedCount() {
    const count = cellColors.filter((c) => c !== '').length;
    paintedCountEl.textContent = count;
    const paintSpan = document.getElementById('paintMissionCount');
    if (paintSpan) {
      paintSpan.textContent = Math.min(5, userPaintSteps);
    }
    if (userPaintSteps >= 5) {
      markStepDone(3);
    }
  }

  function paintCell(index, withSound = true) {
    if (index < 0 || index >= cells.length) return;
    const nextColor = isErasing ? '' : selectedColor;
    if (cellColors[index] === nextColor) return;

    cellColors[index] = nextColor;
    const cell = cells[index];
    cell.style.background = nextColor || '#ffffff';
    cell.classList.remove('pop');
    void cell.offsetWidth;
    cell.classList.add('pop');
    if (!isErasing) {
      userPaintSteps++;
    }

    if (withSound) {
      if (isErasing) window.PixelAudio.erase();
      else window.PixelAudio.paint(index);
    }
    updatePaintedCount();
  }

  function buildArtistGrid() {
    pixelGrid.innerHTML = '';
    cells = [];
    for (let i = 0; i < ARTIST_SIZE * ARTIST_SIZE; i++) {
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.dataset.index = String(i);
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', `უჯრა ${i + 1}`);
      pixelGrid.appendChild(cell);
      cells.push(cell);
    }
  }

  pixelGrid.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.grid-cell');
    if (!cell) return;
    e.preventDefault();
    isPointerDrawing = true;
    paintCell(Number(cell.dataset.index), true);
  });

  pixelGrid.addEventListener('pointermove', (e) => {
    if (!isPointerDrawing) return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cell = target && target.closest('.grid-cell');
    if (cell && pixelGrid.contains(cell)) {
      paintCell(Number(cell.dataset.index), true);
    }
  });

  window.addEventListener('pointerup', () => {
    isPointerDrawing = false;
  });
  window.addEventListener('pointercancel', () => {
    isPointerDrawing = false;
  });

  brushToolBtn.addEventListener('click', () => {
    isErasing = false;
    window.PixelAudio.click();
    renderPalette();
    updateToolUI();
  });

  eraseToolBtn.addEventListener('click', () => {
    isErasing = true;
    window.PixelAudio.click();
    renderPalette();
    updateToolUI();
  });

  function clearAllCells() {
    cellColors.fill('');
    cells.forEach((c) => {
      c.style.background = '#ffffff';
    });
    updatePaintedCount();
  }

  // Black-and-white outline templates (12x12) for students to color in
  const OUTLINE_COLOR = '#1e293b';
  const TEMPLATES = {
    heart: [
      '............',
      '..BBB..BBB..',
      '.B...BB...B.',
      'B....BB....B',
      'B..........B',
      'B..........B',
      '.B........B.',
      '..B......B..',
      '...B....B...',
      '....B..B....',
      '.....BB.....',
      '............',
    ],
    smile: [
      '...BBBBBB...',
      '..B......B..',
      '.B........B.',
      'B..B....B..B',
      'B..........B',
      'B..........B',
      'B..B....B..B',
      'B...BBBB...B',
      '.B........B.',
      '..B......B..',
      '...BBBBBB...',
      '............',
    ],
    house: [
      '.....BB.....',
      '....B..B....',
      '...B....B...',
      '..B......B..',
      '.B........B.',
      'BBBBBBBBBBBB',
      '.B........B.',
      '.B.BB..BB.B.',
      '.B.BB..BB.B.',
      '.B..BBBB..B.',
      '.B..B..B..B.',
      'BBBBBBBBBBBB',
    ],
    tree: [
      '.....BB.....',
      '....B..B....',
      '...B....B...',
      '..BBBBBBBB..',
      '....B..B....',
      '...B....B...',
      '..B......B..',
      '.BBBBBBBBBB.',
      '....B..B....',
      '....B..B....',
      '...BBBBBB...',
      '............',
    ],
    blank: new Array(ARTIST_SIZE).fill('............'),
  };

  const templateButtons = Array.from(document.querySelectorAll('.template-buttons .chip-btn'));

  function loadTemplate(key) {
    const tpl = TEMPLATES[key];
    if (!tpl) return;
    currentTemplateKey = key;
    templateButtons.forEach((b) => {
      b.classList.toggle('active', b.dataset.template === key);
    });
    tpl.forEach((row, rIdx) => {
      for (let cIdx = 0; cIdx < ARTIST_SIZE; cIdx++) {
        const ch = row[cIdx];
        const color = ch === 'B' ? OUTLINE_COLOR : '';
        const idx = rIdx * ARTIST_SIZE + cIdx;
        cellColors[idx] = color;
        cells[idx].style.background = color || '#ffffff';
      }
    });
    updatePaintedCount();
  }

  clearGridBtn.addEventListener('click', () => {
    clearAllCells();
    window.PixelAudio.clear();
    showToast('🧹 ბადე გასუფთავდა!');
  });

  restartGridBtn.addEventListener('click', () => {
    isErasing = false;
    paletteColors = [...DEFAULT_PALETTE];
    selectedColor = DEFAULT_PALETTE[0].color;
    selectedColorName = DEFAULT_PALETTE[0].name;
    loadTemplate(currentTemplateKey);
    renderPalette();
    updateToolUI();
    window.PixelAudio.clear();
    showToast('🔄 ნახატი თავიდან დაიწყო!');
  });

  templateButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.template;
      loadTemplate(key);
      window.PixelAudio.success();
      showToast(
        key === 'blank'
          ? '⬜ ცარიელი ბადე მზადაა შენი ნახატისთვის!'
          : '🖍️ შავ-თეთრი ნახატი ჩაიტვირთა! ახლა გააფერადე!'
      );
    });
  });

  // Connect Part 2 RGB color -> Part 3 Palette
  sendRgbToArtistBtn.addEventListener('click', () => {
    const r = Number(sliderR.value);
    const g = Number(sliderG.value);
    const b = Number(sliderB.value);
    const customColor = `rgb(${r}, ${g}, ${b})`;
    const customName = `ჩემი RGB (${r},${g},${b})`;

    // Replace or add custom color slot
    const existingIdx = paletteColors.findIndex((p) => p.isCustom);
    if (existingIdx >= 0) {
      paletteColors[existingIdx] = { name: customName, color: customColor, isCustom: true };
    } else {
      paletteColors.push({ name: customName, color: customColor, isCustom: true });
    }

    selectedColor = customColor;
    selectedColorName = customName;
    isErasing = false;
    renderPalette();
    updateToolUI();
    markStepDone(2);
    goToLevel(3, true);
    showToast('🎨 შენი RGB ფერი დაემატა მე-3 ტურის პალიტრას!');
  });

  // Download 12x12 drawing as crisp PNG
  downloadArtBtn.addEventListener('click', () => {
    const outCanvas = document.createElement('canvas');
    const pxScale = 40;
    outCanvas.width = ARTIST_SIZE * pxScale;
    outCanvas.height = ARTIST_SIZE * pxScale;
    const oCtx = outCanvas.getContext('2d');

    oCtx.fillStyle = '#ffffff';
    oCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    cellColors.forEach((col, idx) => {
      if (!col) return;
      const x = (idx % ARTIST_SIZE) * pxScale;
      const y = Math.floor(idx / ARTIST_SIZE) * pxScale;
      oCtx.fillStyle = col;
      oCtx.fillRect(x, y, pxScale, pxScale);
    });

    const link = document.createElement('a');
    link.download = 'chemi-pixel-naxati.png';
    link.href = outCanvas.toDataURL('image/png');
    link.click();
    window.PixelAudio.success();
    showToast('💾 შენი პიქსელური ნახატი ჩამოიტვირთა!');
  });

  buildArtistGrid();
  loadTemplate('heart');
  renderPalette();
  updateToolUI();

  /* =========================================================
   * PART 4: Knowledge Check (5 Fun Questions)
   * ========================================================= */
  const QUIZ_QUESTIONS = [
    {
      question: '1. რა არის პიქსელი?',
      options: [
        'ციფრული გამოსახულების უმცირესი ფერადი ელემენტი',
        'კომპიუტერის მაუსის სახელწოდება',
        'მუსიკალური ნოტა',
        'ინტერნეტის სიჩქარის საზომი',
      ],
      correctIndex: 0,
      successMsg: 'ყოჩაღ! პიქსელი მართლაც სურათის ყველაზე პატარა კვადრატული ნაწილია.',
      hint: 'მინიშნება: გაიხსენე ნაწილი 1 — როცა სურათი გავადიდეთ, პატარა ფერადი კვადრატები გამოჩნდა!',
    },
    {
      question: '2. როგორ იქმნება ციფრული სურათი ეკრანზე?',
      options: [
        'მხოლოდ ერთი დიდი ფერით',
        'ბევრი სხვადასხვა ფერის პიქსელის ერთად შეერთებით',
        'ქაღალდზე ფანქრით ხატვით',
        'მხოლოდ შავი ხაზებით',
      ],
      correctIndex: 1,
      successMsg: 'სუპერ! ათასობით პატარა ფერადი პიქსელი ერთად ქმნის მთლიან გამოსახულებას.',
      hint: 'მინიშნება: იფიქრე მოზაიკაზე — ბევრი პატარა ფერადი ნაწილი ერთად ქმნის ლამაზ ნახატს.',
    },
    {
      question: '3. რა სამ ფერს ნიშნავს RGB?',
      options: [
        'ყვითელი, ნარინჯისფერი, ყავისფერი',
        'წითელი, მწვანე, ლურჯი',
        'შავი, თეთრი, ნაცრისფერი',
        'ვარდისფერი, იისფერი, ცისფერი',
      ],
      correctIndex: 1,
      successMsg: 'ზუსტია! R = წითელი (Red), G = მწვანე (Green), B = ლურჯი (Blue).',
      hint: 'მინიშნება: შეხედე მე-2 ნაწილის სლაიდერებს — იქ სამი ფერი გვქონდა!',
    },
    {
      question: '4. რა რიცხვებს შორის იცვლება თითოეული RGB ფერის მნიშვნელობა?',
      options: [
        '1-დან 10-მდე',
        '0-დან 100-მდე',
        '0-დან 255-მდე',
        '50-დან 500-მდე',
      ],
      correctIndex: 2,
      successMsg: 'შესანიშნავია! თითოეული ფერის სიკაშკაშე 0-დან 255-მდე იცვლება.',
      hint: 'მინიშნება: სცადე მე-2 ნაწილში სლაიდერის ბოლომდე აწევა — რა მაქსიმალური რიცხვი ჩანს?',
    },
    {
      question: '5. რა ფერს მივიღებთ, თუ RGB-ში სამივე ნათურას (R, G, B) ბოლომდე — 255-ზე ავანთებთ?',
      options: [
        'შავს',
        'ყავისფერს',
        'თეთრს',
        'მწვანეს',
      ],
      correctIndex: 2,
      successMsg: 'ბრავო! სამივე ფერადი სინათლის მაქსიმუმზე შერევით თეთრი ფერი მიიღება!',
      hint: 'მინიშნება: RGB ექსპერიმენტში სინათლეები ერთმანეთს ემატება. თუ გინდა, შეგიძლია ღილაკით „თეთრი“ შეამოწმო!',
    },
  ];

  const LETTERS = ['ა', 'ბ', 'გ', 'დ'];

  const quizProgressText = document.getElementById('quizProgressText');
  const quizScoreEl = document.getElementById('quizScore');
  const quizProgressFill = document.getElementById('quizProgressFill');
  const quizQuestionView = document.getElementById('quizQuestionView');
  const quizQuestionText = document.getElementById('quizQuestionText');
  const quizOptionsEl = document.getElementById('quizOptions');
  const quizFeedbackEl = document.getElementById('quizFeedback');
  const feedbackIcon = document.getElementById('feedbackIcon');
  const feedbackTitle = document.getElementById('feedbackTitle');
  const feedbackText = document.getElementById('feedbackText');
  const nextQuestionBtn = document.getElementById('nextQuestionBtn');
  const quizResultView = document.getElementById('quizResultView');
  const resultMessage = document.getElementById('resultMessage');
  const finalScoreText = document.getElementById('finalScoreText');
  const restartQuizBtn = document.getElementById('restartQuizBtn');
  const confettiBurst = document.getElementById('confettiBurst');

  let currentQIndex = 0;
  let score = 0;
  let usedHintOnCurrent = false;
  let questionSolved = false;

  function renderQuestion() {
    const q = QUIZ_QUESTIONS[currentQIndex];
    usedHintOnCurrent = false;
    questionSolved = false;

    quizProgressText.textContent = `შეკითხვა ${currentQIndex + 1} / ${QUIZ_QUESTIONS.length}`;
    quizProgressFill.style.width = `${((currentQIndex + 1) / QUIZ_QUESTIONS.length) * 100}%`;
    quizScoreEl.textContent = score;
    quizQuestionText.textContent = q.question;

    quizFeedbackEl.hidden = true;
    quizFeedbackEl.classList.remove('is-correct', 'is-hint');
    nextQuestionBtn.hidden = true;
    nextQuestionBtn.textContent =
      currentQIndex === QUIZ_QUESTIONS.length - 1
        ? 'შედეგის ნახვა 🏆'
        : 'შემდეგი შეკითხვა ➡️';

    quizOptionsEl.innerHTML = '';
    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option-btn';
      btn.innerHTML = `<span class="opt-letter">${LETTERS[idx]}</span><span>${optText}</span>`;
      btn.addEventListener('click', () => handleOptionClick(btn, idx));
      quizOptionsEl.appendChild(btn);
    });
  }

  function handleOptionClick(btn, chosenIndex) {
    if (questionSolved) return;
    const q = QUIZ_QUESTIONS[currentQIndex];

    if (chosenIndex === q.correctIndex) {
      questionSolved = true;
      btn.classList.add('correct');
      Array.from(quizOptionsEl.children).forEach((b) => {
        b.disabled = true;
      });

      let earnedText = '';
      if (!usedHintOnCurrent) {
        score += 1;
        quizScoreEl.textContent = score;
        earnedText = ' (+1 ქულა!)';
      } else {
        score += 1;
        quizScoreEl.textContent = score;
        earnedText = ' (+1 ქულა მინიშნებით გამოცნობისთვის!)';
      }

      quizFeedbackEl.hidden = false;
      quizFeedbackEl.classList.remove('is-hint');
      quizFeedbackEl.classList.add('is-correct');
      feedbackIcon.textContent = '🎉';
      feedbackTitle.textContent = `სწორია!${earnedText}`;
      feedbackText.textContent = q.successMsg;

      nextQuestionBtn.hidden = false;
      window.PixelAudio.success();
    } else {
      usedHintOnCurrent = true;
      btn.classList.add('wrong');
      btn.disabled = true;

      quizFeedbackEl.hidden = false;
      quizFeedbackEl.classList.remove('is-correct');
      quizFeedbackEl.classList.add('is-hint');
      feedbackIcon.textContent = '💡';
      feedbackTitle.textContent = 'თითქმის გამოიცანი! სცადე კიდევ ერთხელ:';
      feedbackText.textContent = q.hint;

      window.PixelAudio.hint();
    }
  }

  function launchConfetti() {
    confettiBurst.innerHTML = '';
    const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = `${Math.random() * 15}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.45}s`;
      confettiBurst.appendChild(piece);
    }
  }

  nextQuestionBtn.addEventListener('click', () => {
    window.PixelAudio.click();
    if (currentQIndex < QUIZ_QUESTIONS.length - 1) {
      currentQIndex++;
      renderQuestion();
    } else {
      markStepDone(4);
      quizQuestionView.hidden = true;
      quizResultView.hidden = false;
      finalScoreText.textContent = `${score} / ${QUIZ_QUESTIONS.length}`;
      if (certDateText) certDateText.textContent = getFormattedToday();
      syncStudentName(heroNameInput ? heroNameInput.value : studentName);
      resultMessage.textContent =
        'შენ უკვე იცი, რა არის პიქსელი, როგორ მუშაობს RGB ფერები და როგორ იქმნება ციფრული ნახატები!';
      launchConfetti();
      window.PixelAudio.fanfare();
    }
  });

  const backToArtistBtn = document.getElementById('backToArtistBtn');
  const restartTourBtn = document.getElementById('restartTourBtn');
  const heroNameInput = document.getElementById('heroNameInput');
  const certNameInput = document.getElementById('certNameInput');
  const certStudentName = document.getElementById('certStudentName');
  const certDateText = document.getElementById('certDateText');
  const resultTitle = document.getElementById('resultTitle');
  const downloadCertBtn = document.getElementById('downloadCertBtn');

  const NAME_STORAGE_KEY = 'pixel_world_student_name';
  let studentName = '';
  try {
    studentName = localStorage.getItem(NAME_STORAGE_KEY) || '';
  } catch (_) {
    studentName = '';
  }

  function getFormattedToday() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  }

  function syncStudentName(rawValue, sourceEl = null) {
    studentName = rawValue.trim();
    try {
      localStorage.setItem(NAME_STORAGE_KEY, rawValue);
    } catch (_) {}

    if (heroNameInput && sourceEl !== heroNameInput) {
      heroNameInput.value = rawValue;
    }
    if (certNameInput && sourceEl !== certNameInput) {
      certNameInput.value = rawValue;
    }

    const displayName = studentName || 'პატარა მკვლევარი';
    if (certStudentName) certStudentName.textContent = displayName;
    if (resultTitle) {
      resultTitle.textContent = studentName
        ? `გილოცავ, ${studentName}! შენ ოთხივე ტური წარმატებით გაიარე!`
        : 'გილოცავ! შენ ოთხივე ტური წარმატებით გაიარე!';
    }
  }

  if (heroNameInput) {
    heroNameInput.addEventListener('input', (e) => {
      syncStudentName(e.target.value, heroNameInput);
    });
  }

  if (certNameInput) {
    certNameInput.addEventListener('input', (e) => {
      syncStudentName(e.target.value, certNameInput);
    });
  }

  if (certDateText) {
    certDateText.textContent = getFormattedToday();
  }
  syncStudentName(studentName);

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawPixelTrophy(ctx, startX, startY, px) {
    const trophy = [
      '..YYYYYYYY..',
      '.YYYYYYYYYY.',
      'YY.YYYYYY.YY',
      'YY.YYYYYY.YY',
      '.YYYYYYYYYY.',
      '...YYYYYY...',
      '....YYYY....',
      '.....YY.....',
      '.....YY.....',
      '...OOOOOO...',
      '..OOOOOOOO..',
    ];
    trophy.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '.') continue;
        ctx.fillStyle = row[c] === 'Y' ? '#f59e0b' : '#b45309';
        ctx.fillRect(startX + c * px, startY + r * px, px - 1, px - 1);
      }
    });
  }

  function downloadCertificatePng() {
    if (!studentName) {
      window.PixelAudio.hint();
      showToast('✍️ გთხოვ, ჩაწერე შენი სახელი და გვარი სერტიფიკატის ასაღებად!');
      if (certNameInput) certNameInput.focus();
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 850;
    const ctx = canvas.getContext('2d');

    // Warm diploma background
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 850);
    bgGrad.addColorStop(0, '#fffef7');
    bgGrad.addColorStop(0.55, '#fef3c7');
    bgGrad.addColorStop(1, '#ffedd5');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 850);

    // Outer solid border & inner dashed border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 14;
    drawRoundedRect(ctx, 28, 28, 1144, 794, 34);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([16, 12]);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 54, 54, 1092, 742, 24);
    ctx.stroke();
    ctx.restore();

    // Decorative RGB pixel clusters in all 4 corners
    const cornerColors = ['#ef4444', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'];
    const corners = [
      [82, 82],
      [1054, 82],
      [82, 704],
      [1054, 704],
    ];
    corners.forEach(([cx, cy], idx) => {
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = cornerColors[(idx + r * 2 + c) % cornerColors.length];
          ctx.fillRect(cx + c * 32, cy + r * 32, 26, 26);
        }
      }
    });

    // Pixel trophy at top center
    drawPixelTrophy(ctx, 546, 94, 9);

    ctx.textAlign = 'center';

    // Top badge
    ctx.fillStyle = '#b45309';
    ctx.font = '700 24px "Noto Sans Georgian", sans-serif';
    ctx.fillText('მე-4 კლასი • მოგზაურობა პიქსელების სამყაროში', 600, 232);

    // Main Certificate heading
    ctx.fillStyle = '#1e2440';
    ctx.font = '800 58px "Noto Sans Georgian", sans-serif';
    ctx.fillText('სერტიფიკატი', 600, 305);

    ctx.fillStyle = '#78350f';
    ctx.font = '600 26px "Noto Sans Georgian", sans-serif';
    ctx.fillText('გადაეცემა მოსწავლეს', 600, 366);

    // Student Name
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '800 50px "Noto Sans Georgian", sans-serif';
    ctx.fillText(studentName, 600, 442, 940);

    // Name underline
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(260, 466);
    ctx.lineTo(940, 466);
    ctx.stroke();

    // Achievement text
    ctx.fillStyle = '#334155';
    ctx.font = '600 25px "Noto Sans Georgian", sans-serif';
    ctx.fillText('ოთხივე სასწავლო ტურის წარმატებით გავლისთვის და ენიჭება წოდება:', 600, 522);

    // Ribbon pill for Master Title
    const pillGrad = ctx.createLinearGradient(340, 554, 860, 626);
    pillGrad.addColorStop(0, '#f59e0b');
    pillGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = pillGrad;
    drawRoundedRect(ctx, 330, 554, 540, 74, 37);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Noto Sans Georgian", sans-serif';
    ctx.fillText('★ პიქსელების ოსტატი ★', 600, 603);

    // Footer info: Score & Date
    const dateStr = getFormattedToday();
    ctx.fillStyle = '#78350f';
    ctx.font = '700 24px "Noto Sans Georgian", sans-serif';
    ctx.fillText(`ქულა: ${score} / ${QUIZ_QUESTIONS.length}     •     თარიღი: ${dateStr}`, 600, 704);

    ctx.fillStyle = '#92400e';
    ctx.font = '600 20px "Noto Sans Georgian", sans-serif';
    ctx.fillText('პიქსელი • RGB ფერები • 12×12 პიქსელური ხატვა', 600, 748);

    const link = document.createElement('a');
    link.download = 'pixel-ostatis-sertifikati.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    window.PixelAudio.fanfare();
    showToast('🏅 სერტიფიკატი ჩამოიტვირთა!');
  }

  if (downloadCertBtn) {
    downloadCertBtn.addEventListener('click', downloadCertificatePng);
  }

  restartQuizBtn.addEventListener('click', () => {
    currentQIndex = 0;
    score = 0;
    quizResultView.hidden = true;
    quizQuestionView.hidden = false;
    window.PixelAudio.click();
    renderQuestion();
  });

  backToArtistBtn.addEventListener('click', () => {
    window.PixelAudio.click();
    goToLevel(3, true);
  });

  restartTourBtn.addEventListener('click', () => {
    completedLevels.clear();
    unlockedLevel = 1;
    currentLevel = 1;

    // Reset Level 1
    zoomIndex = 0;
    focusX = 8;
    focusY = 8;
    renderZoomCanvas();
    zoomDiscoveryBox.classList.remove('completed');
    zoomDiscoveryStatus.innerHTML =
      '🎯 <strong>მისია:</strong> გაადიდე სურათი <strong>8×</strong>-მდე მე-2 ტურის გასახსნელად!';
    toLevel2Btn.disabled = true;
    level1MissionPill.classList.remove('done');
    level1MissionPill.textContent = '🔒 მისია: გაადიდე სურათი 8×-მდე';

    // Reset Level 2
    rgbExperimentsCount = 0;
    toLevel3Btn.disabled = true;
    level2MissionPill.classList.remove('done');
    level2MissionPill.innerHTML =
      '🎯 მისია: შეურიე ფერები (<span id="rgbMissionCount">0</span> / 3 ექსპერიმენტი)';

    // Reset Level 3
    userPaintSteps = 0;
    toLevel4Btn.disabled = true;
    level3MissionPill.classList.remove('done');
    level3MissionPill.innerHTML =
      '🎯 მისია: გააფერადე მინიმუმ 5 უჯრა (<span id="paintMissionCount">0</span> / 5)';
    loadTemplate('heart');

    // Reset Level 4
    currentQIndex = 0;
    score = 0;
    quizResultView.hidden = true;
    quizQuestionView.hidden = false;
    renderQuestion();

    window.PixelAudio.click();
    goToLevel(1, true);
    showToast('🚀 ახალი მოგზაურობა დაიწყო! წარმატებები ტურ 1-ში!');
  });

  renderQuestion();
})();
