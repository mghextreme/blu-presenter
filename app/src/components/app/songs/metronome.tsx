import { CSSProperties } from 'react';

interface MetronomeProps {
  bpm: number;
}

/** A visual metronome: a dot fixed to the bottom right of the page that flashes once per beat. */
export function Metronome({ bpm }: Readonly<MetronomeProps>) {
  return (
    <div
      aria-hidden="true"
      data-testid="metronome"
      className="fixed bottom-4 end-4 z-50 size-8 rounded-full bg-primary animate-beat"
      style={{ '--beat-duration': `${60 / bpm}s` } as CSSProperties}
    />
  );
}
