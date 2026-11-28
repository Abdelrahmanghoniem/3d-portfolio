import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { links, profile } from "../constants";
import { reveal } from "../utils/motion";
import { Magnetic } from "./ui";

// Types each role out, pauses, deletes it, moves on to the next.
function Typewriter({ words }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(reduce ? words[0] : "");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduce) return;
    const word = words[index];
    let delay = deleting ? 35 : 70;
    if (!deleting && text === word) delay = 1800;
    if (deleting && text === "") delay = 300;

    const id = setTimeout(() => {
      if (!deleting && text === word) setDeleting(true);
      else if (deleting && text === "") {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      } else setText(word.slice(0, text.length + (deleting ? -1 : 1)));
    }, delay);
    return () => clearTimeout(id);
  }, [text, deleting, index, words, reduce]);

  return (
    <span>
      <span className="sr-only">{profile.role}</span>
      <span aria-hidden="true">
        {text}
        <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-mint" />
      </span>
    </span>
  );
}

export default function Hero() {
  return (
    <section id="top" className="relative flex min-h-[100svh] items-end pb-20 pt-28 lg:items-center lg:pb-0">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
        <motion.div initial="hidden" animate="show" className="max-w-2xl">
          <motion.p
            variants={reveal}
            custom={0}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/90 px-3 py-1 font-mono text-xs text-muted"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
            </span>
            {profile.status}
          </motion.p>

          <motion.h1
            variants={reveal}
            custom={1}
            className="mt-6 text-5xl font-semibold leading-[1.02] tracking-tight text-text sm:text-7xl"
          >
            Abdelrahman
            <br />
            <span className="text-gradient">Ghoniem</span>
          </motion.h1>

          <motion.p
            variants={reveal}
            custom={2}
            className="mt-4 h-6 font-mono text-sm uppercase tracking-[0.2em] text-mint"
          >
            <Typewriter words={profile.roles} />
          </motion.p>

          <motion.p variants={reveal} custom={3} className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            {profile.pitch}
          </motion.p>

          <motion.div variants={reveal} custom={4} className="mt-10 flex flex-wrap gap-3">
            <Magnetic>
              <a href="#projects" className="btn-primary">
                See my work
              </a>
            </Magnetic>
            <Magnetic>
              <a href="#contact" className="btn-ghost">
                Get in touch
              </a>
            </Magnetic>
            <Magnetic>
              <a href={links.cv} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                Résumé ↗
              </a>
            </Magnetic>
          </motion.div>

          <motion.p variants={reveal} custom={5} className="mt-8 hidden font-mono text-xs text-muted lg:block">
            psst… the 3D is interactive: click it, double-click it, drag it.
          </motion.p>
        </motion.div>
      </div>

      <a
        href="#about"
        aria-label="Scroll to about"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 font-mono text-xs text-muted transition-colors hover:text-text lg:block"
      >
        scroll ↓
      </a>
    </section>
  );
}
