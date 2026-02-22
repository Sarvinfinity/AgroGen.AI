/* agroGen.AI — 3D Digital Twin Simulator */
const GRID = 20;
let terrain = [];
let weeds = [];
let path = [];
let robotStep = 0;
let isPlaying = false;
let playInterval = null;
let compareMode = 'after';
let showLayers = { weeds: true, path: true, crops: true, heat: false, robot: true };
let eventActive = { pest: false, drought: false };

function generateTerrain(seed = 1) {
  const t = [];
  for (let y = 0; y < GRID; y++) {
    t.push([]);
    for (let x = 0; x < GRID; x++) {
      t[y].push(Math.sin(x/4 + seed) + Math.cos(y/5 + seed*0.3) + Math.sin((x+y)/6) * 0.4);
    }
  }
  return t;
}

function logisticGrowth(day, K = 8, r = 0.15, t0 = 30) {
  return K / (1 + Math.exp(-r * (day - t0)));
}

function getCropHeights(day) {
  const base = logisticGrowth(day);
  const h = [];
  for (let y = 0; y < GRID; y++) {
    h.push([]);
    for (let x = 0; x < GRID; x++) {
      let val = base * (0.8 + Math.random() * 0.4);
      if (eventActive.drought) val *= 0.4;
      h[y].push(val);
    }
  }
  return h;
}

function generateWeeds(centers = [[5,5],[15,10],[9,17]], radius = 3) {
  const g = Array.from({length: GRID}, () => Array(GRID).fill(0));
  for (const [cx, cy] of centers) {
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const dist = Math.sqrt((i-cx)**2 + (j-cy)**2);
        if (dist < radius || (eventActive.pest && dist < radius * 1.5)) g[i][j] = 1;
      }
    }
  }
  return g;
}

function heuristic(a, b) { return Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]); }

function aStar(start, goal) {
  const key = (p) => p[0]+','+p[1];
  const openSet = [[0, start]];
  const cameFrom = {};
  const gScore = { [key(start)]: 0 };

  while (openSet.length) {
    openSet.sort((a,b) => a[0]-b[0]);
    const [, current] = openSet.shift();
    if (current[0] === goal[0] && current[1] === goal[1]) {
      const path = [];
      let cur = current;
      while (key(cur) in cameFrom) {
        path.push(cur);
        cur = cameFrom[key(cur)];
      }
      path.push(start);
      return path.reverse();
    }
    const neighbors = [[1,0],[-1,0],[0,1],[0,-1]].map(d => [current[0]+d[0], current[1]+d[1]]);
    for (const nb of neighbors) {
      if (nb[0] < 0 || nb[0] >= GRID || nb[1] < 0 || nb[1] >= GRID) continue;
      const weedCost = weeds[nb[0]] && weeds[nb[0]][nb[1]] ? 3 : 1;
      const tentG = (gScore[key(current)] || 0) + weedCost;
      if (!(key(nb) in gScore) || tentG < gScore[key(nb)]) {
        cameFrom[key(nb)] = current;
        gScore[key(nb)] = tentG;
        openSet.push([tentG + heuristic(nb, goal), nb]);
      }
    }
  }
  return [];
}

