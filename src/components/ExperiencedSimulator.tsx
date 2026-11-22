import React from 'react';
import {
  CalculatorInputs,
  ExplorationCreditType,
  FlowThroughOutputs,
  ProvinceCode,
} from '../calculator/types';
import { estimateTotalTax } from '../calculator/taxEngine';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  History,
  Repeat,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ExperiencedSimulatorProps {
  inputs: CalculatorInputs;
  outputs: FlowThroughOutputs;
  onChange: (inputs: CalculatorInputs) => void;
}

export const ExperiencedSimulator: React.FC<ExperiencedSimulatorProps> = ({
  inputs,
  outputs,
  onChange,
}) => {
  const presets = [25000, 50000, 105000, 190000, 250000];
  const baselineTaxBill = Math.round(estimateTotalTax(inputs.estimatedIncome, inputs.province));
  const newTaxBill = Math.max(0, baselineTaxBill - Math.round(outputs.netTaxSavings2026));

  const reInv = outputs.reinvestmentDetails;
  const carryBack = outputs.carryBackDetails;
  const { amt } = outputs;

  const fmt = (n: number) => `$${Math.round(n).toLocaleString()}`;
  const fmtSigned = (n: number) => (n >= 0 ? `+$${Math.round(n).toLocaleString()}` : `-$${Math.abs(Math.round(n)).toLocaleString()}`);

  const currentRounds = inputs.enableReinvestment ? (inputs.reinvestmentRounds ?? 2) : 1;
  const currentFeePct = Number(((inputs.feeRate ?? 0.102245) * 100).toFixed(4));
  const currentProvItcPct = Number(((inputs.provincialItcRateOverride ?? 0) * 100).toFixed(2));
  const liqFactor = inputs.liquidityFactor ?? 1.50;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: FULL DEAL-DESK CONTROLS */}
      <div className="lg:col-span-5 bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-xl">
        {/* 1. Taxpayer Profile */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
              1. Taxpayer Profile
            </span>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
              Fed {(outputs.federalMarginalRate * 100).toFixed(1)}% + Prov {(outputs.provincialMarginalRate * 100).toFixed(2)}% ={' '}
              <strong className="text-emerald-400">{(outputs.combinedMarginalRate * 100).toFixed(2)}%</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">2026 Taxable Income</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                <input
                  type="number"
                  step="5000"
                  value={inputs.estimatedIncome}
                  onChange={(e) => onChange({ ...inputs, estimatedIncome: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-6 pr-2.5 text-white text-sm font-bold font-mono focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Province</label>
              <select
                value={inputs.province}
                onChange={(e) => onChange({ ...inputs, province: e.target.value as ProvinceCode })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-2.5 text-white text-sm font-medium focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                <option value="ON">Ontario (53.53%)</option>
                <option value="BC">British Columbia (53.50%)</option>
                <option value="AB">Alberta (48.00%)</option>
                <option value="QC">Quebec (53.31%)</option>
                <option value="NS">Nova Scotia (54.00%)</option>
                <option value="NB">New Brunswick (52.50%)</option>
                <option value="MB">Manitoba (50.40%)</option>
                <option value="SK">Saskatchewan (47.50%)</option>
                <option value="PE">P.E.I. (51.75%)</option>
                <option value="NL">Newfoundland (54.80%)</option>
              </select>
            </div>
          </div>

          {/* 3-Year Carry-Back Toggle */}
          <div>
            <button
              type="button"
              onClick={() => onChange({ ...inputs, enableRetroactive: !inputs.enableRetroactive })}
              className="w-full flex items-center justify-between text-[11px] font-medium text-blue-400 hover:text-blue-300 py-1 transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                3-Year Carry-Back Optimizer (2025 / 2024 / 2023)
              </span>
              {inputs.enableRetroactive ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {inputs.enableRetroactive && (
              <div className="mt-2 p-2.5 bg-slate-950 rounded-lg border border-blue-900/40 grid grid-cols-3 gap-2">
                {[
                  { key: 'incomeYearMinus1' as const, label: '2025 Income' },
                  { key: 'incomeYearMinus2' as const, label: '2024 Income' },
                  { key: 'incomeYearMinus3' as const, label: '2023 Income' },
                ].map((yr) => (
                  <div key={yr.key}>
                    <label className="text-[10px] text-slate-500 block mb-0.5">{yr.label}</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={inputs[yr.key] || ''}
                      onChange={(e) => onChange({ ...inputs, [yr.key]: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded py-1 px-2 text-white text-xs font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 2. Allocation, Credit Type & Monthly Rollover */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 block">
            2. Allocation & Credit Structure
          </span>

          <div className="grid grid-cols-5 gap-1.5">
            {presets.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => onChange({ ...inputs, purchaseAmount: amount })}
                className={`py-1.5 rounded-lg border text-xs font-bold font-mono transition-all ${
                  inputs.purchaseAmount === amount
                    ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                ${(amount / 1000).toFixed(0)}k
              </button>
            ))}
          </div>

          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
            <input
              type="number"
              step="1000"
              value={inputs.purchaseAmount}
              onChange={(e) => onChange({ ...inputs, purchaseAmount: Number(e.target.value) })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-7 pr-3 text-white text-base font-bold font-mono focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>

          {/* Federal ITC Program */}
          <div>
            <label className="text-[11px] text-slate-400 block mb-1.5">Federal Tax Credit Type</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'critical_mineral', label: '30% CMETC', sub: 'Critical' },
                  { id: 'standard_mineral', label: '15% METC', sub: 'Standard' },
                  { id: 'none', label: '0% CEE Only', sub: 'No ITC' },
                ] as { id: ExplorationCreditType; label: string; sub: string }[]
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChange({ ...inputs, creditType: c.id })}
                  className={`py-1.5 px-2 rounded-lg border text-center transition-all ${
                    inputs.creditType === c.id
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">{c.label}</div>
                  <div className="text-[10px] opacity-75">{c.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Tranche Rollover Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] text-slate-400 flex items-center gap-1">
                <Repeat className="w-3 h-3 text-indigo-400" />
                Monthly Tranche Rollover
              </label>
              {currentRounds > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...inputs,
                      reinvestGrossProceeds: !(inputs.reinvestGrossProceeds ?? true),
                    })
                  }
                  className="text-[10px] font-mono text-indigo-300 hover:text-indigo-200 underline decoration-indigo-500/50"
                >
                  Rolling: {(inputs.reinvestGrossProceeds ?? true) ? 'Gross Proceeds' : 'Net of Fees'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { rounds: 1, label: '1x (Single)' },
                { rounds: 2, label: '2x Roll' },
                { rounds: 3, label: '3x Roll' },
                { rounds: 4, label: '4x Roll' },
              ].map((opt) => (
                <button
                  key={opt.rounds}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...inputs,
                      enableReinvestment: opt.rounds > 1,
                      reinvestmentRounds: opt.rounds > 1 ? opt.rounds : 2,
                    })
                  }
                  className={`py-1.5 px-2 rounded-lg border text-xs font-semibold transition-all ${
                    currentRounds === opt.rounds
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Term Sheet Overrides (Directly accessible) */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 block">
            3. Dealer Term Sheet Parameters
          </span>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-slate-400">Liquidity Factor</label>
                <span className="text-[10px] font-mono text-sky-400">
                  {((1 / liqFactor) * 100).toFixed(1)}% back
                </span>
              </div>
              <input
                type="number"
                step="0.01"
                min="1.0"
                value={liqFactor}
                onChange={(e) => onChange({ ...inputs, liquidityFactor: Number(e.target.value) || 1.5 })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-slate-400">Provincial ITC %</label>
                <span className="text-[10px] text-slate-500">ON 5% / BC 20%</span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="35"
                  value={currentProvItcPct}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    onChange({
                      ...inputs,
                      provincialItcRateOverride: isNaN(v) ? 0 : Number((v / 100).toFixed(4)),
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 pl-2.5 pr-6 text-white text-sm font-mono outline-none focus:border-indigo-500"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">%</span>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] text-slate-400">Dealer, Legal & Banking Fee %</label>
              <span className="text-[10px] font-mono text-rose-400">{fmt(outputs.feesPayable)} total</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-28 shrink-0">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="25"
                  value={currentFeePct}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    onChange({ ...inputs, feeRate: isNaN(v) ? 0 : Number((v / 100).toFixed(6)) });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 pl-2.5 pr-6 text-white text-sm font-mono outline-none focus:border-indigo-500"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">%</span>
              </div>
              <div className="grid grid-cols-4 gap-1 flex-1">
                {[8, 10, 10.22, 12].map((pct) => {
                  const isSelected = Math.abs(currentFeePct - pct) < 0.05;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => onChange({ ...inputs, feeRate: Number((pct / 100).toFixed(6)) })}
                      className={`py-1.5 rounded-lg text-[11px] font-mono font-semibold border transition-all ${
                        isSelected
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: PRO ANALYTICS & LIVE ACCOUNTING LEDGER */}
      <div className="lg:col-span-7 space-y-5">
        {/* 1. 4-KPI EXECUTIVE STRIP */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Year 1 Cash Profit</div>
            <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
              {fmtSigned(outputs.profit2026)}
            </div>
            <div className="text-[11px] font-mono text-emerald-500/90 mt-0.5">
              {outputs.afterTaxReturn2026.toFixed(1)}% on float
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Net Profit (Post-Y2)</div>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {fmtSigned(outputs.overallProfit)}
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              {outputs.overallAfterTaxReturn.toFixed(1)}% after-tax ROI
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pre-Tax GIC Equiv.</div>
            <div className="text-2xl font-black font-mono text-sky-400 mt-1">
              {outputs.equivalentGicReturn.toFixed(1)}%
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              vs. {(outputs.combinedMarginalRate * 100).toFixed(1)}% tax rate
            </div>
          </div>

          <div
            className={`rounded-2xl p-4 border ${
              amt.isAmtTriggered
                ? 'bg-amber-950/30 border-amber-500/50'
                : 'bg-slate-900 border-emerald-500/30'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>2024 AMT Status</span>
              {amt.isAmtTriggered ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              )}
            </div>
            {amt.isAmtTriggered ? (
              <>
                <div className="text-xl font-black font-mono text-amber-400 mt-1">
                  +{fmt(amt.additionalAmtPayable)}
                </div>
                <div className="text-[10px] text-amber-300/90 mt-0.5">7-yr carryforward</div>
              </>
            ) : (
              <>
                <div className="text-xl font-black font-mono text-emerald-400 mt-1">Safe</div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  {fmt(amt.headroomBeforeAmt)} tax headroom
                </div>
              </>
            )}
          </div>
        </div>

        {/* 2. LIVE ACCOUNTING LINE-ITEM LEDGER */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-5 py-3.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Live Deal & Tax Accounting Sheet
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              2026 Tax Bill: <span className="line-through text-rose-400/80">{fmt(baselineTaxBill)}</span>{' '}
              <ArrowRight className="w-3 h-3 inline text-slate-500 mx-0.5" />{' '}
              <strong className="text-emerald-400">{fmt(newTaxBill)}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800 text-xs">
            {/* Left half: Cash Flow & Liquidity */}
            <div className="p-5 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-2">
                Cash Flow & Liquidity Mechanics
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Initial Wire (Month 1)</span>
                <span className="font-mono font-semibold text-white">{fmt(outputs.initialCapitalCommitted)}</span>
              </div>
              {reInv && (
                <div className="flex justify-between">
                  <span className="text-indigo-300">Cumulative Share Purchase ({reInv.totalRounds}x)</span>
                  <span className="font-mono font-semibold text-indigo-300">{fmt(outputs.purchaseAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Gross Liquidity Proceeds (BB)</span>
                <span className="font-mono text-slate-200">{fmt(outputs.liquidityProceeds)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Dealer & Legal Fees (CC)</span>
                <span className="font-mono text-rose-400">-{fmt(outputs.feesPayable)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Net Cash Returned to Bank</span>
                <span className="font-mono font-semibold text-sky-400">{fmtSigned(outputs.netCashProceeds)}</span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-800 font-bold text-sm">
                <span className="text-slate-200">Net Cash Outlay (Float)</span>
                <span className="font-mono text-amber-300">{fmt(outputs.netCashOutlay)}</span>
              </div>
            </div>

            {/* Right half: Tax Credits & Deductions */}
            <div className="p-5 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                CRA Tax Effects (2026 & 2027)
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Federal CEE + Fee Tax Savings</span>
                <span className="font-mono text-slate-200">+{fmt(outputs.federalCeeSavings)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Provincial CEE + Fee Tax Savings</span>
                <span className="font-mono text-slate-200">+{fmt(outputs.provincialCeeSavings)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  Federal ITC ({inputs.creditType === 'critical_mineral' ? '30%' : inputs.creditType === 'standard_mineral' ? '15%' : '0%'})
                </span>
                <span className="font-mono text-emerald-300">+{fmt(outputs.federalItc)}</span>
              </div>
              {outputs.provincialItc > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Provincial ITC (EE)</span>
                  <span className="font-mono text-emerald-300">+{fmt(outputs.provincialItc)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Capital Gains Tax (50% of BB)</span>
                <span className="font-mono text-rose-400">-{fmt(outputs.capitalGainsTaxPayable)}</span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-800 font-bold text-sm">
                <span className="text-slate-200">Net 2026 Tax Savings</span>
                <span className="font-mono text-emerald-400">+{fmt(outputs.netTaxSavings2026)}</span>
              </div>
              <div className="flex justify-between text-[11px] pt-1 text-slate-400">
                <span>Less: 2027 Tax on ITC Inclusion (GG)</span>
                <span className="font-mono text-rose-400">-{fmt(outputs.taxOnItcInclusion2027)}</span>
              </div>
            </div>
          </div>

          {/* AMT Detail Bar */}
          <div className="px-5 py-3 bg-slate-950/60 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className={`w-3.5 h-3.5 ${amt.isAmtTriggered ? 'text-amber-400' : 'text-emerald-400'}`} />
              <span>
                Regular Fed Tax: <strong className="font-mono text-slate-200">{fmt(amt.regularFederalTax)}</strong> vs. Net Fed AMT:{' '}
                <strong className="font-mono text-slate-200">{fmt(amt.netFederalAmt)}</strong>
              </span>
            </div>
            <span className="font-mono">
              AMT Adj. Income: <strong className="text-slate-200">{fmt(amt.amtAdjustedTaxableIncome)}</strong> (Exempt: $173,205)
            </span>
          </div>
        </div>

        {/* 3. CONDITIONAL: MONTHLY ROLLOVER TRANCHE TABLE */}
        {reInv && (
          <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5" />
                Monthly Tranche Schedule ({reInv.totalRounds} Months)
              </span>
              <span className="font-mono text-emerald-400 font-semibold">
                {(reInv.totalCumulativePurchase / reInv.initialCashInjected).toFixed(2)}x Write-Off Multiplier
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {reInv.rounds.map((r) => (
                <div key={r.roundNumber} className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-0.5">
                  <div className="text-[10px] text-slate-400">{r.monthLabel}</div>
                  <div className="font-mono font-bold text-white">{fmt(r.purchaseAmount)}</div>
                  <div className="text-[10px] font-mono text-sky-400">Liq: {fmt(r.grossLiquidityProceeds)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. CONDITIONAL: 3-YEAR CARRY-BACK BREAKDOWN */}
        {carryBack && carryBack.totalRetroactiveRefund > 0 && (
          <div className="bg-slate-900 border border-blue-500/30 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-blue-300 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                3-Year Retroactive Carry-Back Optimization
              </span>
              <span className="font-mono font-bold text-blue-400">
                +{fmt(carryBack.totalRetroactiveRefund)} CRA Cheque
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex justify-between">
                <span className="text-slate-400">2025:</span>
                <span className="font-mono font-semibold text-white">+{fmt(carryBack.refundFromYearMinus1)}</span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex justify-between">
                <span className="text-slate-400">2024:</span>
                <span className="font-mono font-semibold text-white">+{fmt(carryBack.refundFromYearMinus2)}</span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex justify-between">
                <span className="text-slate-400">2023:</span>
                <span className="font-mono font-semibold text-white">+{fmt(carryBack.refundFromYearMinus3)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
