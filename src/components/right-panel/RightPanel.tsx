import React from 'react';
import { FiltersPanel } from './FiltersPanel';
import { FocusCam } from './FocusCam';
import { SeekBar } from './SeekBar';

export const RightPanel: React.FC = () => {
  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-slate-800 bg-slate-900/75 lg:h-full lg:w-80 lg:border-t-0 lg:border-l xl:w-[360px]">
      <FiltersPanel />
      <FocusCam />
      <SeekBar />
    </aside>
  );
};
