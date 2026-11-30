import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Play,
  RotateCcw,
  Rocket,
  TriangleAlert,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { links } from "../../constants";
import { useMediaQuery, useReducedMotion } from "../../hooks";
import { scrollToSection, shockwave, supernova } from "../../utils/events";
import { LAYERS, ROUNDS, rank } from "./rounds";
import { readSoundOn, setSoundOn, sfx, unlockAudio } from "./sound";

const TONES = {
  ui: {
    text: "text-mint",
    border: "border-mint/50",
    bg: "bg-mint/10",
    dot: "bg-mint",
  },
  api: {
    text: "text-indigo",
    border: "border-indigo/50",
    bg: "bg-indigo/10",
    dot: "bg-indigo",
  },
  server: {
    text: "text-amber",
    border: "border-amber/50",
    bg: "bg-amber/10",
    dot: "bg-amber",
  },
  db: {
    text: "text-claude",
    border: "border-claude/50",
    bg: "bg-claude/10",
    dot: "bg-claude",
  },
};
const EMPTY = { ui: null, api: null, server: null, db: null };
const BEST_KEY = "shipit-best";
const LABEL = Object.fromEntries(LAYERS.map((l) => [l.id, l.label]));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const seconds = (ms) => `${(ms / 1000).toFixed(1)}s`;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const piecesFor = (index) =>
  shuffle(
    LAYERS.flatMap((l) =>
      ROUNDS[index].pieces[l.id].map((p, i) => ({
        ...p,
        id: `${l.id}-${i}`,
        layer: l.id,
      })),
    ),
  );

function readBest() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}

function LayerTag({ layer }) {
  const tone = TONES[layer];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase ${tone.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {LABEL[layer]}
    </span>
  );
}

