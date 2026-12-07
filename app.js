(function () {
  'use strict';

  const STATE_STORAGE_KEY = 'pixel_world_state_v1';
  const NAME_STORAGE_KEY = 'pixel_world_student_name';

  /* =========================================================
   * Storage Helpers (Safe on file:// and private browsing)
   * ========================================================= */
  function readSavedState() {
    try {
      const raw = localStorage.getItem(STATE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeSavedState(stateObj) {
    try {
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(stateObj));
    } catch (_) {}
  }

  const saved = readSavedState();

  /* =========================================================
   * Sound Toggle & Toast Helper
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
    }, 2600);
  }

  /* =========================================================
   * Mascot Guide (პიქსი) & Student Name
   * ========================================================= */
  const heroNameInput = document.getElementById('heroNameInput');
  const certNameInput = document.getElementById('certNameInput');
  const certStudentName = document.getElementById('certStudentName');
  const certDateText = document.getElementById('certDateText');
  const resultTitle = document.getElementById('resultTitle');
  const mascotBubble = document.getElementById('mascotBubble');
  const mascotMessage = document.getElementById('mascotMessage');
  const mascotCloseBtn = document.getElementById('mascotCloseBtn');
  const mascotToggleBtn = document.getElementById('mascotToggleBtn');

  let studentName = '';
  try {
    studentName = localStorage.getItem(NAME_STORAGE_KEY) || (saved && saved.studentName) || '';
  } catch (_) {
    studentName = (saved && saved.studentName) || '';
  }

  function nameOrFriend() {
    return studentName ? studentName : 'პატარა მეგობარო';
  }

  function sayMascot(text, forceOpen = false) {
    if (!mascotMessage) return;
    mascotMessage.textContent = text;
    if (forceOpen && mascotBubble) {
      mascotBubble.classList.remove('collapsed');
    }
  }

  if (mascotCloseBtn && mascotBubble) {
    mascotCloseBtn.addEventListener('click', () => {
      mascotBubble.classList.add('collapsed');
      window.PixelAudio.click();
    });
  }

  if (mascotToggleBtn && mascotBubble) {
    mascotToggleBtn.addEventListener('click', () => {
      const wasCollapsed = mascotBubble.classList.contains('collapsed');
      mascotBubble.classList.toggle('collapsed');
      window.PixelAudio.click();
      if (wasCollapsed) {
        giveLevelTip(currentLevel);
      }
    });
  }

  function giveLevelTip(lvl) {
    const who = nameOrFriend();
    if (lvl === 1) {
      sayMascot(
        `${who}, გაადიდე სურათი 4×-მდე, შეადარე 8×8 და 16×16 ბადეები და იპოვე ${DETECTIVE_TARGETS[currentArtKey].label}!`
      );
    } else if (lvl === 2) {
      sayMascot(
        `${who}, ამოძრავე R, G და B სლაიდერები და მიიღე სამიზნე ფერი მინიმუმ 80%-იანი სიზუსტით!`
      );
    } else if (lvl === 3) {
      sayMascot(
        `${who}, სცადე 🪣 ჩასხმა, 💉 პიპეტი და 🪞 სარკე! შენი ნახატი ფინალურ სერტიფიკატზე გამოჩნდება!`
      );
    } else {
      sayMascot(
        `${who}, ფინალური ტურია! ყურადღებით წაიკითხე 5 შეკითხვა და მოიპოვე სერტიფიკატი!`
      );
    }
  }

  /* =========================================================
   * Achievements / Badges System
   * ========================================================= */
  const BADGE_NAMES = {
    detective: '🔍 პიქსელების დეტექტივი',
    hd: '🔬 HD მკვლევარი',
    rgb: '🎨 RGB ჯადოქარი',
    artist: '🪞 სუპერ მხატვარი',
    master: '🏆 პიქსელების ოსტატი',
    perfect: '🌟 იდეალური 5/5',
  };

  const unlockedBadges = new Set(
    saved && Array.isArray(saved.unlockedBadges) ? saved.unlockedBadges : []
  );
  const badgesCountText = document.getElementById('badgesCountText');

  function renderBadges() {
    document.querySelectorAll('.badge-chip[data-badge]').forEach((chip) => {
      const unlocked = unlockedBadges.has(chip.dataset.badge);
      chip.classList.toggle('locked', !unlocked);
    });
    if (badgesCountText) {
      badgesCountText.textContent = `${unlockedBadges.size} / 6 გახსნილი`;
    }
  }

  function unlockBadge(badgeId) {
    if (unlockedBadges.has(badgeId)) return;
    unlockedBadges.add(badgeId);
    renderBadges();
    const chip = document.querySelector(`.badge-chip[data-badge="${badgeId}"]`);
    if (chip) {
      chip.classList.remove('unlocked-pop');
      void chip.offsetWidth;
      chip.classList.add('unlocked-pop');
    }
    showToast(`🏅 ახალი მედალი გაიხსნა: ${BADGE_NAMES[badgeId] || badgeId}!`);
    persistAll();
  }

  renderBadges();

  /* =========================================================
   * 4-Level Tour State & Navigation
   * ========================================================= */
  let currentLevel = saved && saved.currentLevel >= 1 && saved.currentLevel <= 4 ? saved.currentLevel : 1;
  let unlockedLevel = saved && saved.unlockedLevel >= 1 && saved.unlockedLevel <= 4 ? saved.unlockedLevel : 1;
  const completedLevels = new Set(
    saved && Array.isArray(saved.completedLevels) ? saved.completedLevels : []
  );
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

    if (completedLevels.has(1)) {
      toLevel2Btn.disabled = false;
      level1MissionPill.classList.add('done');
      level1MissionPill.textContent = '🎉 ტური 1 დასრულდა! მე-2 ტური გახსნილია!';
    }
    if (completedLevels.has(2)) {
      toLevel3Btn.disabled = false;
      level2MissionPill.classList.add('done');
      level2MissionPill.textContent = '🎉 ტური 2 დასრულდა! მე-3 ტური გახსნილია!';
    }
    if (completedLevels.has(3)) {
      toLevel4Btn.disabled = false;
      level3MissionPill.classList.add('done');
      level3MissionPill.textContent = '🎉 ტური 3 დასრულდა! ფინალური ტური გახსნილია!';
    }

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
      sayMascot(`${nameOrFriend()}, ჯერ ტური ${unlockedLevel}-ის მისია შევასრულოთ!`, true);
      return;
    }
    currentLevel = lvl;
    syncLevelUI();
    giveLevelTip(lvl);
    persistAll();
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

    syncLevelUI();
    persistAll();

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

  // Hero decorative 8x8 pixel mosaic
  (function initHeroMosaic() {
    const mosaic = document.getElementById('heroMosaic');
    if (!mosaic) return;
    const palette = [
      '#3b82f6', '#60a5fa', '#8b5cf6', '#ec4899',
      '#f59e0b', '#10b981', '#ef4444', '#22d3ee',
    ];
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
   * TOUR 1: What is a Pixel? (8x8 vs 16x16 + Detective Mission)
   * ========================================================= */
  const ART_PALETTES = {
    robot: {
      '.': [224, 242, 254],
      'B': [59, 130, 246],
      'D': [30, 64, 175],
      'S': [148, 163, 184],
      'Y': [250, 204, 21],
      'W': [255, 255, 255],
      'R': [239, 68, 68],
      'G': [16, 185, 129],
    },
    rocket: {
      '.': [15, 23, 42],
      'T': [253, 224, 71],
      'W': [248, 250, 252],
      'R': [239, 68, 68],
      'C': [56, 189, 248],
      'D': [30, 58, 138],
      'O': [249, 115, 22],
      'Y': [250, 204, 21],
    },
    heart: {
      '.': [253, 244, 255],
      'R': [239, 68, 68],
      'O': [249, 115, 22],
      'Y': [250, 204, 21],
      'G': [34, 197, 94],
      'B': [59, 130, 246],
      'P': [168, 85, 247],
      'W': [255, 255, 255],
    },
  };

  const ART_MAPS_16 = {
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
      '.YYYYYYYYYYYYYY.',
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

  const ART_MAPS_8 = {
    robot: [
      '...SS...',
      '..DDDD..',
      '.DBYYBD.',
      '.DBYYBD.',
      '..DDDD..',
      '.DBRGBD.',
      '..B..B..',
      '..D..D..',
    ],
    rocket: [
      '...RR...',
      '..RRRR..',
      '..WWWW..',
      '..WCCW..',
      '.RWWWWR.',
      'RRWWWWWR',
      '..OYYO..',
      '...OO...',
    ],
    heart: [
      '.RR..RR.',
      'RWWRRRRR',
      'OOOOOOOO',
      'YYYYYYYY',
      '.GGGGGG.',
      '..BBBB..',
      '...PP...',
      '........',
    ],
  };

  const DETECTIVE_TARGETS = {
    robot: {
      chars: ['Y'],
      minRow: 1,
      label: 'რობოტის ყვითელ თვალს',
      hint: 'დააკვირდი რობოტის სახეს — ეძებე ყვითელი კვადრატები!',
    },
    rocket: {
      chars: ['O', 'Y'],
      minRow: 5,
      label: 'რაკეტის ცეცხლს (ნარინჯისფერ/ყვითელ პიქსელს)',
      hint: 'ჩამოდი რაკეტის ქვედა მხარეს — იპოვე ცეცხლის ფერები!',
    },
    heart: {
      chars: ['W'],
      minRow: 0,
      label: 'გულზე თეთრ ბზინვარებას',
      hint: 'შეხედე გულის ზედა მარცხენა ნაწილს — იქ თეთრი კვადრატები ბზინავს!',
    },
  };

  const ZOOM_LEVELS = [1, 2, 4, 8, 16];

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
  const detectiveStatusBadge = document.getElementById('detectiveStatusBadge');
  const resolutionNote = document.getElementById('resolutionNote');
  const res8Btn = document.getElementById('res8Btn');
  const res16Btn = document.getElementById('res16Btn');
  const artSwitchBtns = Array.from(document.querySelectorAll('.picture-switcher .chip-btn'));

  let currentArtKey = saved && saved.artKey && ART_MAPS_16[saved.artKey] ? saved.artKey : 'robot';
  let gridDim = saved && saved.gridDim === 8 ? 8 : 16;
  let seenResolutions = new Set(
    saved && Array.isArray(saved.seenResolutions) ? saved.seenResolutions : [gridDim]
  );
  let detectiveSolved = Boolean(saved && saved.detectiveSolved) || completedLevels.has(1);
  let zoomIndex = 0;
  let focusX = gridDim / 2;
  let focusY = gridDim / 2;

  function getActiveArtMap() {
    return gridDim === 8 ? ART_MAPS_8[currentArtKey] : ART_MAPS_16[currentArtKey];
  }

  function getArtCharAt(px, py) {
    const map = getActiveArtMap();
    const cy = Math.max(0, Math.min(gridDim - 1, py));
    const cx = Math.max(0, Math.min(gridDim - 1, px));
    return map[cy][cx];
  }

  function getArtColorAt(px, py) {
    const pal = ART_PALETTES[currentArtKey];
    const ch = getArtCharAt(px, py);
    return pal[ch] || [255, 255, 255];
  }

  function syncDetectiveUI() {
    const target = DETECTIVE_TARGETS[currentArtKey];
    if (detectiveSolved) {
      zoomDiscoveryBox.classList.add('completed');
      detectiveStatusBadge.textContent = 'შესრულებულია ✓';
      zoomDiscoveryStatus.innerHTML =
        '🎉 <strong>ბრავო, დეტექტივო!</strong> შენ იპოვე სამიზნე პიქსელი და აღმოაჩინე პიქსელების ბადე!';
    } else {
      zoomDiscoveryBox.classList.remove('completed');
      detectiveStatusBadge.textContent = 'მიმდინარეობს';
      zoomDiscoveryStatus.innerHTML =
        `1) გაადიდე სურათი მინიმუმ <strong>4×</strong>-მდე.<br />2) იპოვე და დააჭირე <strong id="detectiveTargetText">${target.label}</strong>!`;
    }
  }

  function syncResolutionUI() {
    res8Btn.classList.toggle('active', gridDim === 8);
    res16Btn.classList.toggle('active', gridDim === 16);
    if (gridDim === 8) {
      resolutionNote.textContent =
        '🧱 8×8 ბადეში სულ 64 დიდი პიქსელია — კვადრატები დიდია და სურათი უფრო უხეშად ჩანს!';
    } else {
      resolutionNote.textContent =
        '✨ 16×16 ბადეში 256 პატარა პიქსელია — მეტი პიქსელი სურათს ბევრად მკაფიოს ხდის!';
    }
  }

  function renderZoomCanvas() {
    const size = zoomCanvas.width; // 384
    const zoom = ZOOM_LEVELS[zoomIndex];

    const visibleMap16 = [16, 10, 6, 4, 2.5];
    const visibleMap8 = [8, 6, 4, 3, 2];
    const viewCells = gridDim === 8 ? visibleMap8[zoomIndex] : visibleMap16[zoomIndex];
    const cellSize = size / viewCells;

    const half = viewCells / 2;
    const startX = Math.max(0, Math.min(gridDim - viewCells, focusX - half));
    const startY = Math.max(0, Math.min(gridDim - viewCells, focusY - half));

    zoomCtx.clearRect(0, 0, size, size);

    for (let y = 0; y < gridDim; y++) {
      for (let x = 0; x < gridDim; x++) {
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
        const showGrid = zoomIndex >= 2 || gridDim === 8;
        const pad = showGrid ? 0 : 0.4;
        zoomCtx.fillRect(drawX, drawY, cellSize + pad, cellSize + pad);

        if (showGrid) {
          zoomCtx.strokeStyle =
            zoomIndex >= 3 ? 'rgba(15, 23, 42, 0.36)' : 'rgba(15, 23, 42, 0.2)';
          zoomCtx.lineWidth = zoomIndex >= 3 ? 2 : 1;
          zoomCtx.strokeRect(drawX, drawY, cellSize, cellSize);
        }
      }
    }

    zoomLevelText.textContent = `${zoom}×`;
    zoomOutBtn.disabled = zoomIndex === 0;
    zoomInBtn.disabled = zoomIndex === ZOOM_LEVELS.length - 1;
    zoomViewport.classList.toggle('max-zoom', zoomIndex === ZOOM_LEVELS.length - 1);

    if (zoomIndex < 2) {
      zoomHintPill.textContent = '👆 დააჭირე სურათს გასადიდებლად (4×+)!';
    } else if (!detectiveSolved) {
      zoomHintPill.textContent = `🕵️ ახლა დააჭირე: ${DETECTIVE_TARGETS[currentArtKey].label}!`;
    } else {
      zoomHintPill.textContent = '🎨 შეეხე ნებისმიერ პიქსელს RGB ფერის სანახავად!';
    }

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
    if (px < 0 || px >= gridDim || py < 0 || py >= gridDim) return null;

    const [r, g, b] = getArtColorAt(px, py);
    const ch = getArtCharAt(px, py);
    inspectorSwatch.style.background = `rgb(${r}, ${g}, ${b})`;
    inspectorText.innerHTML = `პიქსელი (${px + 1}, ${py + 1}) — ფერი: <strong>RGB(${r}, ${g}, ${b})</strong>`;
    return { px, py, ch };
  }

  function checkDetectiveHit(hit) {
    if (!hit || zoomIndex < 2 || detectiveSolved) return false;
    const target = DETECTIVE_TARGETS[currentArtKey];
    const scaledMinRow = gridDim === 8 ? Math.floor(target.minRow / 2) : target.minRow;
    const matched = target.chars.includes(hit.ch) && hit.py >= scaledMinRow;
    if (matched) {
      detectiveSolved = true;
      syncDetectiveUI();
      renderZoomCanvas();
      unlockBadge('detective');
      markStepDone(1);
      sayMascot(`ბრავო, ${nameOrFriend()}! შენ ნამდვილი პიქსელების დეტექტივი ხარ! გადადი მე-2 ტურზე!`, true);
      return true;
    } else {
      sayMascot(`${target.hint}`);
    }
    return false;
  }

  zoomViewport.addEventListener('click', (e) => {
    const hit = inspectCanvasAtEvent(e.clientX, e.clientY);
    const foundNow = checkDetectiveHit(hit);

    if (hit && zoomIndex < ZOOM_LEVELS.length - 1) {
      focusX = hit.px + 0.5;
      focusY = hit.py + 0.5;
    }

    if (!foundNow && zoomIndex < ZOOM_LEVELS.length - 1) {
      zoomIndex++;
      window.PixelAudio.zoom(zoomIndex);
      renderZoomCanvas();
    } else if (!foundNow) {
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
    focusX = gridDim / 2;
    focusY = gridDim / 2;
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
      focusX = gridDim / 2;
      focusY = gridDim / 2;
      window.PixelAudio.click();
      syncDetectiveUI();
      renderZoomCanvas();
      persistAll();
    });
  });

  function setResolution(newDim) {
    if (gridDim === newDim) return;
    gridDim = newDim;
    seenResolutions.add(newDim);
    focusX = gridDim / 2;
    focusY = gridDim / 2;
    syncResolutionUI();
    renderZoomCanvas();
    window.PixelAudio.click();
    if (seenResolutions.has(8) && seenResolutions.has(16)) {
      unlockBadge('hd');
    }
    persistAll();
  }

  res8Btn.addEventListener('click', () => setResolution(8));
  res16Btn.addEventListener('click', () => setResolution(16));

  artSwitchBtns.forEach((b) => b.classList.toggle('active', b.dataset.art === currentArtKey));
  syncResolutionUI();
  syncDetectiveUI();
  renderZoomCanvas();

  /* =========================================================
   * TOUR 2: RGB Experiment (Target Color Matching >= 80%)
   * ========================================================= */
  const TARGET_COLORS = [
    { name: 'ნარინჯისფერი', r: 255, g: 135, b: 20 },
    { name: 'იისფერი', r: 165, g: 55, b: 225 },
    { name: 'ფირუზისფერი', r: 30, g: 210, b: 190 },
    { name: 'სალათისფერი', r: 140, g: 230, b: 50 },
    { name: 'ვარდისფერი', r: 245, g: 75, b: 165 },
  ];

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

  const rgbTargetCard = document.getElementById('rgbTargetCard');
  const targetColorName = document.getElementById('targetColorName');
  const targetColorSwatch = document.getElementById('targetColorSwatch');
  const newTargetColorBtn = document.getElementById('newTargetColorBtn');
  const accuracyPercentEl = document.getElementById('accuracyPercent');
  const accuracyBadgeEl = document.getElementById('accuracyBadge');
  const accuracyFillEl = document.getElementById('accuracyFill');

  let targetColorIndex =
    saved && typeof saved.targetColorIndex === 'number'
      ? saved.targetColorIndex % TARGET_COLORS.length
      : 0;

  if (saved && saved.rgbValues) {
    sliderR.value = saved.rgbValues.r ?? 255;
    sliderG.value = saved.rgbValues.g ?? 105;
    sliderB.value = saved.rgbValues.b ?? 180;
  }

  function syncTargetDisplay() {
    const t = TARGET_COLORS[targetColorIndex];
    targetColorName.textContent = t.name;
    targetColorSwatch.style.backgroundColor = `rgb(${t.r}, ${t.g}, ${t.b})`;
  }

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

  function updateRgbView(allowSolve = false) {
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

    // Similarity calculation against target color
    const t = TARGET_COLORS[targetColorIndex];
    const dist = Math.hypot(r - t.r, g - t.g, b - t.b);
    const accuracy = Math.max(0, Math.round((1 - dist / 441.673) * 100));

    accuracyPercentEl.textContent = `${accuracy}%`;
    accuracyFillEl.style.width = `${accuracy}%`;

    if (accuracy >= 80) {
      rgbTargetCard.classList.add('matched');
      accuracyBadgeEl.textContent = '🎉 მიზანი მიღწეულია!';
      if (allowSolve) {
        const wasDone = completedLevels.has(2);
        unlockBadge('rgb');
        markStepDone(2);
        if (!wasDone) {
          sayMascot(
            `შესანიშნავია, ${nameOrFriend()}! ${accuracy}% სიზუსტით მიიღე ${t.name} ფერი! ახლა მე-3 ტურში გადასვლა შეგიძლია!`,
            true
          );
        }
      }
    } else {
      rgbTargetCard.classList.remove('matched');
      accuracyBadgeEl.textContent = accuracy >= 60 ? 'ძალიან ახლოს ხარ!' : 'სცადე სლაიდერები';
    }

    if (allowSolve) {
      persistAll();
    }
  }

  [sliderR, sliderG, sliderB].forEach((slider) => {
    slider.addEventListener('input', () => {
      window.PixelAudio.tick();
      updateRgbView(true);
    });
  });

  document.querySelectorAll('.step-btn[data-channel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const channel = btn.dataset.channel;
      const delta = Number(btn.dataset.delta);
      const map = { r: sliderR, g: sliderG, b: sliderB };
      const target = map[channel];
      if (!target) return;
      target.value = Math.max(0, Math.min(255, Number(target.value) + delta));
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
      window.PixelAudio.click();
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

  newTargetColorBtn.addEventListener('click', () => {
    targetColorIndex = (targetColorIndex + 1) % TARGET_COLORS.length;
    window.PixelAudio.click();
    syncTargetDisplay();
    updateRgbView(true);
    sayMascot(`${nameOrFriend()}, ახალი სამიზნეა: ${TARGET_COLORS[targetColorIndex].name}!`);
  });

  syncTargetDisplay();
  updateRgbView(false);

  /* =========================================================
   * TOUR 3: Pixel Artist (12x12 Grid + Fill + Eyedropper + Undo + Mirror)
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
  const bucketToolBtn = document.getElementById('bucketToolBtn');
  const eyedropperToolBtn = document.getElementById('eyedropperToolBtn');
  const eraseToolBtn = document.getElementById('eraseToolBtn');
  const undoBtn = document.getElementById('undoBtn');
  const mirrorToolBtn = document.getElementById('mirrorToolBtn');
  const clearGridBtn = document.getElementById('clearGridBtn');
  const restartGridBtn = document.getElementById('restartGridBtn');
  const downloadArtBtn = document.getElementById('downloadArtBtn');
  const paintedCountEl = document.getElementById('paintedCount');
  const certArtCanvas = document.getElementById('certArtCanvas');

  let paletteColors = [...DEFAULT_PALETTE];
  let selectedColor = DEFAULT_PALETTE[0].color;
  let selectedColorName = DEFAULT_PALETTE[0].name;
  let activeTool = 'brush'; // 'brush' | 'bucket' | 'eyedropper' | 'erase'
  let mirrorMode = Boolean(saved && saved.mirrorMode);
  let isPointerDrawing = false;
  let cells = [];
  let cellColors =
    saved && Array.isArray(saved.cellColors) && saved.cellColors.length === ARTIST_SIZE * ARTIST_SIZE
      ? [...saved.cellColors]
      : new Array(ARTIST_SIZE * ARTIST_SIZE).fill('');
  let currentTemplateKey = saved && saved.currentTemplateKey ? saved.currentTemplateKey : 'heart';
  let userPaintSteps = saved && typeof saved.userPaintSteps === 'number' ? saved.userPaintSteps : 0;
  let undoStack = [];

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

  function pushUndoSnapshot() {
    undoStack.push(cellColors.slice());
    if (undoStack.length > 40) {
      undoStack.shift();
    }
    undoBtn.disabled = undoStack.length === 0;
  }

  function applyCellColorsToDOM() {
    cells.forEach((c, idx) => {
      c.style.background = cellColors[idx] || '#ffffff';
    });
    updatePaintedCount(false);
    drawCertificateArtPreview();
  }

  function updateToolUI() {
    brushToolBtn.classList.toggle('active', activeTool === 'brush');
    bucketToolBtn.classList.toggle('active', activeTool === 'bucket');
    eyedropperToolBtn.classList.toggle('active', activeTool === 'eyedropper');
    eraseToolBtn.classList.toggle('active', activeTool === 'erase');

    mirrorToolBtn.setAttribute('aria-pressed', String(mirrorMode));
    mirrorToolBtn.textContent = mirrorMode ? '🪞 სარკე: ჩართული' : '🪞 სარკე: არა';

    if (activeTool === 'erase') {
      activeSwatch.style.background = '#ffffff';
      activeToolText.textContent = 'საშლელი (წაშლა)';
    } else if (activeTool === 'bucket') {
      activeSwatch.style.background = selectedColor;
      activeToolText.textContent = `ჩასხმა — ${selectedColorName}`;
    } else if (activeTool === 'eyedropper') {
      activeSwatch.style.background = selectedColor;
      activeToolText.textContent = 'პიპეტი (აიღე ფერი უჯრიდან)';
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
      if (activeTool !== 'erase' && item.color.toLowerCase() === selectedColor.toLowerCase()) {
        btn.classList.add('active');
      }
      btn.addEventListener('click', () => {
        selectedColor = item.color;
        selectedColorName = item.name;
        if (activeTool === 'erase' || activeTool === 'eyedropper') {
          activeTool = 'brush';
        }
        window.PixelAudio.click();
        renderPalette();
        updateToolUI();
      });
      paletteGrid.appendChild(btn);
    });
  }

  function updatePaintedCount(shouldSave = true) {
    const count = cellColors.filter((c) => c !== '').length;
    paintedCountEl.textContent = count;
    const paintSpan = document.getElementById('paintMissionCount');
    if (paintSpan) {
      paintSpan.textContent = Math.min(5, userPaintSteps);
    }
    if (userPaintSteps >= 5) {
      const wasDone = completedLevels.has(3);
      markStepDone(3);
      if (!wasDone) {
        sayMascot(
          `მაგარია, ${nameOrFriend()}! მშვენიერი ნახატია! ფინალური ტური გაიხსნა!`,
          true
        );
      }
    }
    if (shouldSave) {
      persistAll();
    }
  }

  function getMirroredIndex(index) {
    const row = Math.floor(index / ARTIST_SIZE);
    const col = index % ARTIST_SIZE;
    const mirrorCol = ARTIST_SIZE - 1 - col;
    return row * ARTIST_SIZE + mirrorCol;
  }

  function setSingleCell(index, nextColor) {
    if (index < 0 || index >= cells.length) return false;
    if (cellColors[index] === nextColor) return false;
    cellColors[index] = nextColor;
    const cell = cells[index];
    cell.style.background = nextColor || '#ffffff';
    cell.classList.remove('pop');
    void cell.offsetWidth;
    cell.classList.add('pop');
    return true;
  }

  function paintCell(index, withSound = true) {
    const nextColor = activeTool === 'erase' ? '' : selectedColor;
    let changed = setSingleCell(index, nextColor);
    if (mirrorMode) {
      const mIdx = getMirroredIndex(index);
      if (setSingleCell(mIdx, nextColor)) {
        changed = true;
      }
    }
    if (!changed) return;

    if (activeTool !== 'erase') {
      userPaintSteps++;
    }
    if (withSound) {
      if (activeTool === 'erase') window.PixelAudio.erase();
      else window.PixelAudio.paint(index);
    }
    updatePaintedCount(true);
    drawCertificateArtPreview();
  }

  function floodFillFrom(startIndex, fillColor) {
    const targetColor = cellColors[startIndex];
    if (targetColor === fillColor) return 0;

    const queue = [startIndex];
    const visited = new Set([startIndex]);
    let filled = 0;

    while (queue.length > 0) {
      const idx = queue.shift();
      if (cellColors[idx] !== targetColor) continue;

      setSingleCell(idx, fillColor);
      filled++;

      const row = Math.floor(idx / ARTIST_SIZE);
      const col = idx % ARTIST_SIZE;
      const neighbors = [];
      if (row > 0) neighbors.push((row - 1) * ARTIST_SIZE + col);
      if (row < ARTIST_SIZE - 1) neighbors.push((row + 1) * ARTIST_SIZE + col);
      if (col > 0) neighbors.push(row * ARTIST_SIZE + (col - 1));
      if (col < ARTIST_SIZE - 1) neighbors.push(row * ARTIST_SIZE + (col + 1));

      neighbors.forEach((nIdx) => {
        if (!visited.has(nIdx) && cellColors[nIdx] === targetColor) {
          visited.add(nIdx);
          queue.push(nIdx);
        }
      });
    }
    return filled;
  }

  function handleBucketAt(index) {
    pushUndoSnapshot();
    let totalFilled = floodFillFrom(index, selectedColor);
    if (mirrorMode) {
      const mIdx = getMirroredIndex(index);
      totalFilled += floodFillFrom(mIdx, selectedColor);
    }
    if (totalFilled > 0) {
      userPaintSteps += Math.min(5, totalFilled);
      window.PixelAudio.success();
      unlockBadge('artist');
      updatePaintedCount(true);
      drawCertificateArtPreview();
    } else {
      undoStack.pop();
      undoBtn.disabled = undoStack.length === 0;
    }
  }

  function handleEyedropperAt(index) {
    const picked = cellColors[index] || '#ffffff';
    const match = paletteColors.find((p) => p.color.toLowerCase() === picked.toLowerCase());
    selectedColor = picked;
    selectedColorName = match ? match.name : picked;
    activeTool = 'brush';
    window.PixelAudio.click();
    unlockBadge('artist');
    renderPalette();
    updateToolUI();
    showToast(`💉 ფერი აღებულია: ${selectedColorName}`);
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
    const idx = Number(cell.dataset.index);

    if (activeTool === 'bucket') {
      handleBucketAt(idx);
      return;
    }
    if (activeTool === 'eyedropper') {
      handleEyedropperAt(idx);
      return;
    }

    pushUndoSnapshot();
    isPointerDrawing = true;
    paintCell(idx, true);
  });

  pixelGrid.addEventListener('pointermove', (e) => {
    if (!isPointerDrawing) return;
    if (activeTool !== 'brush' && activeTool !== 'erase') return;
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
    activeTool = 'brush';
    window.PixelAudio.click();
    renderPalette();
    updateToolUI();
  });

  bucketToolBtn.addEventListener('click', () => {
    activeTool = 'bucket';
    window.PixelAudio.click();
    renderPalette();
    updateToolUI();
    showToast('🪣 დააჭირე თეთრ არეს მის შესავსებად!');
  });

  eyedropperToolBtn.addEventListener('click', () => {
    activeTool = 'eyedropper';
    window.PixelAudio.click();
    renderPalette();
    updateToolUI();
    showToast('💉 დააჭირე ნებისმიერ უჯრას ფერის ასაღებად!');
  });

  eraseToolBtn.addEventListener('click', () => {
    activeTool = 'erase';
    window.PixelAudio.click();
    renderPalette();
    updateToolUI();
  });

  undoBtn.addEventListener('click', () => {
    if (undoStack.length === 0) return;
    cellColors = undoStack.pop();
    undoBtn.disabled = undoStack.length === 0;
    applyCellColorsToDOM();
    window.PixelAudio.erase();
    persistAll();
  });

  mirrorToolBtn.addEventListener('click', () => {
    mirrorMode = !mirrorMode;
    window.PixelAudio.click();
    updateToolUI();
    if (mirrorMode) {
      unlockBadge('artist');
      showToast('🪞 სარკისებური ხატვა ჩაირთო!');
    }
    persistAll();
  });

  function clearAllCells(recordUndo = true) {
    if (recordUndo) pushUndoSnapshot();
    cellColors.fill('');
    applyCellColorsToDOM();
    persistAll();
  }

  function loadTemplate(key, recordUndo = true) {
    const tpl = TEMPLATES[key];
    if (!tpl) return;
    if (recordUndo) pushUndoSnapshot();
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
      }
    });
    applyCellColorsToDOM();
    persistAll();
  }

  clearGridBtn.addEventListener('click', () => {
    clearAllCells(true);
    window.PixelAudio.clear();
    showToast('🧹 ბადე გასუფთავდა!');
  });

  restartGridBtn.addEventListener('click', () => {
    activeTool = 'brush';
    paletteColors = [...DEFAULT_PALETTE];
    selectedColor = DEFAULT_PALETTE[0].color;
    selectedColorName = DEFAULT_PALETTE[0].name;
    loadTemplate(currentTemplateKey, true);
    renderPalette();
    updateToolUI();
    window.PixelAudio.clear();
    showToast('🔄 ნახატი თავიდან დაიწყო!');
  });

  templateButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.template;
      loadTemplate(key, true);
      window.PixelAudio.success();
      showToast(
        key === 'blank'
          ? '⬜ ცარიელი ბადე მზადაა შენი ნახატისთვის!'
          : '🖍️ შავ-თეთრი ნახატი ჩაიტვირთა! ახლა გააფერადე!'
      );
    });
  });

  sendRgbToArtistBtn.addEventListener('click', () => {
    const r = Number(sliderR.value);
    const g = Number(sliderG.value);
    const b = Number(sliderB.value);
    const customColor = `rgb(${r}, ${g}, ${b})`;
    const customName = `ჩემი RGB (${r},${g},${b})`;

    const existingIdx = paletteColors.findIndex((p) => p.isCustom);
    if (existingIdx >= 0) {
      paletteColors[existingIdx] = { name: customName, color: customColor, isCustom: true };
    } else {
      paletteColors.push({ name: customName, color: customColor, isCustom: true });
    }

    selectedColor = customColor;
    selectedColorName = customName;
    activeTool = 'brush';
    renderPalette();
    updateToolUI();

    if (unlockedLevel >= 3) {
      goToLevel(3, true);
      showToast('🎨 შენი RGB ფერი დაემატა მე-3 ტურის პალიტრას!');
    } else {
      window.PixelAudio.hint();
      showToast('🎨 ფერი დაემატა! ჯერ შეასრულე სამიზნე ფერის მისია (80%+) მე-3 ტურის გასახსნელად!');
    }
  });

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
  if (!saved || !Array.isArray(saved.cellColors)) {
    loadTemplate('heart', false);
  } else {
    templateButtons.forEach((b) => {
      b.classList.toggle('active', b.dataset.template === currentTemplateKey);
    });
    applyCellColorsToDOM();
  }
  renderPalette();
  updateToolUI();

  /* =========================================================
   * TOUR 4: Knowledge Check (Immediate Answer Reveal, 0 pts on wrong)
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
      explain: 'პიქსელი არის ციფრული გამოსახულების უმცირესი ფერადი კვადრატული ელემენტი.',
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
      explain: 'ბევრი სხვადასხვა ფერის პიქსელი ერთად ქმნის მთლიან სურათს.',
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
      explain: 'RGB ნიშნავს წითელს (Red), მწვანეს (Green) და ლურჯს (Blue).',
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
      explain: 'თითოეული RGB ფერის მნიშვნელობა 0-დან 255-მდე იცვლება.',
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
      explain: 'სამივე სინათლის (R=255, G=255, B=255) მაქსიმუმზე შერევით თეთრი ფერი მიიღება.',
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
  let questionAnswered = false;

  function renderQuestion() {
    const q = QUIZ_QUESTIONS[currentQIndex];
    questionAnswered = false;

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
    if (questionAnswered) return;
    questionAnswered = true;
    const q = QUIZ_QUESTIONS[currentQIndex];
    const allButtons = Array.from(quizOptionsEl.children);

    allButtons.forEach((b) => {
      b.disabled = true;
    });

    if (chosenIndex === q.correctIndex) {
      btn.classList.add('correct');
      score += 1;
      quizScoreEl.textContent = score;

      quizFeedbackEl.hidden = false;
      quizFeedbackEl.classList.remove('is-hint');
      quizFeedbackEl.classList.add('is-correct');
      feedbackIcon.textContent = '🎉';
      feedbackTitle.textContent = 'სწორია! (+1 ქულა)';
      feedbackText.textContent = q.successMsg;
      window.PixelAudio.success();
    } else {
      btn.classList.add('wrong');
      if (allButtons[q.correctIndex]) {
        allButtons[q.correctIndex].classList.add('correct');
      }

      quizFeedbackEl.hidden = false;
      quizFeedbackEl.classList.remove('is-correct');
      quizFeedbackEl.classList.add('is-hint');
      feedbackIcon.textContent = '❌';
      feedbackTitle.textContent = `არასწორია (+0 ქულა). სწორი პასუხია: „${q.options[q.correctIndex]}“`;
      feedbackText.textContent = q.explain;
      window.PixelAudio.hint();
    }

    nextQuestionBtn.hidden = false;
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

  function drawCertificateArtPreview() {
    if (!certArtCanvas) return;
    const ctx = certArtCanvas.getContext('2d');
    const px = certArtCanvas.width / ARTIST_SIZE;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, certArtCanvas.width, certArtCanvas.height);

    cellColors.forEach((col, idx) => {
      if (!col) return;
      const x = (idx % ARTIST_SIZE) * px;
      const y = Math.floor(idx / ARTIST_SIZE) * px;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, px, px);
    });
  }

  nextQuestionBtn.addEventListener('click', () => {
    window.PixelAudio.click();
    if (currentQIndex < QUIZ_QUESTIONS.length - 1) {
      currentQIndex++;
      renderQuestion();
    } else {
      markStepDone(4);
      unlockBadge('master');
      if (score === QUIZ_QUESTIONS.length) {
        unlockBadge('perfect');
      }
      quizQuestionView.hidden = true;
      quizResultView.hidden = false;
      finalScoreText.textContent = `${score} / ${QUIZ_QUESTIONS.length}`;
      if (certDateText) certDateText.textContent = getFormattedToday();
      syncStudentName(heroNameInput ? heroNameInput.value : studentName);
      drawCertificateArtPreview();
      resultMessage.textContent =
        'შენ უკვე იცი, რა არის პიქსელი, როგორ მუშაობს RGB ფერები და როგორ იქმნება ციფრული ნახატები!';
      sayMascot(
        `გილოცავ, ${nameOrFriend()}! შენ მოიპოვე სერტიფიკატი და წოდება „პიქსელების ოსტატი“!`,
        true
      );
      launchConfetti();
      window.PixelAudio.fanfare();
    }
  });

  /* =========================================================
   * Certificate Name Sync & PNG Generation
   * ========================================================= */
  const backToArtistBtn = document.getElementById('backToArtistBtn');
  const restartTourBtn = document.getElementById('restartTourBtn');
  const downloadCertBtn = document.getElementById('downloadCertBtn');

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
      giveLevelTip(currentLevel);
      persistAll();
    });
  }

  if (certNameInput) {
    certNameInput.addEventListener('input', (e) => {
      syncStudentName(e.target.value, certNameInput);
      persistAll();
    });
  }

  if (certDateText) {
    certDateText.textContent = getFormattedToday();
  }
  syncStudentName(studentName);
  drawCertificateArtPreview();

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

    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 850);
    bgGrad.addColorStop(0, '#fffef7');
    bgGrad.addColorStop(0.55, '#fef3c7');
    bgGrad.addColorStop(1, '#ffedd5');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 850);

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

    drawPixelTrophy(ctx, 546, 86, 9);

    ctx.textAlign = 'center';

    ctx.fillStyle = '#b45309';
    ctx.font = '700 24px "Noto Sans Georgian", sans-serif';
    ctx.fillText('მე-4 კლასი • მოგზაურობა პიქსელების სამყაროში', 600, 224);

    ctx.fillStyle = '#1e2440';
    ctx.font = '800 56px "Noto Sans Georgian", sans-serif';
    ctx.fillText('სერტიფიკატი', 600, 294);

    ctx.fillStyle = '#78350f';
    ctx.font = '600 26px "Noto Sans Georgian", sans-serif';
    ctx.fillText('გადაეცემა მოსწავლეს', 600, 350);

    ctx.fillStyle = '#1d4ed8';
    ctx.font = '800 48px "Noto Sans Georgian", sans-serif';
    ctx.fillText(studentName, 600, 424, 920);

    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(260, 446);
    ctx.lineTo(940, 446);
    ctx.stroke();

    // Left/Center info + Right framed Student Pixel Art
    ctx.fillStyle = '#334155';
    ctx.font = '600 24px "Noto Sans Georgian", sans-serif';
    ctx.fillText('ოთხივე სასწავლო ტურის წარმატებით გავლისთვის და ენიჭება წოდება:', 520, 504, 720);

    const pillGrad = ctx.createLinearGradient(250, 534, 790, 608);
    pillGrad.addColorStop(0, '#f59e0b');
    pillGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = pillGrad;
    drawRoundedRect(ctx, 250, 534, 540, 74, 37);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Noto Sans Georgian", sans-serif';
    ctx.fillText('★ პიქსელების ოსტატი ★', 520, 583);

    const dateStr = getFormattedToday();
    ctx.fillStyle = '#78350f';
    ctx.font = '700 24px "Noto Sans Georgian", sans-serif';
    ctx.fillText(`ქულა: ${score} / ${QUIZ_QUESTIONS.length}     •     თარიღი: ${dateStr}`, 520, 678);

    ctx.fillStyle = '#92400e';
    ctx.font = '600 20px "Noto Sans Georgian", sans-serif';
    ctx.fillText('პიქსელი • RGB ფერები • 12×12 პიქსელური ხატვა', 520, 722);

    // Draw Student's 12x12 Pixel Art Card on the right
    const artBoxX = 874;
    const artBoxY = 480;
    const artBoxW = 200;
    const artBoxH = 226;
    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, artBoxX, artBoxY, artBoxW, artBoxH, 20);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, artBoxX, artBoxY, artBoxW, artBoxH, 20);
    ctx.stroke();

    const artPad = 22;
    const artSize = 156;
    const artPx = artSize / ARTIST_SIZE;
    const artOriginX = artBoxX + artPad;
    const artOriginY = artBoxY + 18;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(artOriginX, artOriginY, artSize, artSize);

    cellColors.forEach((col, idx) => {
      if (!col) return;
      const x = artOriginX + (idx % ARTIST_SIZE) * artPx;
      const y = artOriginY + Math.floor(idx / ARTIST_SIZE) * artPx;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, artPx, artPx);
    });

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(artOriginX, artOriginY, artSize, artSize);

    ctx.fillStyle = '#92400e';
    ctx.font = '800 18px "Noto Sans Georgian", sans-serif';
    ctx.fillText('ჩემი პიქსელ-არტი', artBoxX + artBoxW / 2, artBoxY + 204);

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
    unlockedBadges.clear();
    renderBadges();

    // Reset Level 1
    detectiveSolved = false;
    zoomIndex = 0;
    gridDim = 16;
    seenResolutions = new Set([16]);
    focusX = 8;
    focusY = 8;
    syncResolutionUI();
    syncDetectiveUI();
    renderZoomCanvas();
    toLevel2Btn.disabled = true;
    level1MissionPill.classList.remove('done');
    level1MissionPill.textContent = '🕵️ მისია: გაადიდე და იპოვე სამიზნე პიქსელი';

    // Reset Level 2
    targetColorIndex = 0;
    sliderR.value = 255;
    sliderG.value = 105;
    sliderB.value = 180;
    syncTargetDisplay();
    updateRgbView(false);
    toLevel3Btn.disabled = true;
    level2MissionPill.classList.remove('done');
    level2MissionPill.textContent = '🎯 მისია: მიიღე სამიზნე ფერი 80%+ სიზუსტით';

    // Reset Level 3
    userPaintSteps = 0;
    undoStack = [];
    undoBtn.disabled = true;
    mirrorMode = false;
    activeTool = 'brush';
    toLevel4Btn.disabled = true;
    level3MissionPill.classList.remove('done');
    level3MissionPill.innerHTML =
      '🎯 მისია: გააფერადე მინიმუმ 5 უჯრა (<span id="paintMissionCount">0</span> / 5)';
    loadTemplate('heart', false);
    updateToolUI();

    // Reset Level 4
    currentQIndex = 0;
    score = 0;
    quizResultView.hidden = true;
    quizQuestionView.hidden = false;
    renderQuestion();

    window.PixelAudio.click();
    persistAll();
    goToLevel(1, true);
    showToast('🚀 ახალი მოგზაურობა დაიწყო! წარმატებები ტურ 1-ში!');
  });

  /* =========================================================
   * Full State Persistence & Initial Sync
   * ========================================================= */
  function persistAll() {
    writeSavedState({
      studentName,
      currentLevel,
      unlockedLevel,
      completedLevels: Array.from(completedLevels),
      unlockedBadges: Array.from(unlockedBadges),
      artKey: currentArtKey,
      gridDim,
      seenResolutions: Array.from(seenResolutions),
      detectiveSolved,
      targetColorIndex,
      rgbValues: {
        r: Number(sliderR.value),
        g: Number(sliderG.value),
        b: Number(sliderB.value),
      },
      cellColors,
      currentTemplateKey,
      userPaintSteps,
      mirrorMode,
    });
  }

  renderQuestion();
  syncLevelUI();
  giveLevelTip(currentLevel);
})();
