import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Brand from "./Brand";
import LandingExperiment from "./LandingExperiment";
import { missions, topicLabels } from "@/lib/learning";
import "@/app/bond.css";

export default function Landing() {
  return (
    <div className="bond-site">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-nav wrap">
        <Brand />
        <nav aria-label="Main navigation">
          <a href="#lessons">Lessons</a>
          <Link href="/lab">Open laboratory</Link>
          <Link href="/about">About</Link>
        </nav>
        <Link href="/learn" className="nav-start">
          Open study desk <ArrowUpRight size={15} />
        </Link>
      </header>
      <main id="main">
        <section className="landing-intro wrap">
          <div className="landing-intro-copy">
            <p className="section-label">
              A chemistry workbook, in your browser
            </p>
            <h1>
              Chemistry,
              <br />
              within reach.
            </h1>
            <p className="landing-lead">
              Work through a reaction. Write down what you expect. Compare it
              with what happens.
            </p>
            <p className="landing-description">
              Six guided lessons, a virtual laboratory, and a notebook for your
              observations. No equipment or account needed.
            </p>
            <div className="landing-actions">
              <Link href="/learn/blue-mystery" className="button button-dark">
                Start a lesson <ArrowRight size={16} />
              </Link>
              <Link href="/lab" className="text-link">
                Use the open lab <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="course-details">
              <span>Secondary school chemistry</span>
              <span>English / Tiếng Việt</span>
            </div>
          </div>
          <LandingExperiment />
        </section>
        <section className="course-overview wrap" id="approach">
          <div className="overview-heading">
            <span className="section-label">The method</span>
            <h2>Start with your own explanation.</h2>
            <p>
              Each lesson keeps your first prediction alongside your final
              answer, so you can review what changed.
            </p>
          </div>
          <ol className="method-list">
            {[
              [
                "Predict",
                "Choose an outcome and record how confident you are.",
              ],
              [
                "Observe",
                "Run the model. Look at the result, particles, and equation.",
              ],
              [
                "Explain",
                "Write an explanation. Ask the tutor for help if you need it.",
              ],
              ["Apply", "Answer a related question in a different context."],
            ].map(([title, description], index) => (
              <li key={title}>
                <span className="method-number">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="lesson-index wrap" id="lessons">
          <div className="lesson-index-heading">
            <div>
              <span className="section-label">Course contents</span>
              <h2>Six reactions to work through.</h2>
            </div>
            <p>
              About five minutes per lesson.
              <br />
              Work in any order.
            </p>
          </div>
          <div className="landing-lesson-list">
            {missions.map((mission) => (
              <Link
                href={`/learn/${mission.id}`}
                className="landing-lesson"
                key={mission.id}
              >
                <span className="lesson-index-number">{mission.number}</span>
                <div>
                  <span className="lesson-topic">
                    {topicLabels[mission.topic].en}
                  </span>
                  <h3>{mission.title.en}</h3>
                </div>
                <span className="lesson-reagents">
                  {mission.formulas.join(" + ")}
                </span>
                <span className="lesson-time">{mission.minutes} min</span>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
        </section>
        <section className="notebook-introduction wrap">
          <figure className="notebook-specimen">
            <figcaption>
              Notebook extract <span>Sample entry</span>
            </figcaption>
            <div className="specimen-row">
              <span>Prediction</span>
              <p>“Both solutions will stay dissolved.”</p>
              <small>Confidence: 100%</small>
            </div>
            <div className="specimen-row">
              <span>Observation</span>
              <p>A blue solid forms when the solutions are mixed.</p>
            </div>
            <div className="specimen-row">
              <span>Explanation</span>
              <p>
                “Copper and hydroxide ions form a compound that is poorly
                soluble in water.”
              </p>
            </div>
            <div className="specimen-bottom">
              CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄
            </div>
          </figure>
          <div className="notebook-introduction-copy">
            <span className="section-label">A record of your work</span>
            <h2>
              Keep your notes.
              <br />
              Return to the difficult parts.
            </h2>
            <p>
              Your notebook saves predictions, written explanations, confidence
              ratings, and answers to follow-up questions. Review a lesson,
              print your notes, or export a copy.
            </p>
            <p>
              Tutor feedback is optional and uses AI. The lesson’s observations
              and equations are supplied separately from the chemistry dataset.
            </p>
            <Link href="/learn/notebook" className="text-link">
              View your notebook <ArrowRight size={15} />
            </Link>
          </div>
        </section>
        <section className="landing-end wrap">
          <div>
            <span className="section-label">Ready to begin?</span>
            <h2>Take the first lesson.</h2>
          </div>
          <Link href="/learn/blue-mystery" className="button button-dark">
            Start with precipitation <ArrowRight size={16} />
          </Link>
        </section>
      </main>
      <footer className="site-footer wrap">
        <Brand />
        <span>A workbook for chemistry.</span>
        <div>
          <Link href="/about">About & privacy</Link>
          <a
            href="https://github.com/ourstorycomic/viehackathon"
            target="_blank"
            rel="noreferrer"
          >
            Source code <ArrowUpRight size={12} />
          </a>
        </div>
      </footer>
    </div>
  );
}
