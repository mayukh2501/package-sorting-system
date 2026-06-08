/**
 * main.js — Entry point for A* Package Sorting System
 * Wires up grid, controls, A* visualisation, and package animation.
 */

import { Grid } from './grid.js';
import { astar } from './astar.js';

/* ========== DOM References ========== */
const gridEl       = document.getElementById('grid');
const statusBadge  = document.getElementById('status-badge');
const logList      = document.getElementById('log-list');

const btnRun       = document.getElementById('btn-run');
const btnReset     = document.getElementById('btn-reset');
const btnClearPath = document.getElementById('btn-clear-path');
const btnRandom    = document.getElementById('btn-random');

const selectSize   = document.getElementById('grid-size');
const speedSlider  = document.getElementById('speed-slider');
const speedValue   = document.getElementById('speed-value');

const statExplored = document.getElementById('stat-explored');
const statPathLen  = document.getElementById('stat-path-len');
const statTime     = document.getElementById('stat-time');
const statCost     = document.getElementById('stat-cost');

/* ========== Mode radio buttons ========== */
const modeRadios = document.querySelectorAll('input[name="draw-mode"]');
let drawMode = 'wall'; // 'wall' | 'start' | 'end' | 'erase'
modeRadios.forEach(r => r.addEventListener('change', () => { drawMode = r.value; }));

/* ========== State ========== */
let grid;
let isRunning  = false;
let animTimers = [];

/* ========== Initialise Grid ========== */
function initGrid() {
  const size = selectSize.value.split('x');
  const rows = parseInt(size[0], 10);
  const cols = parseInt(size[1], 10);
  grid = new Grid(rows, cols, gridEl);
  bindGridEvents();
  resetStats();
  setStatus('idle', 'Ready');
  log('Grid initialised — ' + rows + '×' + cols, 'info');
}

initGrid();

/* ========== Grid Interaction ========== */
let isMouseDown = false;
let paintMode = null; // true = painting walls, false = erasing

function bindGridEvents() {
  gridEl.addEventListener('mousedown', onGridMouseDown);
  gridEl.addEventListener('mouseover', onGridMouseOver);
  document.addEventListener('mouseup', () => { isMouseDown = false; });

  // Touch support
  gridEl.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    if (el && el.classList.contains('cell')) handleCellInteraction(el);
  }, { passive: false });

  gridEl.addEventListener('touchmove', e => {
    e.preventDefault();
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    if (el && el.classList.contains('cell')) handleCellInteraction(el);
  }, { passive: false });
}

function onGridMouseDown(e) {
  if (isRunning) return;
  const cell = e.target.closest('.cell');
  if (!cell) return;
  isMouseDown = true;

  const r = +cell.dataset.row;
  const c = +cell.dataset.col;

  if (drawMode === 'start') {
    grid.setStart(r, c);
    grid.clearVisualization();
    return;
  }
  if (drawMode === 'end') {
    grid.setEnd(r, c);
    grid.clearVisualization();
    return;
  }
  if (drawMode === 'erase') {
    grid.clearCell(r, c);
    paintMode = false;
    return;
  }

  // Wall toggle
  const placed = grid.toggleWall(r, c);
  paintMode = placed;
}

function onGridMouseOver(e) {
  if (!isMouseDown || isRunning) return;
  const cell = e.target.closest('.cell');
  if (!cell) return;
  handleCellInteraction(cell);
}

function handleCellInteraction(cell) {
  const r = +cell.dataset.row;
  const c = +cell.dataset.col;

  if (drawMode === 'start') { grid.setStart(r, c); return; }
  if (drawMode === 'end')   { grid.setEnd(r, c); return; }
  if (drawMode === 'erase') { grid.clearCell(r, c); return; }

  // Painting / erasing walls
  if (paintMode) {
    grid.setWall(r, c);
  } else {
    grid.clearCell(r, c);
  }
}

/* ========== Control Buttons ========== */

btnRun.addEventListener('click', runAlgorithm);
btnReset.addEventListener('click', () => {
  stopAnimation();
  grid.reset();
  resetStats();
  setStatus('idle', 'Ready');
  log('Grid reset', 'info');
});
btnClearPath.addEventListener('click', () => {
  stopAnimation();
  grid.clearVisualization();
  resetStats();
  setStatus('idle', 'Ready');
  log('Path cleared', 'info');
});
btnRandom.addEventListener('click', () => {
  stopAnimation();
  grid.generateRandomWalls();
  resetStats();
  setStatus('idle', 'Ready');
  log('Random obstacles generated', 'info');
});

