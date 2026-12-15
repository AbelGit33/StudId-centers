"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { CardOrientation, CardSettings, CardStudent, CardTemplate } from "@/lib/card-design";

const CardThreeCanvas = dynamic(() => import("@/components/cards/card-three-canvas"), { ssr: false });

type Props = {
  student: CardStudent;
  template: CardTemplate;
  orientation: CardOrientation;
  settings?: CardSettings;
};

export function Card3DPreview(props: Props) {
  const [canWebGL, setCanWebGL] = useState(false);

  // Detect WebGL after hydration so the server and first client render agree.
  /* eslint-disable react-hooks/set-state-in-effect -- Browser capability detection must run after hydration to avoid a server/client markup mismatch. */
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setCanWebGL(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setCanWebGL(false);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (canWebGL) return <CardThreeCanvas {...props} />;

  return (
    <div className="flex h-[430px] items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_20%,rgba(223,163,42,.18),transparent_35%),linear-gradient(145deg,#092318,#185939)] p-8">
      <div className="card-fallback-perspective">
        <div className="card-fallback h-[300px] w-[476px] rounded-[24px] border border-white/20 bg-white/95 p-6 text-foreground shadow-lift">
          <p className="text-xs font-bold tracking-[0.14em] text-primary">INJIBARA UNIVERSITY</p>
          <p className="mt-10 text-2xl font-bold">{props.student.firstName} {props.student.middleName} {props.student.lastName}</p>
          <p className="mt-3 font-mono text-sm text-primary">{props.student.studentNumber}</p>
        </div>
      </div>
    </div>
  );
}
