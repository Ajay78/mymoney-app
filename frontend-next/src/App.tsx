const foundationAreas = [
  { number: "01", title: "A clear foundation", description: "A fresh, focused workspace built separately from the existing app." },
  { number: "02", title: "Your data stays yours", description: "This preview contains no personal records, accounts or balances." },
  { number: "03", title: "Built in careful steps", description: "Each module will be introduced, tested and reviewed independently." },
];

export default function App() {
  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="My Money Next home">
          <span className="brand-mark" aria-hidden="true">m</span>
          <span>my money<span className="brand-next"> next</span></span>
        </a>
        <span className="environment-pill">
          <span className="environment-dot" />
          Mock environment
        </span>
      </header>

      <section className="hero" aria-labelledby="page-title">
        <p className="eyebrow">A fresh start, built thoughtfully</p>
        <h1 id="page-title">A clearer relationship with your money starts here.</h1>
        <p className="hero-copy">
          My Money Next is taking shape as a modern, calm and dependable
          personal finance workspace. The foundation comes first; the
          financial modules follow one carefully tested step at a time.
        </p>
        <div className="status-card" role="status" data-testid="foundation-status">
          <span className="status-icon" aria-hidden="true">✓</span>
          <span>
            <strong>Frontend foundation</strong>
            <small>Running locally with synthetic preview content only</small>
          </span>
          <span className="status-label">Starter</span>
        </div>
      </section>

      <section className="principles" aria-label="Foundation principles">
        {foundationAreas.map((area) => (
          <article className="principle-card" key={area.number}>
            <span className="principle-number">{area.number}</span>
            <h2>{area.title}</h2>
            <p>{area.description}</p>
          </article>
        ))}
      </section>

      <footer className="footer">
        <span>My Money Next</span>
        <span>Independent frontend · No account connected</span>
      </footer>
    </main>
  );
}