import { useCallback, useState } from "react";
import { toggleSave } from "../utils/jobActions";

// Shared behaviour for pages that show a list of job cards:
// which job is open in the pop-up, saving from a card, and applying changes made inside the pop-up.
// `change(id, patch)` is supplied by the page (it decides, for example, to drop an un-saved job).
export default function useJobList(change, onError) {
  const [openJob, setOpenJob] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const close = useCallback(() => setOpenJob(null), []);

  const onToggleSave = async (job) => {
    setSavingId(job._id);
    try {
      const isSaved = await toggleSave(job);
      change(job._id, { isSaved });
    } catch (err) {
      onError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return { openJob, setOpenJob, close, onToggleSave, savingId, onDetailChanged: change };
}