import { motion } from "framer-motion";
import { reveal } from "../utils/motion";

export default function Section({ id, index, eyebrow, title, children, className = "" }) {
  return (
    <section id={id} className={`relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24 sm:px-8 sm:py-32 ${className}`}>
      <motion.header
        variants={reveal}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        className="mb-12 sm:mb-16"
      >
        <p className="font-mono text-sm text-mint">
          <span className="text-muted">{index} /</span> {eyebrow}
        </p>
        <h2 className="mt-3 text-4xl font-semibold tracking-tight text-text sm:text-5xl">{title}</h2>
      </motion.header>
      {children}
    </section>
  );
}
