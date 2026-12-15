# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Recruiters and HR** screening a full-stack candidate. Often on a phone or a work laptop, often opened from LinkedIn or a CV link, deciding in under a minute whether to pass the candidate on. They need role, stack, experience and a way to reach him, without technical decoding.
- **CTOs and engineering leads** deciding whether to interview. They look for evidence of engineering judgment, real shipped work and how he works, and they reward craft and penalise gimmicks.

Employers: remote/international and Egypt/regional roles, equally.

## Product Purpose

Personal portfolio of Abdelrahman Ghoniem, Full-Stack Software Engineer (Cairo, Egypt). It exists to get him interviews: a visitor should leave knowing what he builds, how he works, and how to contact him or download his CV. Success is a contact message, a CV download, or a LinkedIn visit.

## Positioning

**AI-native full-stack engineer.** He ships production React, Node.js and SQL Server apps end to end, and builds AI tooling into the workflow itself (MCP servers, AI skills, prompt and token optimization) to deliver faster and cheaper. Evidence from his CV: about 30% faster delivery, about 67% lower AI tooling costs, an AI skill that turns hand-drawn sketches into screens, and a ~10 work-day module process cut to ~4 hours. The site itself was pair-programmed with Claude Code.

## Operating Context

- Visitors arrive from LinkedIn, a CV PDF, or a job application. The site is linked from his CV and LinkedIn posts.
- The CV is a public Google Drive file; the site links to it (`links.cv` in `src/constants/index.js`). Keep the site's content consistent with the CV.
- Deployed on Vercel from the `main` branch: https://abdelrahman-ghoniem.vercel.app (old address 3d-portfolio-three-ebon-53.vercel.app still works).

## Capabilities and Constraints

- Stack: React 18, Vite 5, Tailwind 3, framer-motion, @react-three/fiber + three (custom particle shader), @react-three/postprocessing, EmailJS for the contact form.
- Content lives in `src/constants/index.js` (single source).
- **Features to keep (reworked, not removed):** the interactive 3D particle scene; the working terminal and the Ctrl/⌘+K command palette; the contact form.
- **Contact form must actually deliver email.** Known bug: the live build has no EmailJS keys, so it falls back to opening the visitor's mail client. Keys are build-time env vars (`VITE_APP_EMAILJS_SERVICE_ID`, `VITE_APP_EMAILJS_TEMPLATE_ID`, `VITE_APP_EMAILJS_PUBLIC_KEY`) set in Vercel; `.env` stays untracked.
- **Undecided:** whether the "Ship It" full-stack game (built, unpublished) stays in the redesign.
- Windows is the main visitor OS: shortcuts show Ctrl, not ⌘, except on macOS.
- Must perform on weak laptops and phones; the particle scene already degrades quality automatically.

## Brand Commitments

- Name: Abdelrahman Ghoniem. Title: Full-Stack Software Engineer. Current role: Fullstack Software Engineer at First Information & Technology Solutions (Mar 2025 – present).
- Voice: plain, confident, concise; no buzzword stacks.
- **Non-compete:** never name clients (e.g. the petroleum and steel companies he works for), internal products or modules, or company-confidential details. Describe client work generically ("enterprise systems in the energy and manufacturing sectors"). No private/company projects.
- Never add skills, tools or claims that are not on his CV or confirmed by him (an inferred "Azure" claim had to be removed once).

## Evidence on Hand

- CV: `C:\Users\Admin\Desktop\CV\Abdelrahman_Ghoniem_CV_2026-11.docx`, hosted on the site itself at `public/Abdelrahman-Ghoniem-CV.pdf`.
- Experience bullets, skills, courses and education in `src/constants/index.js`, aligned with the CV.
- Public projects: SQL-MCP (personal MCP server, no public repo confirmed), Sprint Minds e-commerce (GitHub: Abdelrahmanghoniem/E-Commerce_Mern), Data Cleansing System (graduation project, grade B+), this portfolio (GitHub: Abdelrahmanghoniem/3d-portfolio).
- Asset: `src/assets/SprintMinds.png` screenshot. No headshot, testimonials, client logos or case-study metrics beyond the CV exist; do not fabricate them.
- Links: GitHub Abdelrahmanghoniem, LinkedIn abdelrahman-ghoniem-827710263, email abdelrahman.gh2002@gmail.com.

## Product Principles

1. **Evidence over adjectives.** Every claim on the page maps to a CV fact, a shipped project, or something the visitor can try.
2. **Recruiter in 30 seconds, CTO in 3 minutes.** Role, stack, positioning and contact are obvious immediately; depth (terminal, 3D, projects) rewards the curious without blocking the skimmer.
3. **Show the AI-native workflow, don't just state it.** Interactions should demonstrate how he builds, not decorate.
4. **Every interaction must work.** A broken form or janky 3D costs more than it impresses.
5. **Confidential by default.** Generic descriptions of client work; nothing that breaches the non-compete.

## Accessibility & Inclusion

Keyboard-operable throughout, respects prefers-reduced-motion (3D and animations degrade), readable contrast on the dark theme, usable at 375px width.
