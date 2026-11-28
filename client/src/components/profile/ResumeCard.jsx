import { useRef, useState } from "react";
import { api } from "../../api";
import useFlash from "../../hooks/useFlash";
import { formatBytes, formatDate } from "../../utils/format";
import FlashMessage from "../FlashMessage";
import Icon from "../Icon";
import Section from "../Section";

const MAX_BYTES = 5 * 1024 * 1024;

export default function ResumeCard({ resume, onChanged }) {
  const fileInput = useRef(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [flash, setFlash] = useFlash();

  const hasResume = Boolean(resume && resume.filename);

  const onFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // lets the same file be chosen again later
    if (!file) return;

    const ext = file.name.toLowerCase().split(".").pop();
    if (ext !== "pdf" && ext !== "docx") return setFlash("error", "Choose a PDF or DOCX file.");
    if (file.size > MAX_BYTES) return setFlash("error", "That file is larger than 5 MB.");

    setBusy(true);
    setFlash("error", "");
    try {
      const body = new FormData();
      body.append("resume", file);
      const res = await api.upload("/student/resume", body);
      if (res.warning) setFlash("warn", res.warning);
      else setFlash("success", "Resume uploaded");
      onChanged();
    } catch (err) {
      setFlash("error", err.message);
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    try {
      await api.download("/student/resume/download", resume.filename);
    } catch (err) {
      setFlash("error", err.message);
    }
  };

  const remove = async () => {
    try {
      await api.del("/student/resume");
      setConfirming(false);
      setFlash("success", "Resume deleted");
      onChanged();
    } catch (err) {
      setFlash("error", err.message);
    }
  };

  return (
    <Section
      id="resume"
      title="Resume"
      description="Upload a PDF or DOCX up to 5 MB. You need a resume to apply, and the Resume Analyzer reads it for your skills."
    >
      <input
        ref={fileInput}
        type="file"
        hidden
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={onFile}
      />

      {hasResume ? (
        <div className="file-card">
          <div className="file-icon">
            <Icon name="analyzer" size={22} />
          </div>
          <div className="file-meta">
            <div className="row-title">{resume.filename}</div>
            <div className="row-sub">
              {formatBytes(resume.size)} · Uploaded {formatDate(resume.uploadedAt)}
            </div>
          </div>
          <div className="file-actions">
            {confirming ? (
              <div className="confirm-row">
                <span>Delete this resume?</span>
                <button className="btn btn-danger btn-small" onClick={remove}>
                  Delete
                </button>
                <button className="btn btn-quiet btn-small" onClick={() => setConfirming(false)}>
                  Keep
                </button>
              </div>
            ) : (
              <>
                <button className="btn btn-quiet btn-small" onClick={download}>
                  <Icon name="download" size={16} /> Download
                </button>
                <button className="btn btn-quiet btn-small" onClick={() => fileInput.current.click()} disabled={busy}>
                  <Icon name="upload" size={16} /> {busy ? "Uploading…" : "Replace"}
                </button>
                <button className="btn btn-quiet btn-small" onClick={() => setConfirming(true)}>
                  <Icon name="trash" size={16} /> Delete
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="empty">
          <h3>No resume yet</h3>
          <p>Applying to a job needs a resume. Upload yours to get started.</p>
          <button className="btn btn-primary" onClick={() => fileInput.current.click()} disabled={busy}>
            <Icon name="upload" size={16} /> {busy ? "Uploading…" : "Upload resume"}
          </button>
        </div>
      )}

      <div className="form-actions">
        <FlashMessage flash={flash} />
      </div>
    </Section>
  );
}