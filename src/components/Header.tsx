import React from 'react';
import { Calculator, RotateCcw, BookOpen, SlidersHorizontal } from 'lucide-react';

export type ExperienceMode = 'beginner' | 'experienced';

interface HeaderProps {
  onReset: () => void;
  experienceMode: ExperienceMode;
  onExperienceModeChange: (mode: ExperienceMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onReset,
  experienceMode,
  onExperienceModeChange,
}) => {
  return (
    <header className="bg-slate-900/95 border-b border-slate-800 sticky top-0 z-30 shadow-lg backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-md shadow-emerald-900/40 shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight leading-tight">
              Canadian Flow-Through Tax Simulator
            </h1>
            <p className="text-xs text-slate-400">
              {experienceMode === 'beginner'
                ? 'Convert your CRA tax bill into cash profit — with zero stock holding risk'
                : 'Deal-desk modeling: CMETC/METC, liquidity factors, rollovers, carry-backs & 2024 AMT'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Dual-Persona Experience Switcher */}
          <div
            role="tablist"
            aria-label="Calculator experience mode"
            className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center"
          >
            <button
              type="button"
              role="tab"
              aria-selected={experienceMode === 'beginner'}
              onClick={() => onExperienceModeChange('beginner')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                experienceMode === 'beginner'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>First-Time Learner</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={experienceMode === 'experienced'}
              onClick={() => onExperienceModeChange('experienced')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                experienceMode === 'experienced'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Experienced Investor</span>
            </button>
          </div>

          <button
            onClick={onReset}
            type="button"
            className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 bg-slate-800/80 hover:bg-slate-700 hover:text-white border border-slate-700/80 transition-colors"
            title="Reset all inputs to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
};