function renderScene() {
  const day = parseInt(document.getElementById('day-slider').value);
  const heights = getCropHeights(day);
  const sx = parseInt(document.getElementById('sx-slider').value);
  const sy = parseInt(document.getElementById('sy-slider').value);
  const gx = parseInt(document.getElementById('gx-slider').value);
  const gy = parseInt(document.getElementById('gy-slider').value);
  path = aStar([sx, sy], [gx, gy]);

  const cAccent = '#00ffd5', cAccent2 = '#7b5cff', cAccent3 = '#48ffe2', cWarn = '#ff6b9a';
  const traces = [];

  const tx = [], ty = [], tz = [];
  for (let y = 0; y < GRID; y++) { tx.push([]); ty.push([]); tz.push([]); }
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    tx[y].push(x); ty[y].push(y); tz[y].push(terrain[y][x]);
  }
  traces.push({ type:'surface', x:tx, y:ty, z:tz, colorscale: compareMode === 'before' ? 'Greys' : 'Earth', showscale:false, opacity:0.85, name:'Terrain', lighting:{ambient:0.8, diffuse:0.5} });

  if (showLayers.crops && compareMode !== 'before') {
    const cx = [], cy = [], cz = [];
    for (let y = 0; y < GRID; y++) { cx.push([]); cy.push([]); cz.push([]); }
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      cx[y].push(x); cy[y].push(y); cz[y].push(terrain[y][x] + heights[y][x]);
    }
    traces.push({ type:'surface', x:cx, y:cy, z:cz, colorscale: eventActive.drought ? 'YlOrBr' : 'Greens', showscale:false, opacity:0.7, name:'Crops' });
  }

  if (showLayers.weeds) {
    const wx=[], wy=[], wz=[]; let wcount = 0;
    for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
      if (weeds[i][j]) { wx.push(i); wy.push(j); wz.push(terrain[i][j]+1.5); wcount++; }
    }
    if (wx.length) traces.push({ type:'scatter3d', x:wx, y:wy, z:wz, mode:'markers', marker:{size: eventActive.pest ? 7 : 5, color:cWarn, opacity:0.95, symbol:'diamond', line:{color:cWarn,width:1}}, name:'Weeds' });
    const wBar = document.getElementById('weed-count-bar');
    if (wBar) wBar.textContent = wx.length;
  }

  if (showLayers.heat) {
    const hx=[], hy=[], hz=[], hc=[];
    for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
      hx.push(i); hy.push(j); hz.push(terrain[i][j]+0.1); hc.push(Math.sin(i/3)*Math.cos(j/3)*0.5+0.5);
    }
    traces.push({ type:'scatter3d', x:hx, y:hy, z:hz, mode:'markers', marker:{size:6, color:hc, colorscale:'RdYlGn', opacity:0.3, showscale:false}, name:'Soil Health' });
  }

  if (showLayers.path && path.length > 0) {
    const px = path.map(p=>p[0]), py = path.map(p=>p[1]), pz = path.map(p=>terrain[p[0]][p[1]]+2.5);
    traces.push({ type:'scatter3d', x:px, y:py, z:pz, mode:'lines+markers', line:{color:cAccent2,width:6}, marker:{size:3, color:cAccent2}, name:'A* Path' });
    const pBar = document.getElementById('path-length-bar');
    if (pBar) pBar.textContent = path.length;
    const mPath = document.getElementById('m-path');
    if (mPath) mPath.textContent = path.length + ' steps';
  }

  if (showLayers.robot && path.length > 0) {
    const rp = path[Math.min(robotStep, path.length-1)];
    traces.push({ type:'scatter3d', x:[rp[0]], y:[rp[1]], z:[terrain[rp[0]][rp[1]]+3.5], mode:'markers', marker:{size:12, color:cAccent, symbol:'circle', line:{color:'#fff',width:2}}, name:'Robot' });
    traces.push({ type:'scatter3d', x:[rp[0]], y:[rp[1]], z:[terrain[rp[0]][rp[1]]+2.8], mode:'markers', marker:{size:20, color:'rgba(123,92,255,0.16)', symbol:'circle'}, showlegend:false });
  }

  traces.push({ type:'scatter3d', x:[sx,gx], y:[sy,gy], z:[terrain[sx][sy]+4, terrain[gx][gy]+4], mode:'markers+text', text:['START','GOAL'], textposition:'top center', textfont:{color:'white',size:10}, marker:{size:10, color:[cAccent, cAccent3], symbol:['square','square']}, name:'Waypoints' });

  const layout = { margin:{l:0,r:0,t:0,b:0}, paper_bgcolor:'transparent', plot_bgcolor:'transparent', scene:{ xaxis:{title:'X', gridcolor:'#1a2535', showbackground:false, color:'#4a6070'}, yaxis:{title:'Y', gridcolor:'#1a2535', showbackground:false, color:'#4a6070'}, zaxis:{title:'Z', gridcolor:'#1a2535', showbackground:false, color:'#4a6070'}, bgcolor:'rgba(6,10,15,0)', camera:{eye:{x:1.5,y:1.5,z:1.2}} }, showlegend:false, font:{family:'Space Mono',color:'#4a6070',size:10} };

  if (typeof Plotly !== 'undefined') Plotly.react('main-plot', traces, layout, { displayModeBar: false, responsive: true, scrollZoom: true });
  updateMetrics(day, heights);
  updateAlerts(day);
}

