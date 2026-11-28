import { useCallback, useEffect, useRef, useState } from "react";

// A short message such as "Saved" or an error. Success messages clear themselves;
// errors and warnings stay until the next action so they are not missed.
export default function useFlash(ms = 4000) {
  const [flash, setFlashState] = useState(null);
  const timer = useRef(null);

  const setFlash = useCallback(
    (type, text) => {
      clearTimeout(timer.current);
      setFlashState(text ? { type, text } : null);
      if (type === "success") timer.current = setTimeout(() => setFlashState(null), ms);
    },
    [ms]
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return [flash, setFlash];
}