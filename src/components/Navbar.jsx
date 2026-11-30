import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { links, navLinks } from "../constants";
import { useActiveSection } from "../hooks";
import { emit, EVENTS } from "../utils/events";
import { shortcut } from "../utils/platform";

const ids = navLinks.map((l) => l.id);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(ids);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-colors duration-300 ${
        scrolled || open ? "border-b border-line bg-ink/95" : "border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8" aria-label="Main">
        <a href="#top" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="font-semibold text-text">Abdelrahman Ghoniem</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <li key={link.id}>
              <a
                href={`#${link.id}`}
                aria-current={active === link.id ? "true" : undefined}
                className={`rounded-md px-3 py-2 text-sm transition-colors ${
                  active === link.id ? "text-mint" : "text-muted hover:text-text"
                }`}
              >
                {link.title}
              </a>
            </li>
          ))}
          <li className="ml-2">
            <button
              type="button"
              onClick={() => emit(EVENTS.palette)}
              aria-label="Open command menu"
              className="rounded-md border border-line px-2 py-1 font-mono text-xs text-muted transition-colors hover:border-mint/60 hover:text-mint"
            >
              {shortcut("K")}
            </button>
          </li>
          <li className="ml-2">
            <a href={links.cv} target="_blank" rel="noopener noreferrer" className="btn-ghost min-h-[40px] py-2 text-sm">
              Résumé <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </li>
        </ul>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-md text-text md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-3 w-5">
            <span
              className={`absolute left-0 top-0 h-0.5 w-5 bg-current transition-transform ${open ? "translate-y-[5px] rotate-45" : ""}`}
            />
            <span
              className={`absolute bottom-0 left-0 h-0.5 w-5 bg-current transition-transform ${open ? "-translate-y-[5px] -rotate-45" : ""}`}
            />
          </span>
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-line px-4 pb-6 pt-2 md:hidden">
          <ul className="flex flex-col">
            {navLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={() => setOpen(false)}
                  className={`block py-3 text-lg ${active === link.id ? "text-mint" : "text-text"}`}
                >
                  {link.title}
                </a>
              </li>
            ))}
          </ul>
          <a href={links.cv} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-3">
            Résumé <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      )}
    </header>
  );
}
