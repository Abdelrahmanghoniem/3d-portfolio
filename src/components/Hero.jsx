import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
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
    <section id="top" className="relative flex min-h-0 items-end pb-14 pt-24 sm:pb-20 sm:pt-28 lg:min-h-[100svh] lg:items-center lg:pb-0">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
        <motion.div initial="hidden" animate="show" className="max-w-2xl">
          <motion.h1
            variants={reveal}
            custom={0}
            className="text-5xl font-semibold leading-[1.02] tracking-tight text-text sm:text-7xl"
          >
            Abdelrahman
            <br />
            <span className="text-mint">Ghoniem</span>
          </motion.h1>

          <motion.p variants={reveal} custom={1} className="mt-5 h-7 text-lg font-medium text-mint sm:text-xl">
            <Typewriter words={profile.roles} />
          </motion.p>

          <motion.p variants={reveal} custom={2} className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted">
            {profile.pitch}
          </motion.p>

          <motion.p variants={reveal} custom={3} className="mt-5 flex items-start gap-2.5 text-sm text-muted">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-mint" aria-hidden="true" />
            <span>
              Currently <span className="text-text">{profile.status.replace(" · ", " at ")}</span>
            </span>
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
                Résumé <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </Magnetic>
          </motion.div>

          <motion.p variants={reveal} custom={5} className="mt-8 hidden text-sm text-muted lg:block">
            psst… the 3D is interactive: click it, double-click it, drag it.
          </motion.p>
        </motion.div>
      </div>

      <a
        href="#about"
        aria-label="Scroll to about"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-1.5 text-sm text-muted transition-colors hover:text-text lg:flex"
      >
        Scroll <ArrowDown size={14} aria-hidden="true" />
      </a>
    </section>
  );
}
