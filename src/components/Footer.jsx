import { links } from "../constants";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© {new Date().getFullYear()} Abdelrahman Ghoniem</p>
        <ul className="flex gap-6">
          <li>
            <a href={links.github} target="_blank" rel="noopener noreferrer" className="inline-block py-2 transition-colors hover:text-text">
              GitHub
            </a>
          </li>
          <li>
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="inline-block py-2 transition-colors hover:text-text">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={`mailto:${links.email}`} className="inline-block py-2 transition-colors hover:text-text">
              Email
            </a>
          </li>
          <li>
            <a href={links.cv} target="_blank" rel="noopener noreferrer" className="inline-block py-2 transition-colors hover:text-text">
              Résumé
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
