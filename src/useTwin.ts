import { useEffect, useState } from "react";
import { minimumGames, twinLevel, type Twin } from "../chess/twin";
import { runJob } from "./engine";

export function useTwin(
  setLevel: React.Dispatch<React.SetStateAction<number>>,
) {
  const [twin, setTwin] = useState<Twin>();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let pending: AbortController | undefined;
    async function refresh() {
      pending?.abort();
      pending = new AbortController();
      const { signal } = pending;
      let model: Twin | undefined;
      try {
        model = await runJob("train", null, signal);
      } catch {
        if (signal.aborted) return;
      }
      if (signal.aborted) return;
      setTwin(model);
      setUnavailable(!model);
      if (!model || model.games < minimumGames)
        setLevel((current) => (current === twinLevel ? 1 : current));
    }
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(refresh, 100);
    }
    void refresh();
    window.addEventListener("mistichess:history", schedule);
    window.addEventListener("mistichess:grades", schedule);
    return () => {
      clearTimeout(timer);
      pending?.abort();
      window.removeEventListener("mistichess:history", schedule);
      window.removeEventListener("mistichess:grades", schedule);
    };
  }, [setLevel]);
  return { twin, unavailable };
}
