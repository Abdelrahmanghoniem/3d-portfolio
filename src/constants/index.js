import { SprintMinds } from "../assets";

// Single source for every link on the site.
export const links = {
  email: "abdelrahman.gh2002@gmail.com",
  github: "https://github.com/Abdelrahmanghoniem",
  linkedin: "https://www.linkedin.com/in/abdelrahman-ghoniem-827710263",
  cv: "https://drive.google.com/file/d/11_5Vwgygn784gpFzRrxm4unp2w_q10ri/view?usp=drive_link",
};

export const navLinks = [
  { id: "about", title: "About" },
  { id: "experience", title: "Experience" },
  { id: "skills", title: "Skills" },
  { id: "projects", title: "Projects" },
  { id: "contact", title: "Contact" },
];

// Each section morphs the background particles into its own shape (see canvas/shapes.js, same order).
export const sceneSections = [
  { id: "top", shape: "systems core" },
  { id: "about", shape: "initials" },
  { id: "experience", shape: "timeline helix" },
  { id: "skills", shape: "full stack" },
  { id: "projects", shape: "torus knot" },
  { id: "contact", shape: "globe · Cairo" },
];

// Colour themes for the particles: [main, secondary, sparkle].
export const particleThemes = [
  { name: "aurora", colors: ["#5eead4", "#818cf8", "#fbbf24"] },
  { name: "ember", colors: ["#fb923c", "#f43f5e", "#fde68a"] },
  { name: "neon", colors: ["#60a5fa", "#e879f9", "#a3e635"] },
  { name: "mono", colors: ["#e6edf3", "#8b95a5", "#5eead4"] },
  { name: "claude", colors: ["#d97757", "#f4e4d4", "#e8a87c"] },
];

// "Claude mode": how I build with Claude, shown in the navbar badge panel.
export const claude = {
  color: "#d97757",
  theme: "claude",
  headline: "I build with Claude every day",
  points: [
    "Led my team onto AI-assisted workflows: about 30% faster delivery",
    "Built an AI skill that turns hand-drawn sketches into screens",
    "Connected SQL Server and ClickUp to AI tools with MCP servers",
    "Cut AI tooling costs ~67% with prompt and token optimization",
    "This portfolio was pair-programmed with Claude Code",
  ],
};

export const profile = {
  name: "Abdelrahman Ghoniem",
  role: "Full-Stack Software Engineer",
  roles: [
    "Full-Stack Software Engineer",
    "React & Node.js developer",
    "Legacy-to-web modernizer",
    "AI-assisted engineering",
    "MCP & AI tooling builder",
  ],
  location: "Cairo, Egypt",
  status: "Fullstack Software Engineer · First Information & Technology Solutions",
  pitch:
    "I build and ship production web apps end to end with React, Node.js and SQL Server, and bring AI-assisted tooling into everyday development.",
};

// Content below comes from my CV. Client work is covered by agreements, so it's described, never shown.
export const about = [
  "Full-stack engineer specializing in React, Node.js and the MERN stack. I ship production web apps end to end, from database design to deployment, for enterprise clients in petroleum and steel manufacturing.",
  "I enjoy modernizing legacy systems and weaving AI-assisted tooling into everyday development, and I help my team adopt it too.",
];

export const highlights = [
  { label: "Focus", value: "Production web apps, end to end", target: "experience" },
  { label: "Stack", value: "React · Node.js · SQL Server", target: "skills" },
  { label: "AI tooling", value: "Claude, Cursor & MCP", target: "claude" },
  { label: "Based in", value: "Cairo, Egypt", target: "contact" },
];

export const experiences = [
  {
    role: "Fullstack Software Engineer",
    company: "First Information & Technology Solutions",
    date: "Mar 2025 — Present",
    current: true,
    points: [
      "Led adoption of Cursor IDE and AI-enabled workflows, cutting development time by 30%.",
      "Migrated 3 legacy Visual C++/MFC desktop apps to a browser-based React 19 + Node.js stack.",
      "Built an AI skill that turns hand-drawn sketches into frontend screens: ~4 hours down to 3 prompts.",
      "Automated report and lifecycle-module generation with AI tooling: ~10 work-days down to ~4 hours.",
      "Cut AI tooling costs by ~67% for a 4-person team with prompt and token optimization.",
      "Built SQL Server and ClickUp MCP integrations, turning 700 UI buttons into organized subtasks.",
      "Led full-stack delivery across 5+ concurrent enterprise projects, coordinated in ClickUp.",
    ],
    stack: ["React", "Node.js", "SQL Server", "Cursor IDE", "Claude", "MCP servers"],
  },
];