// A part in the tray. Mouse users can drag it onto its slot; everyone can click or tap it.
function Piece({ piece, canDrag, disabled, onPlace, onDrop }) {
  const dragged = useRef(false);
  const tone = TONES[piece.layer];
  return (
    <motion.button
      type="button"
      drag={canDrag && !disabled}
      dragSnapToOrigin
      whileDrag={{ scale: 1.04, zIndex: 40 }}
      onDragStart={() => {
        dragged.current = true;
        sfx.pick();
      }}
      onDragEnd={(_, info) => {
        onDrop(piece, info.point);
        setTimeout(() => (dragged.current = false), 0);
      }}
      onClick={() => !dragged.current && onPlace(piece)}
      disabled={disabled}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`relative flex w-full flex-col items-start gap-1 rounded-xl border bg-raised px-2.5 py-2 text-left sm:px-3 sm:py-2.5 transition-colors hover:bg-surface disabled:cursor-default disabled:opacity-50 ${tone.border} ${canDrag ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      <LayerTag layer={piece.layer} />
      <span className="font-mono text-[11px] leading-snug text-text sm:text-[12px]">
        {piece.label}
      </span>
    </motion.button>
  );
}

function Slot({
  layer,
  index,
  piece,
  state,
  active,
  locked,
  onRemove,
  slotRef,
}) {
  const tone = TONES[layer.id];
  const ring =
    state === "fail"
      ? "!border-red-400/80 bg-red-500/10 animate-[shake_0.3s]"
      : state === "pass"
        ? "!border-mint/80 bg-mint/10"
        : active
          ? "!border-text/70"
          : "";
  return (
    <div
      ref={slotRef}
      className={`relative flex min-h-[76px] flex-col gap-1.5 rounded-xl border p-2.5 transition-colors sm:min-h-[92px] sm:gap-2 sm:p-3 ${piece ? `${tone.border} bg-surface` : "border-dashed border-muted/30"} ${ring}`}
    >
      {active && (
        <motion.span
          layoutId="packet"
          className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-text shadow-[0_0_14px_#e6edf3]"
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
        />
      )}
      <div className="flex items-center justify-between gap-2">
        <span className={`font-mono text-[11px] font-semibold ${tone.text}`}>
          {index + 1}. {layer.label}
        </span>
        <span className="font-mono text-[10px] text-muted">
          {state === "pass" ? (
            <span className="inline-flex items-center gap-1 text-mint">
              <Check size={12} aria-hidden="true" /> ok
            </span>
          ) : state === "fail" ? (
            <span className="inline-flex items-center gap-1 text-red-300">
              <X size={12} aria-hidden="true" /> broke
            </span>
          ) : (
            <span className="hidden sm:inline">{layer.tech}</span>
          )}
        </span>
      </div>
      {piece ? (
        <button
          type="button"
          onClick={onRemove}
          disabled={locked}
          aria-label={`Remove "${piece.label}" from ${layer.label}`}
          className="group flex items-start justify-between gap-2 text-left font-mono text-[11px] leading-snug text-text disabled:cursor-default sm:text-[12px]"
        >
          {piece.label}
          {!locked && (
            <X
              size={14}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-muted group-hover:text-text"
            />
          )}
        </button>
      ) : (
        <span className="font-mono text-[11px] text-muted">empty</span>
      )}
    </div>
  );
}

export default function ShipIt() {
  const reduced = useReducedMotion();
  const canDrag = useMediaQuery("(pointer: fine)");
  const [phase, setPhase] = useState("intro"); // intro → build → shipping → failed | shipped → … → done
  const [round, setRound] = useState(0);
  const [pieces, setPieces] = useState(() => piecesFor(0));
  const [slots, setSlots] = useState(EMPTY);
  const [status, setStatus] = useState({});
  const [active, setActive] = useState(-1);
  const [failure, setFailure] = useState(null);
  const [fails, setFails] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState(readBest);
  const [newBest, setNewBest] = useState(false);
  const [sound, setSound] = useState(readSoundOn);
  const startedAt = useRef(0);
  const run = useRef(0); // bumping it cancels a ship animation in flight
  const clean = useRef(true); // this round hasn't had a failed deploy yet
  const slotRefs = useRef({});

  const playing = phase !== "intro" && phase !== "done";
  const editable = phase === "build" || phase === "failed";
  const ready = LAYERS.every((l) => slots[l.id]);
  const byId = Object.fromEntries(pieces.map((p) => [p.id, p]));

  useEffect(() => () => void run.current++, []);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(
      () => setElapsed(performance.now() - startedAt.current),
      100,
    );
    return () => clearInterval(id);
  }, [playing]);

  const loadRound = (index) => {
    clean.current = true;
    setRound(index);
    setPieces(piecesFor(index));
    setSlots(EMPTY);
    setStatus({});
    setFailure(null);
    setActive(-1);
    setPhase("build");
  };

  const start = () => {
    unlockAudio();
    sfx.snap();
    run.current++;
    setFails(0);
    setFirstTry(0);
    setElapsed(0);
    setNewBest(false);
    startedAt.current = performance.now();
    loadRound(0);
  };

  // Any change after a failed deploy clears the error so the visitor can ship again.
  const edit = (change) => {
    if (!editable) return;
    setSlots(change);
    setStatus({});
    setFailure(null);
    setPhase("build");
  };
  const place = (piece) => {
    sfx.snap();
    edit((s) => ({ ...s, [piece.layer]: piece.id }));
  };
  const remove = (layer) => {
    sfx.remove();
    edit((s) => ({ ...s, [layer]: null }));
  };
  const drop = (piece, point) => {
    const rect = slotRefs.current[piece.layer]?.getBoundingClientRect();
    const x = point.x - window.scrollX;
    const y = point.y - window.scrollY;
    if (
      rect &&
      x >= rect.left &&
      x <= rect.right &&
      y >= rect.top &&
      y <= rect.bottom
    )
      place(piece);
  };

  const finish = () => {
    const total = performance.now() - startedAt.current;
    setElapsed(total);
    setPhase("done");
    sfx.finish();
    supernova();
    if (!best || total < best) {
      setBest(total);
      setNewBest(true);
      try {
        localStorage.setItem(BEST_KEY, String(Math.round(total)));
      } catch {
        /* storage unavailable: the best time lasts this visit only */
      }
    }
  };

  // Walk the request through each layer; the first wrong part breaks it there.
  const ship = async () => {
    if (phase !== "build" || !ready) return;
    const id = ++run.current;
    const step = reduced ? 150 : 480;
    setPhase("shipping");
    setStatus({});
    sfx.ship();
    for (let i = 0; i < LAYERS.length; i++) {
      setActive(i);
      await wait(step);
      if (id !== run.current) return;
      const layer = LAYERS[i].id;
      const piece = byId[slots[layer]];
      if (!piece.ok) {
        sfx.fail();
        setStatus((s) => ({ ...s, [layer]: "fail" }));
        setFailure({ layer, why: piece.why });
        setFails((n) => n + 1);
        clean.current = false;
        setActive(-1);
        setPhase("failed");
        return;
      }
      sfx.pass(i);
      setStatus((s) => ({ ...s, [layer]: "pass" }));
    }
    setActive(-1);
    sfx.win();
    shockwave();
    if (clean.current) setFirstTry((n) => n + 1);
    setPhase("shipped");
    await wait(reduced ? 700 : 1400);
    if (id !== run.current) return;
    if (round + 1 < ROUNDS.length) loadRound(round + 1);
    else finish();
  };

  const toggleSound = () => {
    setSoundOn(!sound);
    setSound(!sound);
    if (!sound) {
      unlockAudio();
      sfx.pick();
    }
  };

  const ticket = ROUNDS[round];
  const tray = pieces.filter((p) => !Object.values(slots).includes(p.id));
  const passed = Object.values(status).filter((s) => s === "pass").length;

  return (
    <div className="card overflow-hidden !bg-[#0a0e14]">
      <div className="flex items-center gap-3 whitespace-nowrap border-b border-line bg-raised/80 px-4 py-2.5 font-mono text-xs">
        <span className="h-2 w-2 shrink-0 rounded-full bg-mint" />
        <span className="font-semibold text-mint">ship-it</span>
        {playing && (
          <span className="text-muted">
            {round + 1}/{ROUNDS.length} · {seconds(elapsed)}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          {playing && (
            <button
              type="button"
              onClick={start}
              aria-label="Restart the game"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded px-2 text-muted hover:bg-line hover:text-text"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span className="hidden sm:inline">restart</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? "Mute game sounds" : "Turn game sounds on"}
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-muted hover:bg-line hover:text-text"
          >
            {sound ? (
              <Volume2 size={15} aria-hidden="true" />
            ) : (
              <VolumeX size={15} aria-hidden="true" />
            )}
          </button>
        </span>
      </div>

      {phase === "intro" && (
        <div className="flex flex-col items-center px-6 py-12 text-center sm:py-16">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-mint">
            5 features · about a minute
          </p>
          <h3 className="mt-3 text-3xl font-semibold text-text sm:text-4xl">
            Ship It
          </h3>
          <p className="mt-4 max-w-md text-muted">
            Each feature request needs four parts: UI, API, server and database.
            Pick the right one for each layer and ship. A wrong part breaks in
            production, just like real life.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {LAYERS.map((l) => (
              <span key={l.id} className={`chip ${TONES[l.id].border}`}>
                <LayerTag layer={l.id} />
              </span>
            ))}
          </div>
          <button type="button" onClick={start} className="btn-primary mt-8">
            <Play size={16} aria-hidden="true" className="fill-current" /> Play
          </button>
          <p className="mt-3 font-mono text-[11px] text-muted">
            {best
              ? `your best: ${seconds(best)}`
              : sound
                ? "sound on · mute it with the speaker button"
                : "sound off"}
          </p>
        </div>
      )}

      {playing && (
        <div className="space-y-5 p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={round}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="rounded-xl border border-line bg-surface p-4"
            >
              <p className="font-mono text-[11px] text-muted">
                ticket #{101 + round}
              </p>
              <p className="mt-1 text-lg font-semibold text-text">
                {ticket.ticket}
              </p>
              <p className="text-sm text-muted">{ticket.detail}</p>
            </motion.div>
          </AnimatePresence>

          <div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              {LAYERS.map((layer, i) => (
                <Slot
                  key={layer.id}
                  layer={layer}
                  index={i}
                  piece={byId[slots[layer.id]]}
                  state={status[layer.id]}
                  active={active === i}
                  locked={!editable}
                  onRemove={() => remove(layer.id)}
                  slotRef={(el) => (slotRefs.current[layer.id] = el)}
                />
              ))}
            </div>
            <div
              className="mt-3 h-1 overflow-hidden rounded-full bg-line"
              aria-hidden="true"
            >
              <motion.div
                className={`h-full ${phase === "failed" ? "bg-red-400" : "bg-mint"}`}
                animate={{
                  width: `${((phase === "failed" ? passed + 1 : passed) / LAYERS.length) * 100}%`,
                }}
                transition={{ duration: reduced ? 0 : 0.3 }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={ship}
              disabled={phase !== "build" || !ready}
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              {phase === "shipping" ? (
                "Shipping…"
              ) : phase === "shipped" ? (
                <>
                  Live <Check size={16} aria-hidden="true" />
                </>
              ) : (
                <>
                  <Rocket size={16} aria-hidden="true" /> Ship it
                </>
              )}
            </button>
            <p
              role="status"
              aria-live="polite"
              className="min-w-0 flex-1 text-sm"
            >
              {phase === "failed" && failure ? (
                <span className="flex gap-2 text-red-300">
                  <TriangleAlert
                    size={16}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  <span>
                    Broke at the {LABEL[failure.layer]} layer: {failure.why}{" "}
                    Swap that part and ship again.
                  </span>
                </span>
              ) : phase === "shipped" ? (
                <span className="text-mint">Shipped! The feature is live.</span>
              ) : phase === "shipping" ? (
                <span className="text-muted">Request on its way…</span>
              ) : (
                <span className="text-muted">
                  {ready
                    ? "All four layers set. Ship it!"
                    : canDrag
                      ? "Drag or click one part per layer."
                      : "Tap one part per layer."}
                </span>
              )}
            </p>
          </div>

          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">
              parts
            </p>
            <div className="grid grid-cols-2 gap-2">
              <AnimatePresence>
                {tray.map((piece) => (
                  <Piece
                    key={piece.id}
                    piece={piece}
                    canDrag={canDrag}
                    disabled={!editable}
                    onPlace={place}
                    onDrop={drop}
                  />
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}

      {phase === "done" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center px-6 py-12 text-center sm:py-14"
        >
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-mint">
            all 5 features shipped
          </p>
          <h3 className="mt-3 text-3xl font-semibold text-text sm:text-4xl">
            {rank(fails, elapsed / 1000)}
          </h3>
          <dl className="mt-6 grid w-full max-w-md grid-cols-3 gap-3">
            {[
              ["time", seconds(elapsed)],
              ["first try", `${firstTry}/${ROUNDS.length}`],
              ["broken deploys", fails],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-line bg-surface p-3"
              >
                <dt className="font-mono text-[10px] uppercase text-muted">
                  {label}
                </dt>
                <dd className="mt-1 text-xl font-semibold text-text">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 font-mono text-[11px] text-muted">
            {newBest
              ? "★ new personal best"
              : best
                ? `your best: ${seconds(best)}`
                : ""}
          </p>
          <p className="mt-5 max-w-md text-muted">
            I make these calls every day across React, Node.js and SQL Server.
            Want them made on your product?
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={links.cv}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Download my CV <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => scrollToSection("contact")}
              className="btn-ghost"
            >
              Let&apos;s talk
            </button>
            <button type="button" onClick={start} className="btn-ghost">
              <RotateCcw size={15} aria-hidden="true" /> Play again
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
