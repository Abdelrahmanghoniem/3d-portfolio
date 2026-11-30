export default function Section({ id, title, children, className = "" }) {
  return (
    <section id={id} className={`relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24 sm:px-8 sm:py-32 ${className}`}>
      <header className="mb-10 sm:mb-14">
        <h2 className="text-balance text-4xl font-semibold tracking-tight text-text sm:text-5xl">{title}</h2>
      </header>
      {children}
    </section>
  );
}