export const learning = [
  {
    title: "B.Sc. Computer Science, Information Systems",
    issuer: "MTI University",
    date: "Aug 2024",
    notes: ["Graduation project: Data Cleansing System (B+)"],
  },
  {
    title: "AI For Backend Engineers (Go, Node.js, Laravel)",
    issuer: "Course",
    date: "Dec 2025",
    notes: ["AI features in backend services"],
  },
  {
    title: "MERN Stack Development",
    issuer: "Wxora",
    date: "Oct 2024",
    notes: ["MongoDB, Express, React and Node.js end to end"],
  },
  {
    title: "JavaScript Algorithms & Data Structures",
    issuer: "freeCodeCamp",
    date: "Jul 2023",
    notes: ["Algorithms and data structures in JavaScript"],
  },
];

export const skillGroups = [
  {
    title: "Frontend",
    tone: "mint",
    skills: ["React", "Next.js", "JavaScript", "TypeScript", "Tailwind CSS", "Bootstrap", "Three.js"],
  },
  {
    title: "Backend",
    tone: "indigo",
    skills: ["Node.js", "Express", "REST APIs", "Microservices", "Prisma"],
  },
  {
    title: "Databases",
    tone: "amber",
    skills: ["SQL Server", "MongoDB", "MySQL"],
  },
  {
    title: "AI Engineering",
    tone: "claude",
    skills: ["Claude", "Cursor IDE", "MCP servers", "AI skills & rules", "Agentic AI patterns", "Token optimization"],
  },
  {
    title: "Testing & Quality",
    tone: "mint",
    skills: ["Playwright", "Test automation", "Unit testing", "Postman"],
  },
  {
    title: "DevOps & Tools",
    tone: "indigo",
    skills: ["Docker", "CI/CD", "Git", "GitHub", "ClickUp", "Figma"],
  },
  {
    title: "Security & Practices",
    tone: "amber",
    skills: ["SQL injection prevention", "Input validation", "Agile / Scrum", "OOP", "System design"],
  },
];

export const projects = [
  {
    name: "SQL-MCP",
    kind: "Personal tool · Dec 2025",
    description:
      "A local Model Context Protocol server that lets Cursor AI query SQL Server safely, with SQL-injection protection, input validation and per-environment database config.",
    tags: ["Node.js", "SQL Server", "MCP servers", "Input validation"],
    visual: "nodes",
  },
  {
    name: "Sprint Minds E-commerce",
    kind: "Personal · 2024",
    description:
      "Responsive MERN store: React + Bootstrap front end, Express API, MongoDB for 100+ products, and APIs tested in Postman.",
    tags: ["React", "Bootstrap", "Express", "MongoDB", "Postman"],
    image: SprintMinds,
    source: "https://github.com/Abdelrahmanghoniem/E-Commerce_Mern/",
  },
  {
    name: "Data Cleansing System",
    kind: "Graduation project · B+",
    description:
      "Web system that strips outliers, duplicates and invalid formats, cutting manual processing time by 50%. Flask/FastAPI + MongoDB backend, Figma prototypes.",
    tags: ["Python", "FastAPI", "MongoDB", "Figma"],
    visual: "grid",
  },
  {
    name: "This portfolio",
    kind: "Personal · 2026",
    description:
      "React + Three.js site with a custom particle shader, a working terminal, and a bug-hunt race against Claude.",
    tags: ["React", "Three.js", "Tailwind CSS", "Claude"],
    visual: "waves",
    source: "https://github.com/Abdelrahmanghoniem/3d-portfolio",
    live: "https://3d-portfolio-three-ebon-53.vercel.app/",
  },
];
