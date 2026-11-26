import React from 'react';
import { Calculator, ShieldQuestion, ClipboardCheck, HelpCircle, RotateCcw } from 'lucide-react';

export type NavTab = 'calculator' | 'skeptic' | 'closing' | 'faq';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onReset: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'calculator', label: 'RSU Calculator', icon: Calculator },
  { id: 'skeptic', label: 'Is This Sketchy?', icon: ShieldQuestion },
  { id: 'closing', label: 'How Closing Works', icon: ClipboardCheck },
  { id: 'faq', label: 'FAQ', icon: HelpCircle },
];

export const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange, onReset }) => {
  return (
    <header className="bg-slate-950/90 border-b border-slate-800/90 sticky top-0 z-30 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center justify-between w-full lg:w-auto">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-sm shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight leading-tight">
                RSU &amp; Flow-Through Lab
              </h1>
              <p className="text-[11px] text-slate-400">
                Neutral Canadian Tax Estimator &amp; Skeptic&apos;s Guide
              </p>
            </div>
          </div>

          <button
            onClick={onReset}
            type="button"
            className="lg:hidden inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 bg-slate-900 hover:bg-slate-800 hover:text-white border border-slate-800 transition-colors"
            title="Reset estimator inputs"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Reset
          </button>
        </div>

        {/* Navigation Tabs + Desktop Reset */}
        <div className="flex items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
          <nav
            aria-label="Primary sections"
            className="bg-slate-900 p-1 rounded-xl border border-slate-800 flex items-center overflow-x-auto w-full lg:w-auto"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            onClick={onReset}
            type="button"
            className="hidden lg:inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 bg-slate-900 hover:bg-slate-800 hover:text-white border border-slate-800 transition-colors shrink-0"
            title="Reset all inputs to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset
          </button>
        </div>
      </div>
    </header>
  );
};
