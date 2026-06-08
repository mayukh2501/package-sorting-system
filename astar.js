/**
 * A* Search Algorithm Implementation
 * Finds the shortest path on a 2D grid from start to end,
 * avoiding wall cells. Uses Manhattan distance as the heuristic.
 */

/**
 * @typedef {Object} AStarResult
 * @property {Array<{row:number, col:number}>} path  - The optimal path (empty if none found)
 * @property {Array<{row:number, col:number, type:string}>} steps - Step-by-step exploration for visualization
 * @property {number} explored - Total cells explored
 */

/**
 * Run A* pathfinding.
 * @param {number[][]} grid       - 2D array: 0=empty, 1=wall, 2=start, 3=end
 * @param {{row:number, col:number}} start
 * @param {{row:number, col:number}} end
 * @returns {AStarResult}
 */
export function astar(grid, start, end) {
  const rows = grid.length;
  const cols = grid[0].length;

  // Node factory
  const createNode = (row, col) => ({
    row,
    col,
    g: Infinity,
    h: 0,
    f: Infinity,
    parent: null,
  });

  // Heuristic: Manhattan distance
  const heuristic = (a, b) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);

  // Build node map
  const nodes = [];
  for (let r = 0; r < rows; r++) {
    nodes[r] = [];
    for (let c = 0; c < cols; c++) {
      nodes[r][c] = createNode(r, c);
    }
  }

  const startNode = nodes[start.row][start.col];
  const endNode = nodes[end.row][end.col];

  startNode.g = 0;
  startNode.h = heuristic(startNode, endNode);
  startNode.f = startNode.h;

  const openSet = [startNode];
  const closedSet = new Set();
  const steps = []; // for visualization

  // 4-directional neighbors
  const directions = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
  ];

  while (openSet.length > 0) {
    // Pick node with lowest f
    openSet.sort((a, b) => a.f - b.f || a.h - b.h);
    const current = openSet.shift();

    const key = `${current.row},${current.col}`;

    // Reached destination?
    if (current.row === endNode.row && current.col === endNode.col) {
      // Reconstruct path
      const path = [];
      let node = current;
      while (node) {
        path.unshift({ row: node.row, col: node.col });
        node = node.parent;
      }
      return { path, steps, explored: closedSet.size };
    }

    closedSet.add(key);
    steps.push({ row: current.row, col: current.col, type: 'closed' });

    for (const [dr, dc] of directions) {
      const nr = current.row + dr;
      const nc = current.col + dc;

      // Bounds check
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

      // Wall check
      if (grid[nr][nc] === 1) continue;

      const neighborKey = `${nr},${nc}`;
      if (closedSet.has(neighborKey)) continue;

      const neighbor = nodes[nr][nc];
      const tentativeG = current.g + 1;

      if (tentativeG < neighbor.g) {
        neighbor.parent = current;
        neighbor.g = tentativeG;
        neighbor.h = heuristic(neighbor, endNode);
        neighbor.f = neighbor.g + neighbor.h;

        if (!openSet.includes(neighbor)) {
          openSet.push(neighbor);
          steps.push({ row: nr, col: nc, type: 'open' });
        }
      }
    }
  }

  // No path found
  return { path: [], steps, explored: closedSet.size };
}
