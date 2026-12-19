import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ShieldCheck,
  BookOpen,
  MessageSquare,
} from "lucide-react";
import Brand from "@/components/bond/Brand";
import "../bond.css";
import "./about.css";
export const metadata = { title: "About, learning design & privacy" };
export default function AboutPage() {
  return (
    <div className="bond-site about-page">
      <header className="site-nav wrap">
        <Brand />
        <Link href="/learn" className="text-link">
          Lessons <ArrowUpRight size={16} />
        </Link>
      </header>
      <main className="about-content wrap">
        <Link href="/" className="text-link">
          <ArrowLeft size={14} />
          Back to VieHackathon
        </Link>
        <span className="eyebrow">About the workbook</span>
        <h1>About VieHackathon</h1>
        <p className="about-lead">
          VieHackathon is a chemistry workbook with six guided lessons, a
          virtual laboratory, and a notebook. It was built for the AI in
          Education track at RyzeHacks 2026.
        </p>
        <section>
          <BookOpen size={25} />
          <h2>How learning works</h2>
          <p>
            Each of six missions follows the same loop: make a prediction and
            rate your confidence, observe a simulation, explain the evidence,
            then answer a question in a new context. Your notebook records both
            correct and incorrect answers so you can revisit your reasoning.
          </p>
          <p>
            Transfer accuracy uses the latest authored check in each mission.
            Confidence alignment is 100 minus the mean absolute gap between your
            stated confidence and the correctness of your two responses. It is a
            descriptive reflection aid, not a validated assessment or a school
            grade. We have not run a controlled study of learning effectiveness.
          </p>
          <p>
            The next-mission recommendation is a transparent rule: if a recent
            transfer check was incorrect, try an unexplored mission in that
            topic; otherwise, try the next unexplored mission. High-confidence
            mismatches are prompts for investigation, not diagnoses.
          </p>
        </section>
        <section>
          <MessageSquare size={25} />
          <h2>What AI does</h2>
          <p>
            Optional coaching uses Groq with a configurable language model,
            defaulting to GPT-OSS 20B. The server supplies the recorded reaction
            and authored lesson. The coach asks questions about your reasoning
            and gives observation-grounded feedback. It does not control the
            equation or assign your result.
          </p>
          <p>
            When AI is unavailable, VieHackathon labels its response as a lesson
            reference. Your explanation is not automatically marked correct or
            incorrect. AI can make mistakes; use the equation and lesson
            reference to check its reasoning.
          </p>
          <p>
            The open lab automatically explains a selected recorded reaction:
            observations, why the change happens, and the conditions to compare.
            The equation and observations still come from the engine. The
            analyst chat is available for further questions.
          </p>
        </section>
        <section>
          <ShieldCheck size={25} />
          <h2>Your data & privacy</h2>
          <p>
            No name, email, password, or school is required. Your browser stores
            a notebook copy and your language preference. When a Neon PostgreSQL
            database is connected, the server stores entries under a random,
            opaque guest session. The session cookie is HTTP-only; only a hash
            of the token is stored with your entries. Cloud access is limited to
            that guest session.
          </p>
          <p>
            Notebook data includes your prediction, confidence, written
            explanation, transfer response, language, and save time. Clicking an
            AI coaching button sends that prediction and explanation, with
            lesson context, to Groq. Please avoid names or personal information.
            AI replies are not saved in the notebook database. Groq processes
            requests under its own{" "}
            <a
              href="https://groq.com/privacy-policy"
              target="_blank"
              rel="noreferrer"
            >
              privacy policy
            </a>
            .
          </p>
          <p>
            Automatic lab explanations send only the selected chemicals,
            conditions and server reaction record to Groq. They do not send
            notebook writing. Loading an optional YouTube player connects your
            browser to YouTube; preview images are served through this
            application.
          </p>
          <p>
            The server uses the opaque guest session to limit AI requests; these
            rate-limit counters are separate from notebook entries. Hosting
            providers may retain standard service logs. This prototype does not
            include third-party advertising or analytics.
          </p>
          <p>
            You can export your notebook as JSON, print it, or delete its
            entries from this browser and its cloud guest session. Clearing
            cookies loses access to the previous cloud session; export first.
            There is no account recovery or automatic cross-device access.
            Entries are retained until you delete them or the deployment
            operator removes the database; rate-limit counters can be pruned by
            the operator.
          </p>
        </section>
        <section>
          <h2>Science & accessibility</h2>
          <p>
            Simulations are qualitative illustrations at stated conditions.
            Particle models are schematic and are not measurements, molecular
            dynamics, or quantities for performing reactions. The recorded
            dataset determines equations and unknown reactions are labeled
            unverified. All experiments are virtual; do not reproduce them at
            home.
          </p>
          <p>
            The learning studio includes English and Vietnamese lessons,
            keyboard-accessible controls, text descriptions for observations,
            reduced-motion support, and browser text-to-speech when available.
            Speech support and available voices vary by browser. The landing
            page and legacy open lab are in English.
          </p>
          <p>
            Some open-lab reaction videos are related reference footage rather
            than footage of the exact simulated setup. Individual source and
            license information appears beside videos and in the repository’s
            attribution manifest.
          </p>
        </section>
        <div className="about-cta">
          <Link href="/learn" className="button button-dark">
            Back to lessons <ArrowUpRight size={17} />
          </Link>
          <a
            href="https://github.com/ourstorycomic/viehackathon"
            className="text-link"
          >
            Explore the source <ArrowUpRight size={14} />
          </a>
        </div>
      </main>
    </div>
  );
}
