import React, { useState } from 'react';
import { CalculatorInputs, FlowThroughOutputs, ProvinceCode } from '../calculator/types';
import { estimateTotalTax } from '../calculator/taxEngine';
import {
  Repeat,
  Zap,
  Settings2,
  History,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  AlertTriangle,
  Clock,
} from 'lucide-react';

interface InteractiveSimulatorProps {
  inputs: CalculatorInputs;
  outputs: FlowThroughOutputs;
  onChange: (inputs: CalculatorInputs) => void;
  onShowAdvancedMath: () => void;
}

export const InteractiveSimulator: React.FC<InteractiveSimulatorProps> = ({
  inputs,
  outputs,
  onChange,
  onShowAdvancedMath,
}) => {
  const [showDealTerms, setShowDealTerms] = useState(false);
  const [showFaqs, setShowFaqs] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const presets = [10000, 25000, 50000, 105000, 200000];

  // Baseline tax bill if the user does NOTHING
  const baselineTaxBill = Math.round(estimateTotalTax(inputs.estimatedIncome, inputs.province));
  const newTaxBill = Math.max(0, baselineTaxBill - Math.round(outputs.netTaxSavings2026));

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
      a: "Under Canadian tax law (ITA s. 66), the 100% tax deduction belongs to whoever subscribes for the newly issued shares at closing. A pre-arranged institutional liquidity provider buys those shares from you immediately at a ~33% discount. They take the 4-month holding lockup and stock risk; you keep 100% of the tax deductions."
    },
    {
      q: "How does 'Monthly Rollover (Hold & Reinvest)' multiply my deductions?",
      a: "In a standard 5-Day Cash-Back deal, if you invest $10,000, the liquidity buyer sends ~$6,667 back to your bank in 5 days. With Monthly Rollover, the dealer holds that $6,667 and reinvests it into next month's tranche—giving you $16,667 in tax write-offs from a single $10,000 wire."
    },
    {
      q: "Why is there a Year 1 Profit ($28.5k) and a Final Profit ($11.6k)?",
      a: "When you claim the 30% Federal Critical Mineral tax credit this year, CRA requires you to report that credit as taxable income on next year's tax return. You receive the full Year 1 Cash Profit this spring, and unless you roll it over next year, you pay tax on that 30% credit the following April."
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      
      {/* LEFT COLUMN: CLEAN CONTROLS */}
      <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800/90 rounded-3xl p-6 sm:p-7 space-y-7 shadow-xl">
        
        {/* 1. Income & Province */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
              1. Your 2026 Income & Province
            </label>
            <span className="text-xs font-mono text-emerald-400">
              {(outputs.combinedMarginalRate * 100).toFixed(1)}% Tax Rate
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

        {/* 2. Investment Amount */}
        <div className="space-y-3 pt-5 border-t border-slate-800/80">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
            2. Initial Cash Commitment
          </label>

          <div className="grid grid-cols-5 gap-1.5">
            {presets.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => onChange({ ...inputs, purchaseAmount: amount })}
                className={`py-2 rounded-xl border text-xs font-bold transition-all ${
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
              step="1000"
              value={inputs.purchaseAmount}
              onChange={(e) => onChange({ ...inputs, purchaseAmount: Number(e.target.value) })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-8 pr-4 text-white text-lg font-bold font-mono focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
        </div>

        {/* 3. Strategy Mode Selector */}
        <div className="space-y-3 pt-5 border-t border-slate-800/80">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
            3. Liquidity Strategy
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
                <span>5-Day Cash-Back</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Get ~67% cash returned in 5 days.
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
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Reinvest Next Mo.</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Hold & reinvest proceeds to multiply write-offs.
              </p>
            </button>
          </div>

          {inputs.enableReinvestment && reInv && (
            <div className="p-3.5 bg-slate-950 border border-indigo-500/30 rounded-2xl space-y-3 animate-in fade-in duration-200">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { rounds: 2, label: '2 Months (1.67x)' },
                  { rounds: 3, label: '3 Months (2.11x)' },
                  { rounds: 4, label: '4 Months (2.41x)' },
                ].map((opt) => (
                  <button
                    key={opt.rounds}
                    type="button"
                    onClick={() => onChange({ ...inputs, reinvestmentRounds: opt.rounds })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-all ${
                      (inputs.reinvestmentRounds ?? 2) === opt.rounds
                        ? 'bg-indigo-500/25 border-indigo-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-300 flex items-center justify-between pt-1">
                <span className="text-slate-400">Compounded Tax Write-Offs:</span>
                <span className="font-mono font-bold text-indigo-300">
                  ${initialCash.toLocaleString()} → ${totalPurchase.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Clean Collapsible Advanced Links */}
        <div className="pt-4 border-t border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={() => onChange({ ...inputs, enableRetroactive: !inputs.enableRetroactive })}
            className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-white py-1 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-blue-400" />
              Carry back to past 3 years (2023–2025)
            </span>
            {inputs.enableRetroactive ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {inputs.enableRetroactive && (
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-500">2025 Income</label>
                <input
                  type="number"
                  value={inputs.incomeYearMinus1 || ''}
                  placeholder="0"
                  onChange={(e) => onChange({ ...inputs, incomeYearMinus1: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-white text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">2024 Income</label>
                <input
                  type="number"
                  value={inputs.incomeYearMinus2 || ''}
                  placeholder="0"
                  onChange={(e) => onChange({ ...inputs, incomeYearMinus2: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-white text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500">2023 Income</label>
                <input
                  type="number"
                  value={inputs.incomeYearMinus3 || ''}
                  placeholder="0"
                  onChange={(e) => onChange({ ...inputs, incomeYearMinus3: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-white text-xs outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowDealTerms(!showDealTerms)}
            className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-white py-1 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Settings2 className="w-3.5 h-3.5 text-slate-500" />
              Adjust deal fees ({((inputs.feeRate ?? 0.102245) * 100).toFixed(2)}%) & liquidity factor ({inputs.liquidityFactor ?? 1.50})
            </span>
            {showDealTerms ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showDealTerms && (
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400">Liquidity Factor:</span>
                <input
                  type="number"
                  step="0.01"
                  min="1.0"
                  value={inputs.liquidityFactor ?? 1.50}
                  onChange={(e) => onChange({ ...inputs, liquidityFactor: Number(e.target.value) })}
                  className="w-24 bg-slate-900 border border-slate-700 rounded-lg py-1 px-2 text-white text-right font-mono outline-none"
                />
              </div>
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <span className="text-slate-400 block">Dealer & Legal Fee Rate:</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[8, 10, 10.22, 12].map((pct) => {
                    const isSelected = Math.abs((inputs.feeRate ?? 0.102245) * 100 - pct) < 0.05;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => onChange({ ...inputs, feeRate: Number((pct / 100).toFixed(6)) })}
                        className={`py-1 rounded-lg text-[11px] font-medium border ${
                          isSelected
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: ONE UNIFIED OUTCOME & TIMELINE CARD */}
      <div className="lg:col-span-7 space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
          
          {isAmtTriggered && (
            <div className="bg-amber-950/50 border-b border-amber-500/30 px-6 py-3 flex items-center gap-2.5 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong className="text-amber-300">AMT Triggered:</strong> Deductions exceed your AMT-free limit by ${Math.round(outputs.amt.additionalAmtPayable).toLocaleString()}. Lower your investment or turn off rollover to avoid AMT.
              </span>
            </div>
          )}

          {/* HERO OUTCOME SECTION */}
          <div className="p-6 sm:p-8 space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center pb-7 border-b border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Your Bottom-Line Gain
                </span>
                <div className="text-4xl sm:text-5xl font-black font-mono text-emerald-400 tracking-tight mt-1">
                  +${year1CashProfit.toLocaleString()}
                </div>
                <p className="text-xs text-slate-400 mt-1.5">
                  Net cash profit in your bank this Spring ({outputs.afterTaxReturn2026.toFixed(1)}% return on out-of-pocket)
                </p>
              </div>

              {/* Clean Tax Bill Before vs After Pill */}
              <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>2026 Tax Bill (Doing Nothing):</span>
                  <span className="font-mono line-through text-rose-400/80">
                    ${baselineTaxBill.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-white font-semibold text-sm">
                  <span>New Reduced Tax Bill:</span>
                  <span className="font-mono text-emerald-400">
                    ${newTaxBill.toLocaleString()}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-[11px] text-slate-400">
                  <span>After Year 2 credit tax (-${year2Tax.toLocaleString()}):</span>
                  <span className="font-mono font-bold text-slate-200">
                    +${overallProfit.toLocaleString()} net
                  </span>
                </div>
              </div>
            </div>

            {/* UNIFIED 3-STEP TIMELINE: WHERE IS YOUR MONEY & FOR HOW LONG */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Where Your Money Goes & How Long It's Tied Up</span>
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
                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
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
                        ? `You wire $${initialCash.toLocaleString()} once. Proceeds are reinvested ${reInv.totalRounds}x to generate $${totalPurchase.toLocaleString()} in write-offs.`
                        : 'Full amount is only tied up for ~5 business days while shares are issued & sold.'}
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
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
                        ? `Buyer returns +$${netProceeds.toLocaleString()} cash to your bank. Only $${netFloat.toLocaleString()} remains out-of-pocket over winter.`
                        : `All liquidity proceeds were reinvested into extra shares. Your float until April is $${netFloat.toLocaleString()}.`}
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="bg-emerald-950/20 rounded-2xl p-4 border border-emerald-500/30 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-400 uppercase">3. April / May</span>
                      <span className="text-emerald-400/80">$0 Tied Up</span>
                    </div>
                    <div className="text-2xl font-extrabold font-mono text-emerald-400">
                      +${taxSavedThisSpring.toLocaleString()}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      CRA tax refund pays back your ${netFloat.toLocaleString()} float and leaves you with{' '}
                      <strong className="text-emerald-300">+${year1CashProfit.toLocaleString()} profit</strong>.
                    </p>
                  </div>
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
              <span>Common Questions (How is stock risk eliminated? What is the Year 2 tax?)</span>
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
