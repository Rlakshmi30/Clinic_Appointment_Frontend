import { useEffect, useState } from "react";

/** Keeps time-based appointment actions current while the page stays open. */
export function useCurrentTime() {
  const [now, setNow] = useState(0);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();

    const intervalId = window.setInterval(update, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return now;
}
