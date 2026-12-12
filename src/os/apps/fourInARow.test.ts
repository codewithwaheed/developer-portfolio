import { describe, expect, it } from 'vitest';
import {
  COLS,
  ROWS,
  chooseMove,
  drop,
  emptyBoard,
  isFull,
  landingRow,
  validMoves,
  winner,
  type Board,
  type Player,
} from './fourInARow';

const never = () => 0.99; // never slips
const play = (moves: Array<[number, Player]>, b: Board = emptyBoard()): Board =>
  moves.reduce((acc, [col, p]) => drop(acc, col, p)!.board, b);

describe('rules', () => {
  it('drops pieces to the lowest empty row', () => {
    const a = drop(emptyBoard(), 3, 1)!;
    expect(a.row).toBe(ROWS - 1);
    const b = drop(a.board, 3, 2)!;
    expect(b.row).toBe(ROWS - 2);
  });

  it('refuses a full column and out-of-range columns', () => {
    let b = emptyBoard();
    for (let i = 0; i < ROWS; i++) b = drop(b, 0, ((i % 2) + 1) as Player)!.board;
    expect(drop(b, 0, 1)).toBeNull();
    expect(landingRow(b, 0)).toBe(-1);
    expect(validMoves(b)).not.toContain(0);
    expect(drop(b, -1, 1)).toBeNull();
    expect(drop(b, COLS, 1)).toBeNull();
  });

  it('finds horizontal, vertical and diagonal wins', () => {
    expect(
      winner(
        play([
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
        ]),
      )?.player,
    ).toBe(1);
    expect(
      winner(
        play([
          [5, 2],
          [5, 2],
          [5, 2],
          [5, 2],
        ]),
      )?.player,
    ).toBe(2);
    // Rising diagonal for player 1 from (bottom, col 0).
    const diag = play([
      [0, 1],
      [1, 2],
      [1, 1],
      [2, 2],
      [2, 2],
      [2, 1],
      [3, 2],
      [3, 2],
      [3, 2],
      [3, 1],
    ]);
    const w = winner(diag);
    expect(w?.player).toBe(1);
    expect(w?.cells).toHaveLength(4);
    expect(
      winner(
        play([
          [0, 1],
          [1, 1],
          [2, 1],
        ]),
      ),
    ).toBeNull();
  });

  it('knows when the board is full', () => {
    expect(isFull(emptyBoard())).toBe(false);
    const full = Array(ROWS * COLS).fill(1) as Board;
    expect(isFull(full)).toBe(true);
  });
});

describe('agent', () => {
  it('takes an immediate win', () => {
    const b = play([
      [0, 2],
      [6, 1],
      [1, 2],
      [6, 1],
      [2, 2],
      [5, 1],
    ]);
    for (const d of ['easy', 'medium', 'hard'] as const) {
      expect(chooseMove(b, 2, d, never)).toBe(3);
    }
  });

  it('blocks an immediate loss on medium and hard', () => {
    const b = play([
      [0, 1],
      [6, 2],
      [1, 1],
      [6, 2],
      [2, 1],
    ]);
    expect(chooseMove(b, 2, 'medium', never)).toBe(3);
    expect(chooseMove(b, 2, 'hard', never)).toBe(3);
  });

  it('opens in the centre column', () => {
    expect(chooseMove(emptyBoard(), 2, 'hard', never)).toBe(3);
  });

  it('only ever picks a legal column', () => {
    let b = emptyBoard();
    for (let c = 0; c < COLS - 1; c++)
      for (let r = 0; r < ROWS; r++)
        b = drop(b, c, (((r + Math.floor(c / 2)) % 2) + 1) as Player)!.board;
    // Only column 6 is open; random() of 0 forces a slip on easy.
    expect(chooseMove(b, 2, 'easy', () => 0)).toBe(6);
  });

  it('answers within a reasonable time on hard', () => {
    const t = performance.now();
    chooseMove(
      play([
        [3, 1],
        [3, 2],
        [2, 1],
      ]),
      2,
      'hard',
      never,
    );
    expect(performance.now() - t).toBeLessThan(1500);
  });
});
