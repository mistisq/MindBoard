import type { Task } from "../chess/coach";
import type { Inputs, Outputs } from "./jobs";

let service: Worker | undefined;
export async function runJob<K extends keyof Inputs>(
  kind: K,
  data: Inputs[K],
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const worker = (service ??= new Worker(
    new URL("./analysis.worker.ts", import.meta.url),
    { type: "module" },
  ));
  const { port1, port2 } = new MessageChannel();
  return new Promise<Outputs[K]>((resolve, reject) => {
    function cleanup() {
      port1.close();
      signal.removeEventListener("abort", abort);
      worker.removeEventListener("error", fail);
    }
    function abort() {
      port1.postMessage("cancel");
      cleanup();
      reject(signal.reason);
    }
    function fail() {
      if (service === worker) service = undefined;
      cleanup();
      reject(Error("Analysis worker unavailable"));
    }
    port1.onmessage = ({ data }: MessageEvent<Outputs[K] | null>) => {
      cleanup();
      if (data === null) reject(Error("Analysis failed"));
      else resolve(data);
    };
    worker.addEventListener("error", fail);
    signal.addEventListener("abort", abort);
    worker.postMessage({ kind, data }, [port2]);
  });
}
export async function request(
  input: Task,
  signal: AbortSignal,
  moveTimeMs?: number,
) {
  const {
    result: { context, ...local },
    scores,
  } = await runJob("analyze", { input, moveTimeMs }, signal);
  if (!context || !input.question?.trim() || input.action !== "coach")
    return {
      ...local,
      guidance: input.action === "review" ? undefined : context,
    };
  try {
    const res = await fetch("/api/chess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, scores }),
      signal,
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (typeof data.text !== "string") throw Error();
    return { ...local, text: data.text, notice: data.notice };
  } catch {
    signal.throwIfAborted();
    return {
      ...local,
      guidance: context,
      notice: "Coach is offline. Showing local analysis.",
    };
  }
}
