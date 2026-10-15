import React, { useState } from 'react';
import { Building2, Pickaxe, Handshake, UserCheck, ChevronDown, ChevronUp, ArrowRight, ShieldCheck } from 'lucide-react';

export const HeroExplainer: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);

  const parties = [
    {
      step: '1. The Government',
      title: 'Wants Critical Minerals Found',
      desc: 'Under Income Tax Act s. 66, Ottawa gives 100% tax write-offs + a 30% bonus credit to anyone who funds Canadian exploration.',
      icon: Building2,
      color: 'text-emerald-400',
    },
    {
      step: '2. The Mining Co.',
      title: 'Passes Write-Offs to You',
      desc: 'Exploration companies have no taxable income yet, so they "flow through" 100% of their tax deductions to you in exchange for capital.',
      icon: Pickaxe,
      color: 'text-amber-400',
    },
    {
      step: '3. The Institutional Buyer',
      title: 'Buys Your Shares on Day 1',
      desc: 'You never hold mining stock. A pre-arranged institutional liquidity provider buys your shares immediately at a ~33% discount.',
      icon: Handshake,
      color: 'text-sky-400',
    },
    {
      step: '4. You (High Earner)',
      title: 'Pocket the Tax Profit',
      desc: 'Your tax write-offs (~53% deduction + 30% credit) are worth far more than the ~33% discount. You pocket the net cash gain in April.',
      icon: UserCheck,
      color: 'text-indigo-400',
    },
  ];

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl px-5 py-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="font-semibold text-white">How It Works:</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
            1. Buy 100% Tax Write-Offs
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="inline-flex items-center gap-1.5 text-sky-400 font-medium">
            2. Instant Day-5 Sale (Zero Stock Risk)
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="inline-flex items-center gap-1.5 text-indigo-300 font-medium">
            3. Pocket the CRA Tax Refund in April
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="self-start md:self-auto shrink-0 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
        >
          <span>{isExpanded ? 'Hide 30-sec guide' : 'Why is this legal & risk-free?'}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-4 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {parties.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div key={idx} className="bg-slate-950/70 rounded-xl p-4 border border-slate-800/70 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${p.color}`}>
                      {p.step}
                    </span>
                    <Icon className={`w-4 h-4 ${p.color}`} />
                  </div>
                  <h3 className="text-xs font-bold text-white">{p.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Legislated by Parliament in the 1970s under Canadian Income Tax Act ss. 66(12.6) & 127(9).</span>
          </div>
        </div>
      )}
    </div>
  );
};
