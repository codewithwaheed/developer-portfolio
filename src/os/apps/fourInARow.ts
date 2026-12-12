/** Four-in-a-Row: pure game rules and the agent's move search. No React here. */

export const ROWS = 6;
export const COLS = 7;

export type Cell = 0 | 1 | 2;
/** Row-major, row 0 at the top. */
export type Board = readonly Cell[];
/** 1 is the visitor, 2 is the agent. */
export type Player = 1 | 2;
export type Difficulty = 'easy' | 'medium' | 'hard';

export const emptyBoard = (): Board => Array<Cell>(ROWS * COLS).fill(0);

export const at = (b: Board, r: number, c: number): Cell => b[r * COLS + c];

export const isValidMove = (b: Board, col: number): boolean =>
  Number.isInteger(col) && col >= 0 && col < COLS && at(b, 0, col) === 0;

export const validMoves = (b: Board): number[] =>
  Array.from({ length: COLS }, (_, c) => c).filter((c) => isValidMove(b, c));

/** Lowest empty row in a column, or -1 if it is full. */
export function landingRow(b: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (at(b, r, col) === 0) return r;
  return -1;
}

export function drop(b: Board, col: number, p: Player): { board: Board; row: number } | null {
  if (!isValidMove(b, col)) return null;
  const row = landingRow(b, col);
  const next = b.slice() as Cell[];
  next[row * COLS + col] = p;
  return { board: next, row };
}

const DIRS: ReadonlyArray<[number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** Every line of four cells on the board, as flat indexes. */
const WINDOWS: number[][] = (() => {
  const out: number[][] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of DIRS) {
        const er = r + dr * 3;
        const ec = c + dc * 3;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        out.push([0, 1, 2, 3].map((i) => (r + dr * i) * COLS + (c + dc * i)));
      }
  return out;
})();

export interface Win {
  player: Player;
  cells: number[];
}

export function winner(b: Board): Win | null {
  for (const w of WINDOWS) {
    const p = b[w[0]];
    if (p !== 0 && b[w[1]] === p && b[w[2]] === p && b[w[3]] === p) {
      return { player: p, cells: w };
    }
  }
  return null;
}

export const isFull = (b: Board): boolean => validMoves(b).length === 0;

const other = (p: Player): Player => (p === 1 ? 2 : 1);

/** Heuristic score of a position from `me`'s point of view. */
function evaluate(b: Board, me: Player): number {
  const them = other(me);
  let score = 0;
  // The centre column takes part in the most lines.
  for (let r = 0; r < ROWS; r++) {
    if (at(b, r, 3) === me) score += 3;
    else if (at(b, r, 3) === them) score -= 3;
  }
  for (const w of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    for (const i of w) {
      if (b[i] === me) mine++;
      else if (b[i] === them) theirs++;
    }
    if (mine && theirs) continue;
    if (mine === 3) score += 5;
    else if (mine === 2) score += 2;
    else if (theirs === 3) score -= 4;
    else if (theirs === 2) score -= 1;
  }
  return score;
}

const WIN_SCORE = 1_000_000;
/** Centre-first, so alpha-beta prunes more. */
const ORDER = [3, 2, 4, 1, 5, 0, 6];

function search(
  b: Board,
  depth: number,
  alpha: number,
  beta: number,
  toMove: Player,
  me: Player,
): number {
  const w = winner(b);
  // Prefer quicker wins and slower losses.
  if (w) return w.player === me ? WIN_SCORE + depth : -WIN_SCORE - depth;
  if (isFull(b)) return 0;
  if (depth === 0) return evaluate(b, me);

  const maximizing = toMove === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const col of ORDER) {
    const next = drop(b, col, toMove);
    if (!next) continue;
    const v = search(next.board, depth - 1, alpha, beta, other(toMove), me);
    if (maximizing) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (alpha >= beta) break;
  }
  return best;
}

export const DEPTH: Record<Difficulty, number> = { easy: 2, medium: 4, hard: 7 };
/** How often each level ignores the search and plays a random column. */
const SLIP: Record<Difficulty, number> = { easy: 0.35, medium: 0.08, hard: 0 };

/**
 * The agent's move. Always takes an immediate win and always blocks an immediate loss,
 * then (unless it "slips") picks the best column by alpha-beta search.
 */
export function chooseMove(
  b: Board,
  me: Player,
  difficulty: Difficulty,
  random: () => number = Math.random,
): number {
  const moves = validMoves(b);
  if (moves.length === 0) throw new Error('no moves left');

  for (const col of moves) if (winner(drop(b, col, me)!.board)?.player === me) return col;
  // Easy may slip before checking threats, so it can miss a block; harder levels never do.
  const slip = random() < SLIP[difficulty];
  const randomMove = () => moves[Math.floor(random() * moves.length)];
  if (slip && difficulty === 'easy') return randomMove();
  const them = other(me);
  for (const col of moves) if (winner(drop(b, col, them)!.board)?.player === them) return col;
  if (slip) return randomMove();

  const depth = DEPTH[difficulty];
  let bestCol = moves[0];
  let bestScore = -Infinity;
  for (const col of ORDER) {
    if (!moves.includes(col)) continue;
    const v = search(drop(b, col, me)!.board, depth - 1, -Infinity, Infinity, them, me);
    if (v > bestScore) {
      bestScore = v;
      bestCol = col;
    }
  }
  return bestCol;
}
