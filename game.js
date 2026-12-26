(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const stage = document.getElementById('stageWrap');
  const overlay = document.getElementById('stageOverlay');
  const modeCards = [...document.querySelectorAll('.mode-card')];
  const ui = {
    title: document.getElementById('gameTitle'), kicker: document.getElementById('gameKicker'),
    status: document.getElementById('roundStatus'), score: document.getElementById('scoreValue'),
    streak: document.getElementById('streakValue'), time: document.getElementById('timeValue'),
    progress: document.getElementById('progressBar'), progressText: document.getElementById('progressText'),
    hint: document.getElementById('stageHint'), feedback: document.getElementById('feedback'),
    overlayTitle: document.getElementById('overlayTitle'), overlayText: document.getElementById('overlayText'),
    start: document.getElementById('startButton'), tip: document.getElementById('tipText'),
    best: document.getElementById('bestScore'), bestMode: document.getElementById('bestMode')
  };
  const modes = {
    bounce: {title:'Bounce', kicker:'DRILL 01', tip:'Wait for the dot to kiss the bottom. Trust your eyes.', ready:'Tap the moment the dot hits the bottom.<br>Build your streak. Keep your cool.'},
    spam: {title:'Spam', kicker:'DRILL 02', tip:'No strategy. No mercy. Just keep tapping.', ready:'Mash that button like it owes you money.<br>You have 20 seconds. Go go go.'},
    bar: {title:'Sweet spot', kicker:'DRILL 03', tip:'The target moves after every hit. Stay locked in.', ready:'Stop the moving line inside the thin zone.<br>Looks easy. It is not.'},
    bubbles: {title:'Bubbles', kicker:'DRILL 04', tip:'Pop when the shrinking ring meets the bubble edge.', ready:'Tap a bubble when its ring touches the edge.<br>Four bubbles. One perfect moment each.'}
  };
  let mode = 'bounce', running = false, score = 0, streak = 0, elapsed = 0, lastFrame = 0, feedbackTimer = 0;
  let width = 0, height = 0, dpr = 1, phase = 0, bounceSpeed = 2.5, barX = .16, barDir = 1, barSpeed = .83, zoneX = .66;
  let bubbles = [], bubbleSpawn = 0, best = Number(localStorage.getItem('goodtiming-best') || 0), soundOn = false, audio;
  ui.best.textContent = best;

  function resize() {
    const rect = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);

  function choose(next) {
    if (running) finish(false);
    mode = next;
    modeCards.forEach(card => { const selected = card.dataset.mode === mode; card.classList.toggle('selected', selected); card.setAttribute('aria-selected', String(selected)); });
    const info = modes[mode];
    ui.title.textContent = info.title;
    ui.kicker.innerHTML = `${info.kicker} <span>/</span> ${mode === 'spam' ? 'ENDURANCE' : mode === 'bubbles' ? 'REACTION' : 'PRECISION'}`;
    ui.tip.textContent = info.tip;
    ui.overlayTitle.textContent = 'Find your rhythm.';
    ui.overlayText.innerHTML = info.ready;
    ui.start.innerHTML = 'Start the drill <span>↗</span>';
    ui.status.textContent = 'READY WHEN YOU ARE';
    ui.hint.innerHTML = '<span class="hint-key">CLICK</span> or tap to begin';
    overlay.classList.remove('hidden');
    score = 0; streak = 0; elapsed = 0; bubbles = [];
    updateStats(); draw();
  }
  modeCards.forEach(card => card.addEventListener('click', () => choose(card.dataset.mode)));
  ui.start.addEventListener('click', e => { e.stopPropagation(); start(); });

  function start() {
    running = true; score = 0; streak = 0; elapsed = 0; phase = 0; barX = .12; barDir = 1; zoneX = .62; bubbles = []; bubbleSpawn = .25;
    lastFrame = performance.now();
    overlay.classList.add('hidden');
    ui.status.textContent = 'IN THE ZONE'; ui.hint.innerHTML = '<span class="hint-key">CLICK</span> or tap at the right moment';
    updateStats(); requestAnimationFrame(loop); beep(440);
  }
  function finish(save = true) {
    if (!running) return;
    running = false;
    if (save && score > best) {
      best = score; localStorage.setItem('goodtiming-best', String(best));
      ui.best.textContent = best; ui.bestMode.textContent = modes[mode].title.toUpperCase();
    }
    ui.status.textContent = 'ROUND COMPLETE';
    ui.overlayTitle.textContent = score > 0 ? 'Nicely done.' : 'Good warm-up.';
    ui.overlayText.innerHTML = `You scored <strong style="color:#d5ff68">${score}</strong> points with a <strong style="color:#d5ff68">${streak}</strong> streak.<br>Ready for one more?`;
    ui.start.innerHTML = 'Play again <span>↗</span>';
    ui.hint.innerHTML = '<span class="hint-key">20 SEC</span> round complete';
    overlay.classList.remove('hidden'); draw(); beep(330);
  }
  function loop(now) {
    if (!running) return;
    const dt = Math.min((now - lastFrame) / 1000, .05); lastFrame = now;
    elapsed += dt;
    if (mode === 'bounce') phase += dt * bounceSpeed;
    if (mode === 'bar') {
      barX += barDir * barSpeed * dt;
      if (barX > .94) { barX = .94; barDir = -1; }
      if (barX < .06) { barX = .06; barDir = 1; }
    }
    if (mode === 'bubbles') updateBubbles(dt);
    if (elapsed >= 20) { elapsed = 20; updateStats(); draw(); finish(); return; }
    updateStats(); draw(); requestAnimationFrame(loop);
  }
  function updateStats() {
    ui.score.textContent = String(score).padStart(4, '0');
    ui.streak.textContent = `× ${streak}`;
    ui.time.innerHTML = `${Math.ceil(20 - elapsed)}<span class="stat-unit">s</span>`;
    ui.progress.style.width = `${Math.min(elapsed / 20 * 100, 100)}%`;
    ui.progressText.textContent = `${Math.floor(elapsed)} / 20`;
  }
  function showFeedback(text, good) {
    clearTimeout(feedbackTimer);
    ui.feedback.textContent = text; ui.feedback.className = `feedback show ${good ? 'good' : 'bad'}`;
    feedbackTimer = setTimeout(() => ui.feedback.classList.remove('show'), 650);
    if (good) beep(600); else beep(180);
  }
  function reward(points, text) { score += points; streak++; showFeedback(text || `+${points}`, true); updateStats(); }
  function miss(text = 'TOO SOON') { streak = 0; showFeedback(text, false); updateStats(); }

  function activate(event) {
    if (!running) { if (overlay.classList.contains('hidden')) return; start(); return; }
    const rect = canvas.getBoundingClientRect();
    const x = event ? (event.clientX - rect.left) : width / 2;
    const y = event ? (event.clientY - rect.top) : height / 2;
    if (mode === 'bounce') {
      const a = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const distance = Math.min(a, Math.PI * 2 - a);
      if (distance < .18) reward(Math.max(20, Math.round(120 * (1 - distance / .18))), distance < .06 ? 'PERFECT!' : 'NICE!');
      else miss(distance < .8 ? 'TOO SOON' : 'MISSED');
    } else if (mode === 'spam') {
      score += 10 + Math.min(streak, 20); streak++; showFeedback(`+${10 + Math.min(streak - 1, 20)}`, true); updateStats();
    } else if (mode === 'bar') {
      const accuracy = Math.abs(barX - zoneX);
      if (accuracy < .045) {
        reward(Math.max(25, Math.round(120 * (1 - accuracy / .045))), accuracy < .015 ? 'BULLSEYE!' : 'NICE!');
        zoneX = .12 + Math.random() * .76;
      } else miss(accuracy < .12 ? 'CLOSE!' : 'MISSED');
    } else if (mode === 'bubbles') {
      const target = bubbles.find(b => Math.hypot(x - b.x, y - b.y) < b.r + 13);
      if (!target) { miss('MISSED'); return; }
      const accuracy = Math.abs(target.ring - target.r);
      if (accuracy < 8) {
        reward(Math.max(30, Math.round(140 * (1 - accuracy / 8))), accuracy < 3 ? 'PERFECT POP!' : 'POP!');
        bubbles = bubbles.filter(b => b !== target);
      } else miss(target.ring > target.r + 8 ? 'TOO SOON' : 'TOO LATE');
    }
  }
  stage.addEventListener('pointerdown', e => { if (e.target === ui.start || ui.start.contains(e.target)) return; e.preventDefault(); activate(e); });
  window.addEventListener('keydown', e => {
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); activate(null); }
  });

  function updateBubbles(dt) {
    bubbleSpawn -= dt;
    if (bubbleSpawn <= 0 && bubbles.length < 4) {
      const r = Math.min(24, Math.max(18, width * .035));
      const pad = r + 30;
      let x = pad + Math.random() * Math.max(1, width - pad * 2), y = pad + Math.random() * Math.max(1, height - pad * 2);
      for (let tries = 0; tries < 8 && bubbles.some(b => Math.hypot(b.x-x,b.y-y)<b.r*2.8); tries++) { x = pad + Math.random() * Math.max(1, width - pad * 2); y = pad + Math.random() * Math.max(1, height - pad * 2); }
      bubbles.push({x,y,r,ring:r+48,life:1.6}); bubbleSpawn = .72 + Math.random() * .48;
    }
    bubbles.forEach(b => { b.life -= dt; b.ring = b.r + 48 * Math.max(0, b.life / 1.6); });
    const gone = bubbles.filter(b => b.life <= 0);
    if (gone.length) { bubbles = bubbles.filter(b => b.life > 0); for (const b of gone) { streak = 0; showFeedback('MISSED', false); } updateStats(); }
  }

  function draw() {
    if (!ctx || !width || !height) return;
    ctx.clearRect(0,0,width,height);
    if (mode === 'bounce') drawBounce();
    if (mode === 'spam') drawSpam();
    if (mode === 'bar') drawBar();
    if (mode === 'bubbles') drawBubbles();
  }
  function drawBounce() {
    const cx = width/2, cy = height/2, r = Math.min(height*.36, width*.23, 112);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.strokeStyle='#55545d'; ctx.lineWidth=2; ctx.stroke();
    // Progress fills the circle upward as clean catches accumulate.
    const fill = Math.min(score / 900, .94);
    if (fill > 0) {
      const fh = r*2*fill;
      ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,r-1,0,Math.PI*2); ctx.clip();
      const gradient=ctx.createLinearGradient(0,cy+r,0,cy-r); gradient.addColorStop(0,'rgba(213,255,104,.30)'); gradient.addColorStop(1,'rgba(213,255,104,.04)');
      ctx.fillStyle=gradient;ctx.fillRect(cx-r,cy+r-fh,r*2,fh);ctx.restore();
      ctx.beginPath();ctx.arc(cx,cy,r+7,-Math.PI/2,-Math.PI/2+Math.PI*2*fill);ctx.strokeStyle='#d5ff6880';ctx.lineWidth=2;ctx.stroke();
    }
    const a = phase % (Math.PI*2), dotY = cy + Math.cos(a)*(r*.75);
    ctx.beginPath();ctx.moveTo(cx-r*.65,cy+r*.75);ctx.lineTo(cx+r*.65,cy+r*.75);ctx.strokeStyle='#77767f';ctx.lineWidth=1;ctx.setLineDash([3,5]);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(cx,dotY,7,0,Math.PI*2);ctx.fillStyle='#d5ff68';ctx.shadowColor='#d5ff68';ctx.shadowBlur=17;ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#97969e';ctx.font='9px DM Mono, monospace';ctx.textAlign='center';ctx.fillText('CATCH THE BOTTOM',cx,cy+r+29);
    ctx.restore();
  }
  function drawSpam() {
    const cx=width/2,cy=height/2;
    const pulse=running ? 1+Math.sin(performance.now()/150)*.035 : 1;
    ctx.save();
    for(let i=3;i>=1;i--){ctx.beginPath();ctx.arc(cx,cy,Math.min(84, height*.26)*pulse+i*22,0,Math.PI*2);ctx.strokeStyle=`rgba(255,110,157,${.10+i*.025})`;ctx.lineWidth=1;ctx.stroke();}
    ctx.beginPath();ctx.arc(cx,cy,Math.min(84,height*.26)*pulse,0,Math.PI*2);ctx.fillStyle='#ff6e9d';ctx.shadowColor='#ff6e9d';ctx.shadowBlur=30;ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#21151b';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 44px Space Grotesk, sans-serif';ctx.fillText('✳',cx,cy-1);
    ctx.fillStyle='#aaa9b1';ctx.font='9px DM Mono, monospace';ctx.textBaseline='alphabetic';ctx.fillText('TAP ANYWHERE. AS FAST AS YOU CAN.',cx,Math.min(height-27,cy+130));ctx.restore();
  }
  function drawBar() {
    const left=width*.12,right=width*.88,y=height/2,len=right-left;
    ctx.save();ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.strokeStyle='#424149';ctx.lineWidth=5;ctx.stroke();
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+len*zoneX,y);ctx.strokeStyle='#d5ff6820';ctx.lineWidth=5;ctx.stroke();
    ctx.fillStyle='#d5ff68';ctx.fillRect(left+len*(zoneX-.035),y-18,len*.07,36);
    ctx.fillStyle='#fff';ctx.globalAlpha=.8;ctx.fillRect(left+len*(zoneX-.035),y-18,2,36);ctx.fillRect(left+len*(zoneX+.035)-2,y-18,2,36);ctx.globalAlpha=1;
    ctx.beginPath();ctx.moveTo(left+len*barX,y-31);ctx.lineTo(left+len*barX,y+31);ctx.strokeStyle='#ff6e9d';ctx.lineWidth=3;ctx.shadowColor='#ff6e9d';ctx.shadowBlur=14;ctx.stroke();ctx.shadowBlur=0;
    ctx.beginPath();ctx.arc(left+len*barX,y,5,0,Math.PI*2);ctx.fillStyle='#ffe0ea';ctx.fill();
    ctx.fillStyle='#9897a0';ctx.font='9px DM Mono, monospace';ctx.textAlign='center';ctx.fillText('STOP THE LINE IN THE ZONE',width/2,y+66);ctx.restore();
  }
  function drawBubbles() {
    ctx.save();
    if (!bubbles.length) { ctx.fillStyle='#86858e';ctx.font='9px DM Mono, monospace';ctx.textAlign='center';ctx.fillText('WATCH FOR THE RING',width/2,height/2); }
    bubbles.forEach(b=>{
      const urgency=Math.max(0,1-b.life/1.6);
      ctx.beginPath();ctx.arc(b.x,b.y,b.ring,0,Math.PI*2);ctx.strokeStyle=`rgba(170,139,255,${.48+urgency*.45})`;ctx.lineWidth=2;ctx.shadowColor='#aa8bff';ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;
      ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fillStyle='rgba(170,139,255,.16)';ctx.fill();ctx.strokeStyle='#c5b2ff';ctx.lineWidth=1.5;ctx.stroke();
      const g=ctx.createRadialGradient(b.x-b.r*.3,b.y-b.r*.35,1,b.x,b.y,b.r);g.addColorStop(0,'rgba(255,255,255,.27)');g.addColorStop(1,'rgba(170,139,255,0)');ctx.beginPath();ctx.arc(b.x,b.y,b.r-2,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    });
    ctx.restore();
  }
  function beep(freq) {
    if (!soundOn) return;
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); const osc=audio.createOscillator(), gain=audio.createGain(); osc.frequency.value=freq; osc.type='sine'; gain.gain.setValueAtTime(.045,audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.09); osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.1); } catch(_) {}
  }
  const soundToggle=document.getElementById('soundToggle');
  soundToggle.addEventListener('click',()=>{soundOn=!soundOn;soundToggle.querySelector('.sound-label').textContent=soundOn?'SOUND ON':'SOUND OFF';soundToggle.setAttribute('aria-pressed',String(soundOn));if(soundOn)beep(520);});
  choose(mode);
})();
