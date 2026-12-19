import { about } from "@/lib/content";
import { T } from "./T";
import Team from "./Team";

export default function About() {
  return (
    <section className="about section" data-section="about" data-theme="vermillion">
      <div className="wrap">
        <header className="sec-head">
          <span className="mono sec-num">01</span>
          <span className="mono sec-label">
            <T t={about.label} />
          </span>
          <span className="rule" data-rule />
        </header>

        <div className="about-grid">
          <div className="about-figure" data-reveal>
            <div className="big-num" aria-label="60">
              <span data-count="60">60</span>
            </div>
            <div className="about-figure-meta mono">
              <span>
                <T t={about.years} />
              </span>
              <span className="gen">
                <b>III</b> <T t={about.generation} />
              </span>
            </div>
          </div>

          <div className="about-copy">
            <h2 className="display" data-split>
              <T t={about.title} split />
            </h2>
            <p className="lead" data-reveal>
              <T t={about.lead} />
            </p>
            <div className="licence" data-reveal>
              <span className="mono licence-label">
                <T t={about.licenceLabel} />
              </span>
              <span className="licence-no mono">{about.licence}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The people get a screen of their own, after the story. */
export function TeamSection() {
  return (
    <section className="team section" data-section="team" data-theme="vermillion">
      <div className="wrap team-shell">
        <header className="sec-head">
          <span className="mono sec-num">01</span>
          <span className="mono sec-label">
            <T t={about.team} />
          </span>
          <span className="rule" data-rule />
        </header>
        <Team />
      </div>
    </section>
  );
}
