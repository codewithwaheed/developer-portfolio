'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { play as playSound } from '@/sound/sound';
import { safeStorage } from '@/lib/safeStorage';
import { useOS } from '../store';
import {
  COLS,
  ROWS,
  chooseMove,
  drop,
  emptyBoard,
  isFull,
  isValidMove,
  winner,
  type Board,
  type Difficulty,
  type Player,
  type Win,
} from './fourInARow';

const HUMAN: Player = 1;
const AGENT: Player = 2;
const STORE_KEY = 'agentos.fourInARow';
const LEVELS: Difficulty[] = ['easy', 'medium', 'hard'];

type Phase = 'human' | 'agent' | 'over';

interface Saved {
  difficulty: Difficulty;
  you: number;
  agent: number;
  draws: number;
}

const AGENT_WINS = [
  "Four in a row. I'd say I got lucky, but I checked every line.",
  "That's mine. Rematch? I'll pretend I didn't see it coming.",
  'Good game. You made me think harder than the last visitor.',
];
const AGENT_BLOCKS = ['Not so fast.', 'Saw that one coming.', 'Nice try. Blocked.'];
const AGENT_MOVES = ['Your move.', 'Over to you.', 'Your turn.'];

const pick = (xs: string[]) => xs[Math.floor(Math.random() * xs.length)];
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Would `p` win right now by dropping into `col`? */
const winsWith = (b: Board, col: number, p: Player) =>
  isValidMove(b, col) && winner(drop(b, col, p)!.board)?.player === p;