selectSize.addEventListener('change', () => {
  stopAnimation();
  initGrid();
});

speedSlider.addEventListener('input', () => {
  speedValue.textContent = speedSlider.value + 'ms';
});

/* ========== Run A* ========== */

function runAlgorithm() {
  if (isRunning) return;

  stopAnimation();
  grid.clearVisualization();
  resetStats();

  setStatus('running', 'Searching…');
  log('A* search started', 'info');

  const t0 = performance.now();
  const result = astar(grid.getDataCopy(), grid.start, grid.end);
  const elapsed = (performance.now() - t0).toFixed(2);

  statExplored.textContent = result.explored;
  statTime.textContent = elapsed + 'ms';

  if (result.path.length === 0) {
    setStatus('nopath', 'No Path');
    log('No path found — ' + result.explored + ' cells explored in ' + elapsed + 'ms', 'error');
    // Still animate the exploration
    animateSteps(result.steps, []);
    return;
  }

  statPathLen.textContent = result.path.length;
  statCost.textContent = result.path.length - 1; // edges
  log('Path found — length ' + result.path.length + ', explored ' + result.explored + ' cells in ' + elapsed + 'ms', 'success');

  animateSteps(result.steps, result.path);
}

/* ========== Visualisation Animation ========== */

function animateSteps(steps, path) {
  isRunning = true;
  btnRun.disabled = true;
  const delay = parseInt(speedSlider.value, 10);

  let i = 0;

  function next() {
    if (i >= steps.length) {
      // Exploration done — draw path
      if (path.length > 0) {
        animatePath(path, delay);
      } else {
        finishAnimation();
      }
      return;
    }

    const step = steps[i];
    const el = grid.cells[step.row][step.col];

    // Don't overwrite start/end styling
    if (!el.classList.contains('start') && !el.classList.contains('end')) {
      el.classList.remove('open', 'closed');
      el.classList.add(step.type);
    }

    i++;
    const timer = setTimeout(next, delay);
    animTimers.push(timer);
  }

  next();
}

function animatePath(path, delay) {
  let j = 0;

  function drawNext() {
    if (j >= path.length) {
      // After path is drawn, animate package moving along the path
      animatePackage(path, delay);
      return;
    }

    const p = path[j];
    const el = grid.cells[p.row][p.col];

    if (!el.classList.contains('start') && !el.classList.contains('end')) {
      el.classList.remove('open', 'closed');
      el.classList.add('path');
    }

    j++;
    const timer = setTimeout(drawNext, delay * 1.5);
    animTimers.push(timer);
  }

  drawNext();
}

function animatePackage(path, delay) {
  let k = 0;
  let prevEl = null;

  function moveNext() {
    if (k >= path.length) {
      if (prevEl) prevEl.classList.remove('package-moving');
      setStatus('done', 'Delivered ✓');
      log('📦 Package delivered successfully!', 'success');
      finishAnimation();
      return;
    }

    if (prevEl) {
      prevEl.classList.remove('package-moving');
    }

    const p = path[k];
    const el = grid.cells[p.row][p.col];
    el.classList.add('package-moving');
    prevEl = el;

    k++;
    const timer = setTimeout(moveNext, delay * 2);
    animTimers.push(timer);
  }

  log('📦 Package is in transit…', 'warning');
  moveNext();
}

function finishAnimation() {
  isRunning = false;
  btnRun.disabled = false;
}

function stopAnimation() {
  animTimers.forEach(t => clearTimeout(t));
  animTimers = [];
  isRunning = false;
  btnRun.disabled = false;
}

/* ========== Status & Stats ========== */

function setStatus(type, text) {
  statusBadge.className = 'badge badge-' + type;
  statusBadge.textContent = text;
}

function resetStats() {
  statExplored.textContent = '0';
  statPathLen.textContent  = '0';
  statTime.textContent     = '0ms';
  statCost.textContent     = '0';
}

/* ========== Logging ========== */

function log(message, level = 'info') {
  const now = new Date();
  const ts = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map(v => String(v).padStart(2, '0')).join(':');

  const entry = document.createElement('div');
  entry.classList.add('log-entry');
  if (level === 'success') entry.classList.add('log-success');
  if (level === 'warning') entry.classList.add('log-warning');
  if (level === 'error')   entry.classList.add('log-error');

  entry.innerHTML = `<span class="log-time">[${ts}]</span><span>${message}</span>`;
  logList.prepend(entry);

  // Keep last 50
  while (logList.children.length > 50) {
    logList.removeChild(logList.lastChild);
  }
}
