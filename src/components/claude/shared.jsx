import { AnimatePresence, motion } from "framer-motion";
import Spark from "./Spark";
import { MOVE_SECONDS } from "./stage";

// Minimal syntax colouring for the mock editors (JS/JSX, Playwright and T-SQL keywords).
const KEYWORDS =
  "export|function|return|const|let|await|async|test|expect|if|for|new|import|from|UPDATE|SET|FROM|JOIN|ON|WHERE|SELECT|AS";
const TOKEN = new RegExp(
  `(\\/\\/.*$|--.*$|'[^']*'|"[^"]*"|\`[^\`]*\`|\\b(?:${KEYWORDS})\\b|<\\/?[A-Z][A-Za-z]*|\\b\\d+(?:\\.\\d+)?\\b)`,
  "g",
);
const IS_KEYWORD = new RegExp(`^(${KEYWORDS})$`);

export function Code({ text }) {
  return text.split(TOKEN).map((part, i) => {
    if (!part) return null;
    let cls = "text-text/90";
    if (/^(\/\/|--)/.test(part)) cls = "text-muted";
    else if (/^['"`]/.test(part)) cls = "text-mint";
    else if (/^<\/?[A-Z]/.test(part)) cls = "text-claude";
    else if (/^\d/.test(part)) cls = "text-amber";
    else if (IS_KEYWORD.test(part)) cls = "text-indigo";
    return (
      <span key={i} className={cls}>
        {part}
      </span>
    );
  });
}

// The "Claude" cursor: an orange arrow with a name tag, like a collaborator's cursor in a shared editor.
// With `onGrab`, visitors can grab the arrow and drag it around; `held` makes it follow the pointer instantly.
export function AgentCursor({ x, y, flip, flipY, bubble, clickKey, onPoke, onGrab, held, shield, label = "Claude" }) {
  const side = flip ? "right-1" : "left-5";
  return (
    <motion.div
      className="pointer-events-none absolute left-0 top-0 z-20"
      initial={false}
      animate={{ x, y, scale: held ? 1.15 : 1 }}
      transition={held ? { duration: 0 } : { duration: MOVE_SECONDS, ease: [0.45, 0, 0.2, 1] }}
    >
      {/* Shield: Claude can't be grabbed for a moment after breaking free. */}
      <AnimatePresence>
        {shield && (
          <motion.span
            className="absolute -left-3 -top-3 h-10 w-10 rounded-full border-2 border-indigo bg-indigo/10 shadow-[0_0_14px_#818cf8]"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [1, 1.12, 1], opacity: 1 }}
            exit={{ scale: 1.6, opacity: 0 }}
            transition={{ duration: 0.6, repeat: Infinity }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {clickKey > 0 && (
          <motion.span
            key={clickKey}
            className="absolute -left-4 -top-4 h-8 w-8 rounded-full border-2 border-claude"
            initial={{ scale: 0.3, opacity: 1 }}
            animate={{ scale: 1.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={onPoke}
        onPointerDown={onGrab}
        aria-label={onGrab ? "Claude's cursor: drag it away to slow Claude down" : "Say hi to the Claude cursor"}
        // When grabbable, a ~70px invisible catch zone surrounds the arrow, with a faint ring on hover.
        className={`pointer-events-auto block touch-none rounded-full ${
          onGrab
            ? `-m-6 p-6 transition-colors hover:bg-claude/10 hover:ring-1 hover:ring-claude/40 ${held ? "cursor-grabbing" : "cursor-grab"}`
            : "-m-2 cursor-pointer p-2"
        }`}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          className="drop-shadow-[0_2px_6px_rgba(217,119,87,0.6)]"
          aria-hidden="true"
        >
          <path
            d="M3 2 L20 11 L12.5 13 L9 21 Z"
            fill="#d97757"
            stroke="#fff6ee"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <span
        className={`absolute top-5 flex items-center gap-1 whitespace-nowrap rounded-md bg-claude px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink shadow ${side}`}
      >
        <Spark size={10} color="#06080c" /> {label}
      </span>
      <AnimatePresence>
        {bubble && (
          <motion.span
            key={bubble}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`absolute w-max max-w-[230px] rounded-lg border border-claude/40 bg-ink/95 px-2.5 py-1.5 font-mono text-[11px] leading-4 text-text shadow-xl ${side} ${
              flipY ? "bottom-3" : "top-11"
            }`}
          >
            {bubble}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
