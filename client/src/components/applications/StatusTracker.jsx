import { statusLabel } from "../../utils/format";

const FLOW = ["applied", "under_review", "shortlisted", "interview", "hired"];

// Shows how far an application has got. A rejected application stops at the last step it reached.
export default function StatusTracker({ status, history = [] }) {
  const reachedIdx = (list) => Math.max(-1, ...list.map((s) => FLOW.indexOf(s)));
  const rejected = status === "rejected";

  const lastIdx = rejected ? reachedIdx(history.map((h) => h.status)) : FLOW.indexOf(status);
  const steps = rejected ? FLOW.slice(0, Math.max(lastIdx, 0) + 1) : FLOW;

  return (
    <ol className="tracker" aria-label="Application progress">
      {steps.map((s, i) => {
        // Steps before the latest one are done; the latest is "current" unless the journey has ended
        const ended = rejected || status === "hired";
        const state = i < lastIdx ? "done" : i === lastIdx ? (ended ? "done" : "current") : "pending";
        return (
          <li key={s} className={`track-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="track-dot" aria-hidden="true" />
            <span className="track-label">{statusLabel(s)}</span>
          </li>
        );
      })}
      {rejected && (
        <li className="track-step rejected" aria-current="step">
          <span className="track-dot" aria-hidden="true" />
          <span className="track-label">{statusLabel("rejected")}</span>
        </li>
      )}
    </ol>
  );
}