function updateMetrics(day, heights) {
  const avgHeight = heights.flat().reduce((a,b)=>a+b,0) / (GRID*GRID);
  const maxH = 8;
  const yieldPct = Math.round((avgHeight / maxH) * 100);
  const weedCells = weeds.flat().filter(v=>v).length;
  const weedPct = Math.round((weedCells / (GRID*GRID)) * 100);

  const mHeight = document.getElementById('m-height');
  const mYield = document.getElementById('m-yield');
  const mWeed = document.getElementById('m-weed');
  const barHeight = document.getElementById('bar-height');
  const barYield = document.getElementById('bar-yield');
  const barWeed = document.getElementById('bar-weed');
  const mYieldSub = document.getElementById('m-yield-sub');

  if (mHeight) mHeight.innerHTML = avgHeight.toFixed(1)+'<span class="unit-viz">m</span>';
  if (mYield) mYield.innerHTML = yieldPct+'<span class="unit-viz">%</span>';
  if (mWeed) mWeed.innerHTML = weedPct+'<span class="unit-viz">%</span>';
  if (barHeight) barHeight.style.width = (avgHeight/maxH*100)+'%';
  if (barYield) barYield.style.width = yieldPct+'%';
  if (barWeed) barWeed.style.width = Math.min(weedPct*2,100)+'%';
  if (mYieldSub) mYieldSub.textContent = yieldPct < 20 ? 'Low growth phase' : yieldPct < 50 ? 'Moderate growth' : yieldPct < 80 ? 'Peak growth' : 'Maximum yield';

  const temp = parseInt(document.getElementById('temp-slider').value);
  const rain = parseInt(document.getElementById('rain-slider').value);
  const tempScore = temp >= 15 && temp <= 30 ? 100 : Math.max(0, 100 - Math.abs(temp-22)*4);
  const rainScore = rain >= 20 && rain <= 100 ? 100 : Math.max(0, 100 - Math.abs(rain-50)*0.8);
  const weedScore = Math.max(0, 100 - weedPct*3);
  const pathScore = path.length > 0 ? Math.min(100, (GRID*2/path.length)*100) : 0;
  let ecoScore = Math.round((tempScore * 0.25 + rainScore * 0.25 + weedScore * 0.3 + yieldPct * 0.2));
  if (eventActive.drought) ecoScore = Math.round(ecoScore * 0.5);
  if (eventActive.pest) ecoScore = Math.round(ecoScore * 0.7);
  ecoScore = Math.min(100, Math.max(0, ecoScore));

  drawEcoRing(ecoScore);
  const ecoLabel = document.getElementById('eco-label');
  if (ecoLabel) ecoLabel.textContent = ecoScore + '/100';

  const seg = day <= 22 ? 'spring' : day <= 45 ? 'summer' : day <= 68 ? 'autumn' : 'winter';
  ['spring','summer','autumn','winter'].forEach(s => {
    const el = document.getElementById('s-'+s);
    if (el) el.classList.toggle('active', s === seg);
  });

  const batt = Math.max(20, 100 - robotStep * 2);
  const rBattery = document.getElementById('r-battery');
  const rStatus = document.getElementById('r-status');
  const rAction = document.getElementById('r-action');
  if (rBattery) rBattery.textContent = batt + '%';
  if (rStatus) { rStatus.textContent = isPlaying ? 'NAVIGATING' : (robotStep > 0 ? 'PAUSED' : 'STANDBY'); rStatus.style.color = isPlaying ? 'var(--viz-accent2)' : 'var(--viz-accent)'; }
}