export function FourInARowApp() {
  const openApp = useOS((s) => s.openApp);
  const reduce = useReducedMotion() ?? false;

  const [saved, setSaved] = useState<Saved>({ difficulty: 'medium', you: 0, agent: 0, draws: 0 });
  useEffect(() => {
    setSaved((s) => ({ ...s, ...safeStorage.get<Partial<Saved>>(STORE_KEY, {}) }));
  }, []);
  const save = (next: Saved) => {
    setSaved(next);
    safeStorage.set(STORE_KEY, next);
  };

  const [board, setBoard] = useState<Board>(emptyBoard);
  const [phase, setPhase] = useState<Phase>('human');
  const [starter, setStarter] = useState<Player>(HUMAN);
  const [win, setWin] = useState<Win | null>(null);
  const [line, setLine] = useState('You go first. Drop a piece in any column.');
  const [hover, setHover] = useState<number | null>(null);
  // Where the agent's pointer sits, and whether it is pressing.
  const [agentCol, setAgentCol] = useState<number | null>(null);
  const [pressing, setPressing] = useState(false);

  // Bumped on every new game so a pending agent move from an old game is dropped.
  const game = useRef(0);
  useEffect(
    () => () => {
      game.current++;
    },
    [],
  );

  /** Ends the game if `b` is won or full. Returns true when it did. */
  function finish(b: Board): boolean {
    const w = winner(b);
    if (w) {
      setWin(w);
      setPhase('over');
      playSound('notify');
      if (w.player === HUMAN) {
        setLine("You beat me. Want to see how I'm built?");
        save({ ...saved, you: saved.you + 1 });
      } else {
        setLine(pick(AGENT_WINS));
        save({ ...saved, agent: saved.agent + 1 });
      }
      return true;
    }
    if (isFull(b)) {
      setPhase('over');
      setLine('A draw. Neither of us blinked.');
      save({ ...saved, draws: saved.draws + 1 });
      return true;
    }
    return false;
  }

  function humanDrop(col: number) {
    if (phase !== 'human') return;
    const next = drop(board, col, HUMAN);
    if (!next) return;
    playSound('click');
    setBoard(next.board);
    setHover(null);
    if (!finish(next.board)) {
      setPhase('agent');
      setLine('Thinking…');
    }
  }

  // The agent's turn: think, glide the pointer to a column, press, drop.
  useEffect(() => {
    if (phase !== 'agent') return;
    const id = game.current;
    const alive = () => id === game.current;
    let cancelled = false;
    (async () => {
      await sleep(reduce ? 150 : 450);
      if (cancelled || !alive()) return;
      const col = chooseMove(board, AGENT, saved.difficulty);
      const blocked = winsWith(board, col, HUMAN);
      setAgentCol(col);
      await sleep(reduce ? 250 : 600);
      if (cancelled || !alive()) return;
      setPressing(true);
      await sleep(140);
      setPressing(false);
      if (cancelled || !alive()) return;
      const next = drop(board, col, AGENT)!;
      playSound('click');
      setBoard(next.board);
      if (!finish(next.board)) {
        setPhase('human');
        setLine(blocked ? pick(AGENT_BLOCKS) : pick(AGENT_MOVES));
      }
      await sleep(400);
      if (alive()) setAgentCol(null);
    })();
    return () => {
      cancelled = true;
    };
    // Runs once per agent turn; board and difficulty are read as they were when it began.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function newGame(first: Player = starter === HUMAN ? AGENT : HUMAN) {
    game.current++;
    setBoard(emptyBoard());
    setWin(null);
    setAgentCol(null);
    setPressing(false);
    setStarter(first);
    if (first === HUMAN) {
      setPhase('human');
      setLine('Your move. Drop a piece in any column.');
    } else {
      setPhase('agent');
      setLine("I'll start this one. Thinking…");
    }
  }

  const setDifficulty = (d: Difficulty) => {
    save({ ...saved, difficulty: d });
    // Changing level mid-game starts fresh, so the score stays honest.
    if (board.some((c) => c !== 0) && phase !== 'over') newGame(HUMAN);
  };

  const winning = new Set(win?.cells ?? []);
  const lastCol = agentCol;

  return (
    <div className="flex h-full flex-col gap-3 p-4 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold text-[var(--fg)]">Four in a Row</h1>
          <p className="text-xs text-[var(--fg-muted)]">
            You{' '}
            <span className="font-mono text-[var(--fg)]" data-testid="score-you">
              {saved.you}
            </span>{' '}
            · Agent{' '}
            <span className="font-mono text-[var(--fg)]" data-testid="score-agent">
              {saved.agent}
            </span>
            {saved.draws > 0 && <> · Draws {saved.draws}</>}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Difficulty"
          className="flex rounded-full bg-[var(--control)] p-0.5 text-xs"
        >
          {LEVELS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={saved.difficulty === d}
              onClick={() => setDifficulty(d)}
              className={`rounded-full px-3 py-1 capitalize transition-colors ${
                saved.difficulty === d
                  ? 'bg-[var(--accent-solid)] text-white'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 items-center justify-center"
        style={{ containerType: 'size' }}
      >
        <div
          className="relative"
          style={{
            width: `min(100cqw, calc(100cqh * ${COLS} / ${ROWS + 1}))`,
            aspectRatio: `${COLS} / ${ROWS + 1}`,
          }}
        >
          {/* Top lane: the visitor's hover preview and the agent's pointer. */}
          <div className="relative" style={{ height: `${100 / (ROWS + 1)}%` }}>
            {phase === 'human' && hover !== null && isValidMove(board, hover) && (
              <span
                aria-hidden
                className="absolute top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50"
                style={{
                  left: `${((hover + 0.5) / COLS) * 100}%`,
                  width: `${(100 / COLS) * 0.78}%`,
                  background: 'var(--wall-c)',
                }}
              />
            )}
            {lastCol !== null && <AgentPointer col={lastCol} pressing={pressing} reduce={reduce} />}
          </div>

          <div
            className="grid rounded-2xl bg-[var(--accent-soft)] p-[2%]"
            style={{
              height: `${(ROWS / (ROWS + 1)) * 100}%`,
              gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            }}
            onMouseLeave={() => setHover(null)}
          >
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={c}
                type="button"
                aria-label={`Drop in column ${c + 1}`}
                disabled={phase !== 'human' || !isValidMove(board, c)}
                onClick={() => humanDrop(c)}
                onMouseEnter={() => setHover(c)}
                onFocus={() => setHover(c)}
                className={`grid h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  lastCol === c && reduce ? 'bg-[var(--accent-soft)]' : ''
                } ${phase === 'human' ? 'cursor-pointer enabled:hover:bg-[var(--hover)]' : 'cursor-default'}`}
                style={{ gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
              >
                {Array.from({ length: ROWS }, (_, r) => {
                  const i = r * COLS + c;
                  return (
                    <Slot
                      key={r}
                      cell={board[i]}
                      row={r}
                      highlight={winning.has(i)}
                      dim={win !== null && !winning.has(i)}
                      reduce={reduce}
                    />
                  );
                })}
              </button>
            ))}
          </div>
        </div>
      </div>

      <footer className="flex min-h-9 flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-[var(--fg)]">
          <span className="mr-1.5 inline-block size-2 rounded-full bg-[var(--accent)] align-middle" />
          {line}
        </p>
        <div className="flex gap-2">
          {phase === 'over' && win?.player === HUMAN && (
            <button
              type="button"
              onClick={() => openApp('projects')}
              className="rounded-full bg-[var(--accent-solid)] px-3.5 py-1.5 text-xs font-medium text-white"
            >
              See how I&apos;m built
            </button>
          )}
          <button
            type="button"
            onClick={() => newGame()}
            className="rounded-full bg-[var(--control)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--hover)]"
          >
            {phase === 'over' ? 'Rematch' : 'New game'}
          </button>
        </div>
      </footer>
    </div>
  );
}

function Slot({
  cell,
  row,
  highlight,
  dim,
  reduce,
}: {
  cell: 0 | 1 | 2;
  row: number;
  highlight: boolean;
  dim: boolean;
  reduce: boolean;
}) {
  return (
    <span className="relative m-[8%] aspect-square self-center rounded-full bg-[var(--solid-bg)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)]">
      {cell !== 0 && (
        <motion.span
          data-piece={cell === HUMAN ? 'you' : 'agent'}
          initial={reduce ? false : { y: `-${(row + 1) * 130}%` }}
          animate={{ y: 0, opacity: dim ? 0.45 : 1, scale: highlight ? 1.08 : 1 }}
          transition={{
            y: { type: 'spring', stiffness: 520, damping: 30 },
            default: { duration: 0.2 },
          }}
          className="absolute inset-0 rounded-full"
          style={{
            background:
              cell === HUMAN
                ? 'linear-gradient(150deg, #ffc49c, var(--wall-c))'
                : 'linear-gradient(150deg, #b9a6ff, var(--accent))',
            boxShadow: highlight
              ? '0 0 0 3px white, 0 0 18px var(--accent)'
              : 'inset 0 -3px 6px rgba(0,0,0,0.18)',
          }}
        />
      )}
    </span>
  );
}

/** The agent's violet pointer, gliding along the top lane to the column it picked. */
function AgentPointer({
  col,
  pressing,
  reduce,
}: {
  col: number;
  pressing: boolean;
  reduce: boolean;
}) {
  if (reduce) return null;
  return (
    <motion.div
      aria-hidden
      data-testid="agent-pointer"
      className="pointer-events-none absolute top-1/2"
      initial={{ left: '100%', opacity: 0 }}
      animate={{ left: `${((col + 0.5) / COLS) * 100}%`, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
    >
      <motion.svg
        width="24"
        height="24"
        viewBox="0 0 26 26"
        animate={{ scale: pressing ? 0.82 : 1 }}
        className="origin-top-left drop-shadow-[0_4px_14px_rgba(110,75,255,0.55)]"
      >
        <defs>
          <linearGradient id="c4-ghost-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#b9a6ff" />
            <stop offset="1" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
        <path
          d="M1.5 1.5 L23 10.2 L13.6 13.6 L10.2 23 Z"
          fill="url(#c4-ghost-fill)"
          stroke="white"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </motion.svg>
      <span className="glass glass-strong absolute top-5 left-4 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-[var(--accent)]">
        agent
      </span>
    </motion.div>
  );
}
