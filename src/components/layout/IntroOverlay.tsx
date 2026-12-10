import React, { useEffect, useRef, useState } from 'react';
import { useArsas } from '../../context/ArsasContext';

const EMBLEM_URL = `${import.meta.env.BASE_URL}arsas-emblem-light.svg`;

/** Timings in ms. Full: fade in, hold, fade out while scaling up (about 2 s in total). */
const FULL = { fadeIn: 500, hold: 800, fadeOut: 700, scale: 1.08 };
/** Reduced motion: no fade-in or scaling, just a short look and a quick fade. */
const REDUCED = { fadeIn: 0, hold: 500, fadeOut: 250, scale: 1 };

type Phase = 'enter' | 'shown' | 'leaving';

/** Plays the sign-in intro once after a successful sign-in. */
export const IntroOverlay: React.FC = () => {
  const { showIntro, dismissIntro } = useArsas();
  return showIntro ? <Intro onDone={dismissIntro} /> : null;
};

const Intro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const t = reduced ? REDUCED : FULL;
  const [phase, setPhase] = useState<Phase>(reduced ? 'shown' : 'enter');
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const done = () => onDoneRef.current();
    // Wait two frames so the starting state is painted before the fade-in transition runs.
    let frame2 = 0;
    const frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => setPhase((p) => (p === 'enter' ? 'shown' : p)));
    });
    const leaveTimer = window.setTimeout(() => setPhase('leaving'), t.fadeIn + t.hold);
    const doneTimer = window.setTimeout(done, t.fadeIn + t.hold + t.fadeOut);

    // Any key skips the intro.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      e.preventDefault();
      done();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [t.fadeIn, t.hold, t.fadeOut]);

  const leaving = phase === 'leaving';

  return (
    <div
      onClick={() => onDoneRef.current()}
      aria-hidden="true"
      data-testid="intro"
      className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-navy-900 select-none"
      style={{
        opacity: leaving ? 0 : 1,
        transition: `opacity ${t.fadeOut}ms ease-in`,
      }}
    >
      <div
        className="flex flex-col items-center"
        style={{
          opacity: phase === 'enter' ? 0 : 1,
          transform: `scale(${leaving ? t.scale : 1})`,
          transition: leaving
            ? `transform ${t.fadeOut}ms ease-in`
            : `opacity ${t.fadeIn}ms ease-out`,
        }}
      >
        <img src={EMBLEM_URL} alt="" className="h-[min(40vmin,14rem)] w-[min(40vmin,14rem)]" />
        <div className="mt-5 text-3xl font-semibold tracking-[0.3em] text-white">ARSAS</div>
      </div>
    </div>
  );
};
