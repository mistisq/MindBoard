import { useEffect, useRef } from "react";

export function FrameMeter() {
  const output = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    let start = performance.now(),
      frames = 0,
      id: number;
    function frame(time: number) {
      frames++;
      const elapsed = time - start;
      if (elapsed >= 500 && output.current) {
        output.current.textContent =
          Math.round((frames * 1000) / elapsed) +
          " FPS · " +
          (elapsed / frames).toFixed(1) +
          " ms";
        frames = 0;
        start = time;
      }
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);
  return <output className="fps" ref={output} aria-live="off" />;
}
