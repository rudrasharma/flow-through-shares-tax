import React, { useState } from 'react';
import { CalculatorInputs, FlowThroughOutputs, ProvinceCode } from '../calculator/types';
import { estimateTotalTax } from '../calculator/taxEngine';
import {
  Repeat,
  Zap,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  AlertTriangle,
  Clock,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';

interface InteractiveSimulatorProps {
  inputs: CalculatorInputs;
  outputs: FlowThroughOutputs;
  onChange: (inputs: CalculatorInputs) => void;
  onShowAdvancedMath: () => void;
  onSwitchToExperienced: () => void;
}

export const InteractiveSimulator: React.FC<InteractiveSimulatorProps> = ({
  inputs,
  outputs,
  onChange,
  onShowAdvancedMath,
  onSwitchToExperienced,
}) => {
  const [showFaqs, setShowFaqs] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const presets = [25000, 50000, 100000, 200000];

  // Baseline tax bill if the user does NOTHING
  const baselineTaxBill = Math.round(estimateTotalTax(inputs.estimatedIncome, inputs.province));
  const newTaxBill = Math.max(0, baselineTaxBill - Math.round(outputs.netTaxSavings2026));
  const taxReductionPct =
    baselineTaxBill > 0 ? Math.min(100, Math.round(((baselineTaxBill - newTaxBill) / baselineTaxBill) * 100)) : 0;

  const reInv = outputs.reinvestmentDetails;
  const isAmtTriggered = outputs.amt.isAmtTriggered;
  const initialCash = Math.round(outputs.initialCapitalCommitted);
  const totalPurchase = Math.round(outputs.purchaseAmount);
  const netProceeds = Math.round(outputs.netCashProceeds);
  const netFloat = Math.round(outputs.netCashOutlay);
  const year1CashProfit = Math.round(outputs.profit2026);
  const overallProfit = Math.round(outputs.overallProfit);
  const year2Tax = Math.round(outputs.taxOnItcInclusion2027);
  const taxSavedThisSpring = Math.round(
    outputs.netTaxSavings2026 + (outputs.carryBackDetails?.totalRetroactiveRefund || 0)
  );

  const faqs = [
    {
      q: "How do I get tax write-offs without holding risky mining stock?",
      a: "Under Canadian tax law (ITA s. 66), the 100% tax deduction belongs to whoever buys the newly issued shares at closing. A pre-arranged institutional buyer purchases those shares from you immediately at a ~33% discount. They take the 4-month holding lockup and stock risk; you keep 100% of the tax deductions."
    },
    {
      q: "Why are there two profit numbers (Spring Cash vs. Final Guaranteed Profit)?",
      a: "In Year 1, CRA gives you a 30% bonus Critical Mineral tax credit, which puts the full Spring Cash Profit into your bank account in April. However, CRA requires you to report that 30% credit as income the following year (Year 2). If you don't repeat the strategy next year, you pay tax on that credit—leaving you with the Final Guaranteed Profit."
    },
    {
      q: "How does 'Monthly Rollover' multiply my deductions?",
      a: "In a standard 5-Day Cash-Back deal, if you invest $50,000, the institutional buyer sends ~$33,333 back to your bank in 5 days. With Monthly Rollover, the dealer holds that $33,333 and reinvests it into next month's deal—giving you $83,333 in total tax write-offs from a single $50,000 wire."
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      
      {/* LEFT COLUMN: ZERO-JARGON BEGINNER CONTROLS */}
      <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800/90 rounded-3xl p-6 sm:p-7 space-y-7 shadow-xl">
        
        {/* 1. Income & Province */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              1. Your 2026 Income & Province
            </label>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              {(outputs.combinedMarginalRate * 100).toFixed(1)}% Tax Bracket
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
              <input
                type="number"
                step="5000"
                value={inputs.estimatedIncome}
                onChange={(e) => onChange({ ...inputs, estimatedIncome: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-7 pr-3 text-white text-base font-bold font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <select
              value={inputs.province}
              onChange={(e) => onChange({ ...inputs, province: e.target.value as ProvinceCode })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-3.5 text-white text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
            >
              <option value="ON">Ontario</option>
              <option value="BC">British Columbia</option>
              <option value="AB">Alberta</option>
              <option value="QC">Quebec</option>
              <option value="NS">Nova Scotia</option>
              <option value="NB">New Brunswick</option>
              <option value="MB">Manitoba</option>
              <option value="SK">Saskatchewan</option>
              <option value="PE">Prince Edward Island</option>
              <option value="NL">Newfoundland</option>
            </select>
          </div>
        </div>

        {/* 2. Investment Amount + Live AMT Safe Indicator */}
        <div className="space-y-3.5 pt-5 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              2. How Much You Want to Invest
            </label>
            {isAmtTriggered ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                <AlertTriangle className="w-3 h-3" />
                Triggers AMT
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                AMT-Safe
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            {presets.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => onChange({ ...inputs, purchaseAmount: amount })}
                className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  inputs.purchaseAmount === amount
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                ${(amount / 1000).toFixed(0)}k
              </button>
            ))}
          </div>

          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-base">$</span>
            <input
              type="number"
              step="5000"
              value={inputs.purchaseAmount}
              onChange={(e) => onChange({ ...inputs, purchaseAmount: Number(e.target.value) })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-8 pr-4 text-white text-lg font-bold font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* 3. Simple Speed vs. Bigger Write-Off Choice */}
        <div className="space-y-3 pt-5 border-t border-slate-800/80">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
            3. Cash-Back Speed
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChange({ ...inputs, enableReinvestment: false })}
              className={`text-left p-3.5 rounded-2xl border transition-all ${
                !inputs.enableReinvestment
                  ? 'bg-emerald-950/30 border-emerald-500 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
                <span>Standard (5 Days)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Get ~67% of your cash returned in 5 days.
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...inputs,
                  enableReinvestment: true,
                  reinvestmentRounds: inputs.reinvestmentRounds ?? 2,
                  reinvestGrossProceeds: true,
                })
              }
              className={`text-left p-3.5 rounded-2xl border transition-all ${
                inputs.enableReinvestment
                  ? 'bg-indigo-950/40 border-indigo-400 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
                <Repeat className="w-3.5 h-3.5 text-indigo-400" />
                <span>Monthly Rollover</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Reinvest cash-back next month for bigger write-offs.
              </p>
            </button>
          </div>

          {inputs.enableReinvestment && reInv && (
            <div className="p-3.5 bg-slate-950 border border-indigo-500/30 rounded-2xl space-y-3 animate-in fade-in duration-200">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { rounds: 2, label: '2 Months' },
                  { rounds: 3, label: '3 Months' },
                  { rounds: 4, label: '4 Months' },
                ].map((opt) => (
                  <button
                    key={opt.rounds}
                    type="button"
                    onClick={() => onChange({ ...inputs, reinvestmentRounds: opt.rounds })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all ${
                      (inputs.reinvestmentRounds ?? 2) === opt.rounds
                        ? 'bg-indigo-500/25 border-indigo-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="text-xs text-slate-300 flex items-center justify-between">
                <span className="text-slate-400">Total Write-Offs Generated:</span>
                <span className="font-mono font-bold text-indigo-300">
                  ${initialCash.toLocaleString()} → ${totalPurchase.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Clean Bridge to Experienced Mode */}
        <div className="pt-4 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onSwitchToExperienced}
            className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-indigo-300 py-1 transition-colors group"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
              <span>Have a dealer term sheet? Switch to Experienced Mode</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN: CRYSTAL-CLEAR OUTCOME & TIMELINE */}
      <div className="lg:col-span-7 space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
          
          {isAmtTriggered && (
            <div className="bg-amber-950/50 border-b border-amber-500/30 px-6 py-3 flex items-center gap-2.5 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong className="text-amber-300">Heads up — AMT Triggered:</strong> This amount exceeds the Alternative Minimum Tax limit for your income (adds ${Math.round(outputs.amt.additionalAmtPayable).toLocaleString()} recoverable tax). Try a smaller amount to stay AMT-safe.
              </span>
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-7">
            {/* CLARIFIED TWO-HORIZON PROFIT HERO (Eliminates Year 1 vs Year 2 confusion) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-slate-950 to-emerald-950/30 rounded-2xl p-5 border border-emerald-500/30">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Spring Tax Refund Profit (Year 1)
                </span>
                <div className="text-4xl font-black font-mono text-emerald-400 tracking-tight mt-1.5">
                  +${year1CashProfit.toLocaleString()}
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Extra cash in your bank this April ({outputs.afterTaxReturn2026.toFixed(1)}% on your ${netFloat.toLocaleString()} float).
                </p>
              </div>

              <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Final Guaranteed Profit (If Done Once)
                </span>
                <div className="text-4xl font-black font-mono text-white tracking-tight mt-1.5">
                  +${overallProfit.toLocaleString()}
                </div>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  After Year 2 tax on the 30% credit (-${year2Tax.toLocaleString()}) — equal to a{' '}
                  <strong className="text-sky-400">{outputs.equivalentGicReturn.toFixed(1)}% pre-tax GIC</strong>.
                </p>
              </div>
            </div>

            {/* VISUAL BEFORE vs AFTER TAX BILL BAR */}
            <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800/90 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200">
                  Your 2026 CRA Tax Bill Drops by{' '}
                  <strong className="text-emerald-400">{taxReductionPct}%</strong>
                </span>
                <span className="font-mono text-xs">
                  <span className="line-through text-rose-400/80">${baselineTaxBill.toLocaleString()}</span>
                  <ArrowRight className="w-3 h-3 inline mx-1.5 text-slate-500" />
                  <strong className="text-emerald-400">${newTaxBill.toLocaleString()}</strong>
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                <div
                  className="bg-slate-600 h-full transition-all duration-500"
                  style={{ width: `${Math.max(5, 100 - taxReductionPct)}%` }}
                  title="Remaining Tax Bill"
                />
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${taxReductionPct}%` }}
                  title="Tax Saved"
                />
              </div>
            </div>

            {/* UNIFIED 3-STEP TIMELINE: WHERE IS YOUR MONEY & FOR HOW LONG */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>How Long Your Money Is Tied Up</span>
                </h3>
                <button
                  type="button"
                  onClick={onShowAdvancedMath}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1"
                >
                  <span>See Full Math</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* Step 1 */}
                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-amber-400 uppercase">
                      {reInv ? `1. Months 1–${reInv.totalRounds}` : '1. Day 1 – 5'}
                    </span>
                    <span className="text-slate-500">Initial Wire</span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-white">
                    ${initialCash.toLocaleString()}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {reInv
                      ? `Wired once and rolled ${reInv.totalRounds}x to unlock $${totalPurchase.toLocaleString()} in write-offs.`
                      : 'Tied up for only ~5 business days while shares are issued & sold.'}
                  </p>
                </div>

                {/* Step 2 */}
                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-sky-400 uppercase">
                      {reInv ? '2. Until April' : '2. Day 5 → April'}
                    </span>
                    <span className="text-slate-500">4–5 Months</span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-sky-400">
                    ${netFloat.toLocaleString()}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {netProceeds > 0
                      ? `Buyer returns +$${netProceeds.toLocaleString()} cash. Only $${netFloat.toLocaleString()} stays out-of-pocket.`
                      : `All proceeds were reinvested. Your net float until April is $${netFloat.toLocaleString()}.`}
                  </p>
                </div>

                {/* Step 3 */}
                <div className="bg-emerald-950/20 rounded-2xl p-4 border border-emerald-500/30 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-emerald-400 uppercase">3. April / May</span>
                    <span className="text-emerald-400/80">$0 Tied Up</span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-400">
                    +${taxSavedThisSpring.toLocaleString()}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    CRA tax refund repays your ${netFloat.toLocaleString()} float + leaves{' '}
                    <strong className="text-emerald-300">+${year1CashProfit.toLocaleString()} profit</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Collapsible FAQ Drawer */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl px-5 py-3.5">
          <button
            type="button"
            onClick={() => setShowFaqs(!showFaqs)}
            className="w-full flex items-center justify-between text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <span>Common Questions (Stock risk? Why two profit numbers? How rollover works?)</span>
            </span>
            {showFaqs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showFaqs && (
            <div className="mt-3 pt-3 border-t border-slate-800 divide-y divide-slate-800/80">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full text-left flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 hover:text-white"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                    {isOpen && (
                      <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{faq.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