function drawEcoRing(score) {
  const canvas = document.getElementById('eco-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cx = 50, cy = 50, r = 36;
  ctx.clearRect(0,0,100,100);
  ctx.beginPath();
  ctx.arc(cx,cy,r,-Math.PI/2, Math.PI*1.5);
  ctx.strokeStyle = '#1a2535';
  ctx.lineWidth = 8;
  ctx.stroke();
  const color = score > 70 ? '#00ffd5' : score > 40 ? '#48ffe2' : '#ff6b9a';
  const end = -Math.PI/2 + (score/100) * Math.PI * 2;
  ctx.beginPath();
  ctx.arc(cx,cy,r,-Math.PI/2, end);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 20px Orbitron, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(score, cx, cy);
}

function updateAlerts(day) {
  const container = document.getElementById('alert-list');
  if (!container) return;
  const temp = parseInt(document.getElementById('temp-slider').value);
  const rain = parseInt(document.getElementById('rain-slider').value);
  const weedCells = weeds.flat().filter(v=>v).length;
  const weedPct = (weedCells / (GRID*GRID)) * 100;
  const alerts = [];
  if (eventActive.drought) alerts.push({ type:'danger', title:'DROUGHT EVENT', msg:'Severe moisture deficit. Yield reduced 60%.' });
  if (eventActive.pest) alerts.push({ type:'danger', title:'PEST OUTBREAK', msg:'Weed spread accelerated. Dispatch robot to zones.' });
  if (temp > 35) alerts.push({ type:'warn', title:'HIGH TEMP', msg:`${temp}°C exceeds crop threshold.` });
  if (rain < 15) alerts.push({ type:'warn', title:'LOW RAINFALL', msg:'Irrigation recommended.' });
  if (weedPct > 15) alerts.push({ type:'warn', title:'WEED ALERT', msg:`${weedPct.toFixed(0)}% coverage. Rerouting robot.` });
  if (day > 60) alerts.push({ type:'ok', title:'HARVEST WINDOW', msg:'Optimal harvest in 5-7 days.' });
  if (day > 25 && day < 55 && !eventActive.drought) alerts.push({ type:'ok', title:'GROWTH OPTIMAL', msg:'Yield on track.' });
  if (rain > 120) alerts.push({ type:'info', title:'FLOODING RISK', msg:'Monitor drainage.' });
  if (!alerts.length) alerts.push({ type:'info', title:'SYSTEM NOMINAL', msg:'All parameters within range.' });
  container.innerHTML = alerts.map(a => `<div class="alert-viz alert-${a.type}"><div class="alert-title-viz">${a.title}</div>${a.msg}</div>`).join('');
}

function renderAnalytics() {
  const days = Array.from({length:90}, (_,i) => i+1);
  const growthVals = days.map(d => logisticGrowth(d));
  const droughtMod = eventActive.drought ? 0.4 : 1;
  const day = parseInt(document.getElementById('day-slider').value);

  if (typeof Plotly !== 'undefined') {
    Plotly.react('growth-chart', [{ x: days, y: growthVals.map(v=>v*droughtMod), type:'scatter', mode:'lines+markers', line:{color:'#00ffd5', width:2}, marker:{size:2}, fill:'tozeroy', fillcolor:'rgba(0,255,213,0.05)' }, { x:[day], y:[logisticGrowth(day)*droughtMod], type:'scatter', mode:'markers', marker:{size:10, color:'#7b5cff', symbol:'circle-open', line:{width:3, color:'#7b5cff'}} }], { paper_bgcolor:'transparent', plot_bgcolor:'transparent', margin:{l:30,r:10,t:10,b:30}, xaxis:{color:'#4a6070',gridcolor:'#1a2535'}, yaxis:{color:'#4a6070',gridcolor:'#1a2535'}, font:{size:9,color:'#4a6070'}, showlegend:false }, {displayModeBar:false, responsive:true});

    const wDays = days.map(d => (eventActive.pest ? 20 : 12) + d*0.3 + Math.sin(d/10)*3);
    Plotly.react('weed-chart', [{ x:days, y:wDays, type:'scatter', mode:'lines', line:{color:'#ff6b9a',width:2}, fill:'tozeroy', fillcolor:'rgba(255,107,53,0.05)' }], { paper_bgcolor:'transparent', plot_bgcolor:'transparent', margin:{l:30,r:10,t:10,b:30}, xaxis:{color:'#4a6070'}, yaxis:{color:'#4a6070'}, font:{size:9}, showlegend:false }, {displayModeBar:false, responsive:true});

    const ecoVals = days.map(d => Math.min(100, Math.max(0, 60 + Math.sin(d/15)*20 + (d > 30 ? 15 : 0) - (eventActive.drought ? 25 : 0) - (eventActive.pest ? 15 : 0))));
    Plotly.react('eco-chart', [{ x:days, y:ecoVals, type:'scatter', mode:'lines', line:{color:'#7b5cff',width:2}, fill:'tozeroy', fillcolor:'rgba(123,92,255,0.05)' }], { paper_bgcolor:'transparent', plot_bgcolor:'transparent', margin:{l:30,r:10,t:10,b:30}, xaxis:{color:'#4a6070'}, yaxis:{color:'#4a6070', range:[0,100]}, font:{size:9}, showlegend:false }, {displayModeBar:false, responsive:true});

    const temp = parseInt(document.getElementById('temp-slider').value);
    const rain = parseInt(document.getElementById('rain-slider').value);
    const sun = parseInt(document.getElementById('sun-slider').value);
    const wind = parseInt(document.getElementById('wind-slider').value);
    Plotly.react('env-chart', [{ type:'bar', x:['Temp','Rain','Sun','Wind'], y:[Math.min(100,temp*2.2), Math.min(100,rain/2), Math.min(100,sun*7), Math.min(100,wind*1.7)], marker:{color:['#48ffe2','#7b5cff','#48ffe2','#9f9fff']} }], { paper_bgcolor:'transparent', plot_bgcolor:'transparent', margin:{l:30,r:10,t:10,b:30}, xaxis:{color:'#4a6070'}, yaxis:{color:'#4a6070', range:[0,100]}, font:{size:9}, showlegend:false }, {displayModeBar:false, responsive:true});
  }
}

function renderHeatmap() {
  const day = parseInt(document.getElementById('day-slider').value);
  const heights = getCropHeights(day);
  const z = heights.map((row, yi) => row.map((v, xi) => (weeds[yi] && weeds[yi][xi] ? -2 : 0) + v));
  if (typeof Plotly !== 'undefined') Plotly.react('heatmap-plot', [{ type:'heatmap', z:z, colorscale:'RdYlGn', showscale:true, colorbar:{tickfont:{color:'#4a6070',size:9}, title:{text:'Health', font:{color:'#4a6070',size:10}}} }, { type:'scatter', x:path.map(p=>p[1]), y:path.map(p=>p[0]), mode:'lines', line:{color:'#ffdd00',width:3} }], { paper_bgcolor:'transparent', plot_bgcolor:'rgba(12,17,23,1)', margin:{l:40,r:40,t:20,b:40}, xaxis:{color:'#4a6070'}, yaxis:{color:'#4a6070'}, font:{size:9} }, {displayModeBar:false, responsive:true});
}

function togglePlay() {
  isPlaying = !isPlaying;
  const btn = document.getElementById('play-btn');
  const simStatus = document.getElementById('sim-status');
  const rAction = document.getElementById('r-action');
  if (isPlaying) {
    if (btn) { btn.textContent = '⏸ PAUSE'; btn.classList.add('active'); }
    if (simStatus) simStatus.style.display = 'flex';
    if (rAction) rAction.textContent = 'Navigating field';
    playInterval = setInterval(() => {
      let day = parseInt(document.getElementById('day-slider').value);
      if (day >= 90) { day = 1; robotStep = 0; }
      else day++;
      document.getElementById('day-slider').value = day;
      const dayVal = document.getElementById('day-val');
      const dayDisplay = document.getElementById('day-display');
      if (dayVal) dayVal.textContent = day;
      if (dayDisplay) dayDisplay.textContent = 'DAY ' + day;
      if (path.length > 0) robotStep = (robotStep + 1) % path.length;
      renderScene();
    }, 300);
  } else {
    if (btn) { btn.textContent = '▶ AUTO PLAY'; btn.classList.remove('active'); }
    if (simStatus) simStatus.style.display = 'none';
    if (rAction) rAction.textContent = 'Idle';
    clearInterval(playInterval);
  }
}

function toggleLayer(el, layer) {
  el.classList.toggle('on');
  showLayers[layer] = el.classList.contains('on');
  renderScene();
}

function setMode(mode) {
  compareMode = mode;
  const after = document.getElementById('btn-after');
  const before = document.getElementById('btn-before');
  if (after) after.classList.toggle('active', mode === 'after');
  if (before) before.classList.toggle('active', mode === 'before');
  renderScene();
}

function regenTerrain() {
  terrain = generateTerrain(Math.random() * 10);
  weeds = generateWeeds();
  robotStep = 0;
  const r = document.getElementById('r-action');
  if (r) r.textContent = 'New terrain loaded';
  renderScene();
}

function triggerPest() {
  eventActive.pest = !eventActive.pest;
  weeds = generateWeeds([[5,5],[15,10],[9,17],[3,14],[18,4]], eventActive.pest ? 5 : 3);
  const r = document.getElementById('r-action');
  if (r) r.textContent = eventActive.pest ? 'ALERT: Pest detected' : 'Pest cleared';
  renderScene();
}

function triggerDrought() {
  eventActive.drought = !eventActive.drought;
  const r = document.getElementById('r-action');
  if (r) r.textContent = eventActive.drought ? 'ALERT: Drought active' : 'Drought ended';
  renderScene();
}

function optimizeRoute() {
  robotStep = 0;
  const r = document.getElementById('r-action');
  if (r) r.textContent = 'Recalculating path...';
  setTimeout(() => { renderScene(); const x = document.getElementById('r-action'); if (x) x.textContent = 'Optimal: ' + path.length + ' steps'; }, 300);
}

function switchTab(tab, el) {
  document.querySelectorAll('.tab-viz').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
  const plotContainer = document.getElementById('plot-container');
  const analysisPanel = document.getElementById('analysis-panel');
  const heatmapPanel = document.getElementById('heatmap-panel');
  if (plotContainer) plotContainer.style.display = tab === '3d' ? 'flex' : 'none';
  if (analysisPanel) analysisPanel.classList.toggle('active', tab === 'analysis');
  if (heatmapPanel) heatmapPanel.classList.toggle('active', tab === 'heatmap');
  if (tab === 'analysis') renderAnalytics();
  if (tab === 'heatmap') renderHeatmap();
}

function bindSlider(id, valId, cb) {
  const slider = document.getElementById(id);
  const val = document.getElementById(valId);
  if (!slider || !val) return;
  slider.addEventListener('input', () => {
    val.textContent = slider.value;
    if (id === 'day-slider') { const d = document.getElementById('day-display'); if (d) d.textContent = 'DAY ' + slider.value; }
    if (cb) cb();
    renderScene();
  });
}

function computeRecommendation() {
  const ecoLabel = document.getElementById('eco-label');
  const mWeed = document.getElementById('m-weed');
  const eco = ecoLabel ? parseInt(ecoLabel.textContent) || 50 : 50;
  const weed = mWeed ? parseInt(mWeed.textContent) || 0 : 0;
  if (eco < 45) return 'Reduce temperature slightly and schedule irrigation.';
  if (weed > 12) return 'Recommend spray path and targeted weeding.';
  return 'System stable — consider optimizing robot route to save battery.';
}

function refreshRecommendation() {
  const el = document.getElementById('recommend-text');
  if (el) el.textContent = computeRecommendation();
}

async function init() {
  const bar = document.getElementById('loading-bar');
  const text = document.getElementById('loading-text');
  const steps = [[15,'LOADING TERRAIN...'],[30,'GROWTH MODEL...'],[50,'WEED CLUSTERS...'],[65,'A* ALGORITHM...'],[80,'AI SENSORS...'],[95,'LAUNCHING TWIN...'],[100,'SYSTEM READY']];
  for (const [pct, msg] of steps) {
    if (bar) bar.style.width = pct + '%';
    if (text) text.textContent = msg;
    await new Promise(r => setTimeout(r, 180));
  }
  await new Promise(r => setTimeout(r, 400));
  const loader = document.getElementById('loader');
  if (loader) { loader.style.opacity = '0'; setTimeout(() => { loader.style.display = 'none'; }, 500); }
  setTimeout(() => { const l = document.getElementById('loader'); if (l && l.style.display !== 'none') { l.style.opacity = '0'; l.style.display = 'none'; } }, 5000);

  terrain = generateTerrain(1.5);
  weeds = generateWeeds();
  renderScene();

  bindSlider('day-slider','day-val');
  bindSlider('temp-slider','temp-val');
  bindSlider('rain-slider','rain-val');
  bindSlider('sun-slider','sun-val');
  bindSlider('wind-slider','wind-val');
  bindSlider('sx-slider','sx-val');
  bindSlider('sy-slider','sy-val');
  bindSlider('gx-slider','gx-val');
  bindSlider('gy-slider','gy-val');

  document.getElementById('preset-select') && document.getElementById('preset-select').addEventListener('change', function() {
    const v = this.value;
    if (v === 'optimize') { document.getElementById('temp-slider').value = 24; document.getElementById('rain-slider').value = 60; document.getElementById('sun-slider').value = 10; document.getElementById('wind-slider').value = 8; document.getElementById('temp-val').textContent = 24; document.getElementById('rain-val').textContent = 60; }
    if (v === 'conserve') { document.getElementById('temp-slider').value = 20; document.getElementById('rain-slider').value = 25; document.getElementById('temp-val').textContent = 20; document.getElementById('rain-val').textContent = 25; }
    if (v === 'combat') { document.getElementById('temp-slider').value = 26; document.getElementById('rain-slider').value = 40; document.getElementById('temp-val').textContent = 26; document.getElementById('rain-val').textContent = 40; triggerPest(); }
    renderScene();
  });

  document.getElementById('share-btn') && document.getElementById('share-btn').addEventListener('click', async () => {
    try { if (navigator.share) await navigator.share({ title: 'agroGen.AI 3D Twin', url: location.href }); else { await navigator.clipboard.writeText(location.href); alert('Link copied'); } } catch(e) {}
  });

  document.addEventListener('keydown', function(ev) {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT')) return;
    if (ev.code === 'Space') { ev.preventDefault(); togglePlay(); }
    if (ev.key === 'ArrowRight') { const s = document.getElementById('day-slider'); if (s) { s.value = Math.min(90, parseInt(s.value)+1); s.dispatchEvent(new Event('input')); } }
    if (ev.key === 'ArrowLeft') { const s = document.getElementById('day-slider'); if (s) { s.value = Math.max(1, parseInt(s.value)-1); s.dispatchEvent(new Event('input')); } }
    if (ev.key.toLowerCase() === 'h') { const t = document.getElementById('t-weeds'); if (t) t.click(); }
  });

  document.getElementById('apply-reco') && document.getElementById('apply-reco').addEventListener('click', function() {
    const t = (document.getElementById('recommend-text') || {}).textContent || '';
    if (t.includes('irrigation') && eventActive.drought) { eventActive.drought = false; renderScene(); }
    const r = document.getElementById('r-action'); if (r) r.textContent = 'Applied recommendation';
  });
  document.getElementById('explain-reco') && document.getElementById('explain-reco').addEventListener('click', () => alert('Recommendation based on EcoScore and weed coverage.'));
  setInterval(refreshRecommendation, 1400);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
