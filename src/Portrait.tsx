import { useEffect, useRef, useState } from "react";
import { portraitRenderer } from "./portraitMesh";

export function Portrait({ dark }: { dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof portraitRenderer> | null>(null);
  const [showLogo, setShowLogo] = useState(false);

  useEffect(() => {
    const scene = portraitRenderer(canvas.current!);
    renderer.current = scene;
    return scene.dispose;
  }, []);

  useEffect(() => {
    renderer.current?.setTheme(dark);
  }, [dark]);

  useEffect(() => {
    renderer.current?.morph(showLogo);
  }, [showLogo]);

  const label = showLogo
    ? "Show Anas Wagih’s portrait"
    : "Show the AW monogram";
  return (
    <button
      className="portrait"
      type="button"
      onClick={() => setShowLogo(!showLogo)}
      aria-label={label}
      title={label}
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          showLogo ? "AW monogram" : "Dot matrix portrait of Anas Wagih"
        }
        width={606}
        height={606}
      />
    </button>
  );
}
