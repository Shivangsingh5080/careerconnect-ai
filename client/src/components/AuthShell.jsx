import Brand from "./Brand";
import Icon from "./Icon";

// Shared frame for the sign-in and sign-up pages.
// The left panel shows the product at work: a job, a match score and the skills that matched.
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth-aside">
        <Brand />

        <div className="auth-pitch">
          <h2>Connecting Talent with Opportunities Through AI.</h2>
          <p>Upload your resume. We read your skills and rank every opening by how well it fits you.</p>

          <div className="match-card" role="img" aria-label="Example of a job with a 92 percent match">
            <div className="match-top">
              <div>
                <div className="match-title">Frontend Developer Intern</div>
                <div className="match-meta">PixelCraft Studios · Remote</div>
              </div>
              <span className="match-score">92% match</span>
            </div>
            <div className="chips">
              <span className="chip chip-hit">
                <Icon name="check" size={12} /> react
              </span>
              <span className="chip chip-hit">
                <Icon name="check" size={12} /> javascript
              </span>
              <span className="chip chip-hit">
                <Icon name="check" size={12} /> css
              </span>
              <span className="chip chip-miss">tailwind css</span>
            </div>
            <div className="match-note">Example match. Your results come from your own skills.</div>
          </div>
        </div>

        <div className="auth-foot">Built for students and fresh graduates.</div>
      </aside>

      <main className="auth-main">
        <div className="auth-form">
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          <h1>{title}</h1>
          <p className="auth-sub">{subtitle}</p>
          {children}
          <p className="auth-switch">{footer}</p>
        </div>
      </main>
    </div>
  );
}