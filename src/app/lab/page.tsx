import "./lab.css";

export default function LabPage() {
  return (
    <main className="lab-shell">
      <aside className="chemical-register" aria-label="Chemical shelf">
        <div className="chemical-register-heading">
          <div>
            <h2>Chemicals</h2>
            <span>Shelf</span>
          </div>
        </div>
        <div className="chemical-register-body">
          <p className="lab-slot">The shelf mounts here.</p>
        </div>
      </aside>
      <section className="lab-stage" aria-label="Bench">
        <div className="lab-beaker-slot">The beaker mounts here.</div>
        <section className="reaction-result-note" aria-label="Equation">
          <header>
            <div>
              <span>RESULT</span>
              <h2>Waiting for a reaction</h2>
            </div>
          </header>
          <div className="reaction-result-content">
            <div className="reaction-equation">
              <span>Equation</span>
              <strong>—</strong>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
