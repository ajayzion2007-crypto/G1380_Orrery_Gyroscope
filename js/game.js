/* ============================================================
   G1380 - ORRERY GYROSCOPE | Brass Celestial Strategy
   ============================================================ */

(function () {
  'use strict';

  const GAME_ID = 'G1380';
  const W = 960;
  const H = 580;
  const CX = W / 2;
  const CY = H / 2;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const audio = new window.GameHub.GameAudio();

  const hudLevel = document.getElementById('hudLevel');
  const hudStability = document.getElementById('hudStability');
  const noiseFill = document.getElementById('noiseFill');
  const hudSentry = document.getElementById('hudSentry');
  const hudTimer = document.getElementById('hudTimer');
  const hudScore = document.getElementById('hudScore');

  const menuOverlay = document.getElementById('menuOverlay');
  const instrOverlay = document.getElementById('instrOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const endOverlay = document.getElementById('endOverlay');
  const endTitle = document.getElementById('endTitle');
  const endMessage = document.getElementById('endMessage');
  const endScore = document.getElementById('endScore');
  const endBest = document.getElementById('endBest');
  const nextLevelBtn = document.getElementById('nextLevelBtn');

  window.GameHub.bindSoundButton(document.getElementById('soundBtn'), audio);

  const LEVELS = [
    { time: 95, gyros: 2, sentries: 1, joltInterval: 9, retrogradeCount: 1 },
    { time: 105, gyros: 3, sentries: 2, joltInterval: 7.5, retrogradeCount: 1 },
    { time: 115, gyros: 4, sentries: 2, joltInterval: 6.2, retrogradeCount: 2 },
    { time: 125, gyros: 4, sentries: 3, joltInterval: 5.0, retrogradeCount: 2 }
  ];

  const state = {
    mode: 'menu',
    levelIdx: 0,
    score: 0,
    timeLeft: 95,
    noise: 0,
    selectedIdx: 0,
    holdTimer: 0,
    joltTimer: 7,
    joltFlash: 0,
    gyros: [],
    arms: [],
    sentries: [],
    ripples: [],
    stars: [],
    keys: {}
  };

  // Pre-generate starfield
  for (let i = 0; i < 90; i++) {
    state.stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.6 + 0.4,
      a: 0.3 + Math.random() * 0.6
    });
  }

  function loadLevel(idx, keepScore = false) {
    state.levelIdx = idx;
    if (!keepScore) state.score = 0;
    window.GameHub.GameStorage.recordPlayed(GAME_ID);
    window.GameHub.GameStorage.setProgress(GAME_ID, idx + 1, LEVELS.length);
    const cfg = LEVELS[idx];
    state.ripples = [];
    state.timeLeft = cfg.time;
    state.noise = 0;
    state.selectedIdx = 0;
    state.holdTimer = 0;
    state.joltTimer = cfg.joltInterval;
    state.joltFlash = 0;

    // Position gyroscopes in outer celestial ring
    state.gyros = [];
    for (let i = 0; i < cfg.gyros; i++) {
      const angle = (i * Math.PI * 2) / cfg.gyros - Math.PI / 4;
      const dist = 190;
      const initTilt = (i % 2 === 0 ? 1 : -1) * (14 + Math.random() * 10);
      state.gyros.push({
        id: i + 1,
        x: CX + Math.cos(angle) * dist,
        y: CY + Math.sin(angle) * dist,
        orbitAngle: angle,
        tilt: initTilt, // target is 0 (-5 to +5 is stable)
        spin: 0,
        spinSpeed: (i % 2 === 0 ? 1 : -1) * (1.2 + i * 0.2),
        locked: false
      });
    }

    // Planetary arms (forward & retrograde)
    state.arms = [];
    const totalArms = cfg.gyros + 1;
    for (let i = 0; i < totalArms; i++) {
      const isRetro = i < cfg.retrogradeCount;
      state.arms.push({
        angle: (i * Math.PI * 2) / totalArms,
        length: 225,
        speed: isRetro ? -(0.65 + idx * 0.12) : (0.45 + idx * 0.08),
        retrograde: isRetro
      });
    }

    // Sentries patrolling the central walkway (y = CY +/- 30, x from CX-180 to CX+180)
    state.sentries = [];
    for (let i = 0; i < cfg.sentries; i++) {
      state.sentries.push({
        x: CX - 140 + i * 130,
        y: CY + (i % 2 === 0 ? -14 : 14),
        dir: i % 2 === 0 ? 1 : -1,
        speed: 55 + idx * 12,
        hearingRadius: 155
      });
    }

    updateHUD();
  }

  function isRetrogradeNearGyro(gyro) {
    return state.arms.some(arm => {
      if (!arm.retrograde) return false;
      const diff = Math.atan2(Math.sin(arm.angle - gyro.orbitAngle), Math.cos(arm.angle - gyro.orbitAngle));
      return Math.abs(diff) < 0.42;
    });
  }

  function isSentryNearGyro(gyro) {
    return state.sentries.some(s => Math.hypot(s.x - gyro.x, s.y - gyro.y) < s.hearingRadius);
  }

  function addNoiseForAction(gyro, baseAmount) {
    let mult = 1;
    if (isRetrogradeNearGyro(gyro)) mult += 1.6;
    if (isSentryNearGyro(gyro)) mult += 1.2;
    state.noise = Math.min(100, state.noise + baseAmount * mult);
    if (state.ripples.length < 10 && Math.random() < 0.45) {
      state.ripples.push({ x: gyro.x, y: gyro.y, r: 22, life: 0.65, danger: mult > 1.8 });
    }
    if (mult > 1.8) audio.alert();
  }

  function applyStabilization() {
    if (state.mode !== 'playing') return;
    const g = state.gyros[state.selectedIdx];
    if (!g) return;
    g.tilt *= 0.45;
    if (Math.abs(g.tilt) < 2) g.tilt = 0;
    addNoiseForAction(g, 11);
    audio.click();
    state.score += 15;
  }

  function updateHUD() {
    const stableCount = state.gyros.filter(g => Math.abs(g.tilt) <= 5).length;
    hudLevel.textContent = `${state.levelIdx + 1} / ${LEVELS.length}`;
    hudStability.textContent = `${stableCount} / ${state.gyros.length}`;
    noiseFill.style.width = `${Math.round(state.noise)}%`;
    hudSentry.textContent = state.noise > 75 ? 'DANGER!' : state.noise > 40 ? 'SUSPICIOUS' : 'CALM';
    hudSentry.style.color = state.noise > 75 ? '#f43f5e' : state.noise > 40 ? '#fbbf24' : '#34d399';
    hudTimer.textContent = window.GameHub.formatTime(state.timeLeft);
    hudScore.textContent = state.score;
  }

  function completeLevel() {
    state.score += Math.round(state.timeLeft * 6) + Math.round((100 - state.noise) * 3);
    window.GameHub.GameStorage.setHighScore(GAME_ID, state.score);
    audio.victory();
    state.mode = 'victory';

    if (state.levelIdx >= LEVELS.length - 1) {
      endTitle.textContent = 'CELESTIAL MASTER';
      endMessage.textContent = 'All brass orrery networks stabilized without waking the sentries!';
      nextLevelBtn.style.display = 'none';
    } else {
      endTitle.textContent = `OBSERVATORY ${state.levelIdx + 1} ALIGNED`;
      endMessage.textContent = 'Platforms balanced! Ready for deeper retrograde configurations.';
      nextLevelBtn.style.display = 'inline-flex';
    }

    endScore.textContent = state.score;
    endBest.textContent = window.GameHub.GameStorage.getHighScore(GAME_ID);
    endOverlay.classList.remove('hidden');
  }

  function triggerGameOver(reason) {
    state.mode = 'gameover';
    window.GameHub.GameStorage.setHighScore(GAME_ID, state.score);
    audio.fail();
    endTitle.textContent = 'SENTRY ALERT';
    endMessage.textContent = reason;
    nextLevelBtn.style.display = 'none';
    endScore.textContent = state.score;
    endBest.textContent = window.GameHub.GameStorage.getHighScore(GAME_ID);
    endOverlay.classList.remove('hidden');
  }

  function update(dt) {
    if (state.mode !== 'playing') return;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      triggerGameOver('Time expired before all platforms were stabilized.');
      return;
    }

    // Natural noise decay
    state.noise = Math.max(0, state.noise - dt * 10.5);
    if (state.joltFlash > 0) state.joltFlash = Math.max(0, state.joltFlash - dt * 2);

    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += 140 * dt;
      rp.life -= dt;
      if (rp.life <= 0) state.ripples.splice(i, 1);
    }

    // Rotate planetary arms
    state.arms.forEach(arm => {
      arm.angle += arm.speed * dt;
    });

    // Move sentries along central walkway
    state.sentries.forEach(s => {
      s.x += s.dir * s.speed * dt;
      if (s.x > CX + 175) { s.x = CX + 175; s.dir = -1; }
      if (s.x < CX - 175) { s.x = CX - 175; s.dir = 1; }
    });

    // Manual gyroscope arm adjustment via Arrow keys
    const sel = state.gyros[state.selectedIdx];
    if (sel) {
      let adj = 0;
      if (state.keys['ArrowLeft'] || state.keys['KeyA']) adj -= 1;
      if (state.keys['ArrowRight'] || state.keys['KeyD']) adj += 1;
      if (adj !== 0) {
        sel.tilt = Math.max(-32, Math.min(32, sel.tilt + adj * 28 * dt));
        addNoiseForAction(sel, 18 * dt);
      }
    }

    // Periodic external jolts
    state.joltTimer -= dt;
    if (state.joltTimer <= 0) {
      state.joltTimer = LEVELS[state.levelIdx].joltInterval;
      state.joltFlash = 1;
      audio.alert();
      state.gyros.forEach(g => {
        const kick = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 8);
        g.tilt = Math.max(-32, Math.min(32, g.tilt + kick));
      });
    }

    // Spin gyros visually & check stability
    let allStable = true;
    state.gyros.forEach(g => {
      g.spin += g.spinSpeed * dt;
      if (Math.abs(g.tilt) > 5) allStable = false;
    });

    if (allStable) {
      state.holdTimer += dt;
      if (state.holdTimer >= 2.0) {
        completeLevel();
        return;
      }
    } else {
      state.holdTimer = Math.max(0, state.holdTimer - dt * 1.5);
    }

    if (state.noise >= 100) {
      triggerGameOver('Too much mechanical noise! The sentries woke up.');
      return;
    }

    updateHUD();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Deep celestial observatory background
    const bg = ctx.createRadialGradient(CX, CY, 40, CX, CY, 480);
    bg.addColorStop(0, '#1e1b38');
    bg.addColorStop(0.65, '#0d1024');
    bg.addColorStop(1, '#050712');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Stars
    state.stars.forEach(st => {
      ctx.fillStyle = `rgba(255, 244, 214, ${st.a})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Jolt flash
    if (state.joltFlash > 0) {
      ctx.fillStyle = `rgba(245, 158, 11, ${state.joltFlash * 0.16})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Brass orrery rings
    [95, 190, 245].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 1 ? 'rgba(245, 158, 11, 0.5)' : 'rgba(217, 119, 6, 0.25)';
      ctx.lineWidth = idx === 1 ? 3 : 1.5;
      ctx.stroke();
    });

    // Central walkway
    ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(CX - 200, CY - 28, 400, 56);
    ctx.strokeRect(CX - 200, CY - 28, 400, 56);

    // Planetary arms
    state.arms.forEach(arm => {
      const ex = CX + Math.cos(arm.angle) * arm.length;
      const ey = CY + Math.sin(arm.angle) * arm.length;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = arm.retrograde ? 'rgba(244, 63, 94, 0.78)' : 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = arm.retrograde ? 4 : 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, ey, arm.retrograde ? 11 : 8, 0, Math.PI * 2);
      ctx.fillStyle = arm.retrograde ? '#f43f5e' : '#fbbf24';
      ctx.fill();
      ctx.restore();
    });

    // Central sun hub
    ctx.beginPath();
    ctx.arc(CX, CY, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sentries
    state.sentries.forEach(s => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.hearingRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.14)';
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(s.x, s.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#e11d48';
      ctx.fill();
      ctx.strokeStyle = '#ffe4e6';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SENTRY', s.x, s.y - 17);
      ctx.restore();
    });

    // Gyroscopes & Tilting Platforms
    state.gyros.forEach((g, idx) => {
      const selected = idx === state.selectedIdx;
      const stable = Math.abs(g.tilt) <= 5;
      const retroDanger = isRetrogradeNearGyro(g);

      ctx.save();
      ctx.translate(g.x, g.y);

      // Selection halo
      if (selected) {
        ctx.beginPath();
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Outer brass ring
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 27, 56, 0.85)';
      ctx.fill();
      ctx.strokeStyle = retroDanger ? '#f43f5e' : stable ? '#10b981' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Level equilibrium reference ticks
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(-28, 0);
      ctx.moveTo(28, 0);
      ctx.lineTo(34, 0);
      ctx.stroke();

      // Tilting platform bar
      ctx.save();
      ctx.rotate((g.tilt * Math.PI) / 180);
      ctx.fillStyle = stable ? '#34d399' : '#fbbf24';
      ctx.fillRect(-28, -4, 56, 8);
      ctx.restore();

      // Rotating inner gyroscope ring
      ctx.save();
      ctx.rotate(g.spin);
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`G${g.id} (${g.tilt.toFixed(0)}°)`, 0, -48);
      ctx.restore();
    });

    // Sound-wave ripples
    state.ripples.forEach(rp => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.danger ? `rgba(244, 63, 94, ${rp.life})` : `rgba(251, 191, 36, ${rp.life * 0.7})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });

    if (state.joltTimer > 0 && state.joltTimer <= 2.2) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`COSMIC JOLT IN ${state.joltTimer.toFixed(1)}s`, CX, H - 18);
    }

    const activeG = state.gyros[state.selectedIdx];
    if (activeG) {
      ctx.fillStyle = '#00f0ff';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SELECTED: G${activeG.id} (TILT ${activeG.tilt.toFixed(1)}°)`, CX, H - 36);
    }

    // Hold-to-win progress bar
    if (state.holdTimer > 0) {
      const pct = Math.min(1, state.holdTimer / 2.0);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.fillRect(CX - 120, 20, 240, 14);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(CX - 120, 20, 240 * pct, 14);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOCKING EQUILIBRIUM...', CX, 50);
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Canvas click to select gyroscope
  canvas.addEventListener('click', e => {
    if (state.mode !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    const my = ((e.clientY - rect.top) / rect.height) * H;
    state.gyros.forEach((g, idx) => {
      if (Math.hypot(mx - g.x, my - g.y) <= 50) {
        state.selectedIdx = idx;
        audio.click();
      }
    });
  });

  window.addEventListener('keydown', e => {
    state.keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      applyStabilization();
    } else if (e.code === 'KeyE' && state.mode === 'playing') {
      state.selectedIdx = (state.selectedIdx + 1) % state.gyros.length;
      audio.click();
    } else if (e.code === 'KeyQ' && state.mode === 'playing') {
      state.selectedIdx = (state.selectedIdx - 1 + state.gyros.length) % state.gyros.length;
      audio.click();
    } else if (state.mode === 'playing' && e.code.startsWith('Digit')) {
      const n = parseInt(e.code.replace('Digit', ''), 10) - 1;
      if (n >= 0 && n < state.gyros.length) {
        state.selectedIdx = n;
        audio.click();
      }
    }
  });

  window.addEventListener('keyup', e => {
    state.keys[e.code] = false;
  });

  document.getElementById('startBtn').addEventListener('click', () => {
    audio.click();
    menuOverlay.classList.add('hidden');
    window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  loadLevel(0, false);
    state.mode = 'playing';
  });

  document.getElementById('menuInstrBtn').addEventListener('click', () => {
    audio.click();
    instrOverlay.classList.remove('hidden');
  });

  document.getElementById('instructionsBtn').addEventListener('click', () => {
    audio.click();
    if (state.mode === 'playing') state.mode = 'paused';
    instrOverlay.classList.remove('hidden');
  });

  document.getElementById('closeInstrBtn').addEventListener('click', () => {
    audio.click();
    instrOverlay.classList.add('hidden');
    if (menuOverlay.classList.contains('hidden') && pauseOverlay.classList.contains('hidden') && endOverlay.classList.contains('hidden')) {
      state.mode = 'playing';
    }
  });

  document.getElementById('pauseBtn').addEventListener('click', () => {
    if (state.mode === 'playing') {
      audio.click();
      state.mode = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      audio.click();
      pauseOverlay.classList.add('hidden');
      state.mode = 'playing';
    }
  });

  document.getElementById('resumeBtn').addEventListener('click', () => {
    audio.click();
    pauseOverlay.classList.add('hidden');
    state.mode = 'playing';
  });

  document.getElementById('restartBtn').addEventListener('click', () => {
    audio.click();
    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    loadLevel(state.levelIdx, false);
    state.mode = 'playing';
  });

  document.getElementById('pauseRestartBtn').addEventListener('click', () => {
    audio.click();
    pauseOverlay.classList.add('hidden');
    loadLevel(state.levelIdx, false);
    state.mode = 'playing';
  });

  document.getElementById('pauseMenuBtn').addEventListener('click', () => {
    audio.click();
    pauseOverlay.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    state.mode = 'menu';
  });

  nextLevelBtn.addEventListener('click', () => {
    audio.click();
    endOverlay.classList.add('hidden');
    loadLevel(state.levelIdx + 1, true);
    state.mode = 'playing';
  });

  document.getElementById('retryBtn').addEventListener('click', () => {
    audio.click();
    endOverlay.classList.add('hidden');
    window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  loadLevel(0, false);
    state.mode = 'playing';
  });

  const welcomeBestEl = document.getElementById('welcomeBestScore');
  if (welcomeBestEl) {
    welcomeBestEl.textContent = `Best: ${window.GameHub.GameStorage.getHighScore(GAME_ID)}`;
  }

  window.addEventListener('blur', () => {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      pauseOverlay.classList.remove('hidden');
    }
  });

  window.GameHub.initStandaloneShell({
    audio,
    onPlay: () => {
      audio.click();
      menuOverlay.classList.add('hidden');
      pauseOverlay.classList.add('hidden');
      endOverlay.classList.add('hidden');
      window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  loadLevel(0, false);
      state.mode = 'playing';
    },
    onReturnWelcome: () => {
      pauseOverlay.classList.add('hidden');
      endOverlay.classList.add('hidden');
      state.mode = 'menu';
    }
  });

  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  loadLevel(0, false);
  requestAnimationFrame(loop);
})();
