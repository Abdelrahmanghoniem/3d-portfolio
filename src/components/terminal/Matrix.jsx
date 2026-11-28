import { useEffect, useRef } from "react";

// Falling-code rain drawn on a canvas over the terminal; stops after a few seconds or on any key.
export default function Matrix({ onDone }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const size = 14;
    const glyphs = "アイウエオカキクケコサシスセソタチツテト0123456789ABCDEF<>/{}";
    let columns = [];
    let frame;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      columns = Array.from({ length: Math.ceil(canvas.width / size) }, () => Math.random() * -50);
    };
    resize();

    const draw = () => {
      ctx.fillStyle = "rgba(6, 8, 12, 0.12)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${size}px "JetBrains Mono", monospace`;
      columns.forEach((y, i) => {
        ctx.fillStyle = Math.random() > 0.95 ? "#e6edf3" : "#5eead4";
        ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * size, y * size);
        columns[i] = y * size > canvas.height && Math.random() > 0.97 ? 0 : y + 1;
      });
      frame = requestAnimationFrame(draw);
    };
    draw();

    const stop = () => onDone();
    const timer = setTimeout(stop, 7000);
    window.addEventListener("keydown", stop);
    canvas.addEventListener("pointerdown", stop);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("keydown", stop);
      canvas.removeEventListener("pointerdown", stop);
    };
  }, [onDone]);

  return <canvas ref={ref} className="absolute inset-0 z-10 h-full w-full cursor-pointer" aria-label="Matrix animation, press any key to stop" />;
}
