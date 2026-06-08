/**
 * Grid — manages the 2D warehouse grid state and its DOM representation.
 *
 * Cell values:
 *   0 = empty
 *   1 = wall / obstacle
 *   2 = start (package entry)
 *   3 = end   (sorting bin)
 */

export class Grid {
  /**
   * @param {number} rows
   * @param {number} cols
   * @param {HTMLElement} containerEl - Element to render the grid into
   */
  constructor(rows, cols, containerEl) {
    this.rows = rows;
    this.cols = cols;
    this.container = containerEl;

    /** @type {number[][]} */
    this.data = [];

    /** @type {HTMLElement[][]} */
    this.cells = [];

    this.start = { row: Math.floor(rows / 2), col: 1 };
    this.end   = { row: Math.floor(rows / 2), col: cols - 2 };

    this._init();
  }

  /* ---------- Initialisation ---------- */

  _init() {
    this.container.innerHTML = '';
    this.container.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;
    this.container.style.gridTemplateRows    = `repeat(${this.rows}, 1fr)`;

    // Compute cell sizing so grid fits nicely
    const maxW = Math.min(Math.floor(600 / this.cols), 36);
    this.container.style.width  = `${this.cols * (maxW + 2)}px`;
    this.container.style.height = `${this.rows * (maxW + 2)}px`;

    this.data  = [];
    this.cells = [];

    for (let r = 0; r < this.rows; r++) {
      this.data[r]  = [];
      this.cells[r] = [];
      for (let c = 0; c < this.cols; c++) {
        this.data[r][c] = 0;

        const el = document.createElement('div');
        el.classList.add('cell');
        el.dataset.row = r;
        el.dataset.col = c;
        this.container.appendChild(el);
        this.cells[r][c] = el;
      }
    }

    // Place start & end
    this._setCell(this.start.row, this.start.col, 2);
    this._setCell(this.end.row, this.end.col, 3);
  }

  /* ---------- Cell helpers ---------- */

  _setCell(r, c, value) {
    this.data[r][c] = value;
    const el = this.cells[r][c];
    el.className = 'cell'; // reset
    switch (value) {
      case 1: el.classList.add('wall');  break;
      case 2: el.classList.add('start'); break;
      case 3: el.classList.add('end');   break;
    }
  }

  /** Toggle a wall on/off. Returns true if wall was placed. */
  toggleWall(r, c) {
    if (this._isReserved(r, c)) return false;
    const current = this.data[r][c];
    this._setCell(r, c, current === 1 ? 0 : 1);
    return this.data[r][c] === 1;
  }

  setWall(r, c) {
    if (this._isReserved(r, c)) return;
    this._setCell(r, c, 1);
  }

  clearCell(r, c) {
    if (this._isReserved(r, c)) return;
    this._setCell(r, c, 0);
  }

  _isReserved(r, c) {
    return (r === this.start.row && c === this.start.col) ||
           (r === this.end.row && c === this.end.col);
  }

  /* ---------- Bulk operations ---------- */

  /** Clear only visualization classes (open/closed/path), keep walls & markers */
  clearVisualization() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const el = this.cells[r][c];
        el.classList.remove('open', 'closed', 'path', 'package-moving');
      }
    }
  }

  /** Full reset: remove walls & visualization */
  reset() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this._setCell(r, c, 0);
      }
    }
    this._setCell(this.start.row, this.start.col, 2);
    this._setCell(this.end.row, this.end.col, 3);
  }

  /** Generate a random maze-like set of walls */
  generateRandomWalls(density = 0.28) {
    this.reset();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this._isReserved(r, c)) continue;
        if (Math.random() < density) {
          this._setCell(r, c, 1);
        }
      }
    }
  }

  /** Move start node */
  setStart(r, c) {
    if (r === this.end.row && c === this.end.col) return;
    this._setCell(this.start.row, this.start.col, 0);
    this.start = { row: r, col: c };
    this._setCell(r, c, 2);
  }

  /** Move end node */
  setEnd(r, c) {
    if (r === this.start.row && c === this.start.col) return;
    this._setCell(this.end.row, this.end.col, 0);
    this.end = { row: r, col: c };
    this._setCell(r, c, 3);
  }

  /** Resize grid — reconstructs entirely */
  resize(rows, cols) {
    this.rows = rows;
    this.cols = cols;
    this.start = { row: Math.floor(rows / 2), col: 1 };
    this.end   = { row: Math.floor(rows / 2), col: cols - 2 };
    this._init();
  }

  /** Return a plain copy of the data array */
  getDataCopy() {
    return this.data.map(row => [...row]);
  }
}
