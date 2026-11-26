import React, { useState, useMemo } from 'react';
import {
  CalculatorInputs,
  CompensationBreakdown,
  DEAL_ARCHETYPES,
  DealArchetypeId,
  ExplorationCreditType,
  FlowThroughOutputs,
  ProvinceCode,
} from '../calculator/types';
import { calculateRsuTaxBite, estimateTotalTax } from '../calculator/taxEngine';
import { findMaxAmtSafePurchase } from '../calculator/flowThroughEngine';
import { NavTab } from './Header';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  HelpCircle,
  History,
  Info,
  Pin,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';

interface RsuCalculatorViewProps {
  inputs: CalculatorInputs;
  compensation: CompensationBreakdown;
  onCompensationChange: (comp: CompensationBreakdown) => void;
  onChange: (inputs: CalculatorInputs) => void;
  outputs: FlowThroughOutputs;
  onShowAdvancedMath: () => void;
  onNavigateTab: (tab: NavTab) => void;
  calculatorMode: 'simple' | 'pro';
  onCalculatorModeChange: (mode: 'simple' | 'pro') => void;
}

interface PinnedScenario {
  label: string;
  purchaseAmount: number;
  netCashOutlay: number;
  profit2026: number;
  overallProfit: number;
  equivalentGicReturn: number;
  isAmtTriggered: boolean;
  headroomBeforeAmt: number;
  additionalAmtPayable: number;
}

const PROVINCE_OPTIONS: { code: ProvinceCode; label: string; rateHint: string }[] = [
  { code: 'ON', label: 'Ontario', rateHint: '53.53%' },
  { code: 'BC', label: 'British Columbia', rateHint: '53.50%' },
  { code: 'AB', label: 'Alberta', rateHint: '48.00%' },
  { code: 'QC', label: 'Quebec', rateHint: '53.31%' },
  { code: 'NS', label: 'Nova Scotia', rateHint: '54.00%' },
  { code: 'NB', label: 'New Brunswick', rateHint: '52.50%' },
  { code: 'MB', label: 'Manitoba', rateHint: '50.40%' },
  { code: 'SK', label: 'Saskatchewan', rateHint: '47.50%' },
  { code: 'PE', label: 'P.E.I.', rateHint: '51.75%' },
  { code: 'NL', label: 'Newfoundland', rateHint: '54.80%' },
];

const fmt = (val: number) => `$${Math.round(val).toLocaleString()}`;
const fmtSigned = (val: number) =>
  val >= 0 ? `+$${Math.round(val).toLocaleString()}` : `-$${Math.abs(Math.round(val)).toLocaleString()}`;

export const RsuCalculatorView: React.FC<RsuCalculatorViewProps> = ({
  inputs,
  compensation,
  onCompensationChange,
  onChange,
  outputs,
  onShowAdvancedMath,
  onNavigateTab,
  calculatorMode,
  onCalculatorModeChange,
}) => {
  const [incomeInputMode, setIncomeInputMode] = useState<'rsu' | 'total'>('rsu');
  const [termSheetMode, setTermSheetMode] = useState<'factor' | 'exact'>('factor');
  const [subSharePrice, setSubSharePrice] = useState<number>(4.94);
  const [saleSharePrice, setSaleSharePrice] = useState<number>(3.49);
  const [exactFeeDollars, setExactFeeDollars] = useState<number>(Math.round(inputs.purchaseAmount * (inputs.feeRate ?? 0.102245)));
  const [pinnedA, setPinnedA] = useState<PinnedScenario | null>(null);
  const [copiedCpa, setCopiedCpa] = useState(false);

  const isPro = calculatorMode === 'pro';
  const reInv = outputs.reinvestmentDetails;
  const carryBack = outputs.carryBackDetails;
  const { amt } = outputs;

  const rsuAnalysis = useMemo(
    () =>
      calculateRsuTaxBite(
        compensation.baseSalary + compensation.cashBonus,
        compensation.rsuVesting,
        inputs.province
      ),
    [compensation, inputs.province]
  );

  const maxAmtSafe = useMemo(
    () => findMaxAmtSafePurchase(inputs),
    [
      inputs.estimatedIncome,
      inputs.province,
      inputs.creditType,
      inputs.liquidityFactor,
      inputs.feeRate,
      inputs.provincialItcRateOverride,
      inputs.enableReinvestment,
      inputs.reinvestmentRounds,
      inputs.reinvestGrossProceeds,
      inputs.enableRetroactive,
      inputs.incomeYearMinus1,
      inputs.incomeYearMinus2,
      inputs.incomeYearMinus3,
      inputs.priorYearItcInclusion,
      inputs.otherCapitalGains,
    ]
  );

  const effectiveBaselineTaxable =
    inputs.estimatedIncome +
    (inputs.priorYearItcInclusion || 0) +
    (inputs.otherCapitalGains || 0) * 0.5;
  const baselineTaxBill = Math.round(estimateTotalTax(effectiveBaselineTaxable, inputs.province));
  const newTaxBill = Math.max(0, baselineTaxBill - Math.round(outputs.netTaxSavings2026));
  const taxReductionPct =
    baselineTaxBill > 0
      ? Math.min(100, Math.round(((baselineTaxBill - newTaxBill) / baselineTaxBill) * 100))
      : 0;

  const updateCompensationField = (field: keyof CompensationBreakdown, value: number) => {
    const safeVal = Math.max(0, value);
    const updated = { ...compensation, [field]: safeVal };
    onCompensationChange(updated);
    const newTotal = updated.baseSalary + updated.cashBonus + updated.rsuVesting;
    onChange({ ...inputs, estimatedIncome: newTotal });
  };

  const applyDealArchetype = (archetypeId: DealArchetypeId) => {
    const arch = DEAL_ARCHETYPES[archetypeId];
    onChange({
      ...inputs,
      creditType: arch.creditType,
      liquidityFactor: arch.defaultLiquidityFactor,
      feeRate: arch.defaultFeeRate,
      liquidityProceedsOverride: undefined,
      feeAmountOverride: undefined,
    });
  };

  const applyExactTermSheet = (nextSub: number, nextSale: number, nextFee: number) => {
    const safeSub = Math.max(0.01, nextSub);
    const safeSale = Math.max(0.01, Math.min(safeSub, nextSale));
    const impliedFactor = Number((safeSub / safeSale).toFixed(4));
    const impliedFeeRate =
      inputs.purchaseAmount > 0 ? Number((Math.max(0, nextFee) / inputs.purchaseAmount).toFixed(6)) : 0;

    setSubSharePrice(nextSub);
    setSaleSharePrice(nextSale);
    setExactFeeDollars(nextFee);

    onChange({
      ...inputs,
      liquidityFactor: impliedFactor,
      feeRate: impliedFeeRate,
      liquidityProceedsOverride: undefined,
      feeAmountOverride: undefined,
    });
  };

  const handlePinScenario = () => {
    const creditLabel =
      inputs.creditType === 'critical_mineral'
        ? '30% CMETC'
        : inputs.creditType === 'standard_mineral'
        ? '15% METC'
        : '0% CEE';
    const rollLabel = currentRounds > 1 ? ` ${currentRounds}x` : '';
    setPinnedA({
      label: `${fmt(inputs.purchaseAmount)} ${creditLabel}${rollLabel} (${liqFactor.toFixed(2)}x)`,
      purchaseAmount: outputs.purchaseAmount,
      netCashOutlay: outputs.netCashOutlay,
      profit2026: outputs.profit2026,
      overallProfit: outputs.overallProfit,
      equivalentGicReturn: outputs.equivalentGicReturn,
      isAmtTriggered: amt.isAmtTriggered,
      headroomBeforeAmt: amt.headroomBeforeAmt,
      additionalAmtPayable: amt.additionalAmtPayable,
    });
  };

  const handleCopyCpaSummary = async () => {
    const creditLabel =
      inputs.creditType === 'critical_mineral'
        ? '30% CMETC (Critical Mineral)'
        : inputs.creditType === 'standard_mineral'
        ? '15% METC (Standard Mineral)'
        : '0% CEE Only';

    const lines = [
      'CANADIAN FLOW-THROUGH SHARE TAX ESTIMATE (FOR CPA REVIEW)',
      '--------------------------------------------------------',
      `Province: ${inputs.province} | Combined Top Marginal Rate: ${(outputs.combinedMarginalRate * 100).toFixed(2)}%`,
      `2026 Estimated Income: ${fmt(inputs.estimatedIncome)}` +
        (inputs.priorYearItcInclusion ? ` | Prior-Year ITC Inclusion: +${fmt(inputs.priorYearItcInclusion)}` : '') +
        (inputs.otherCapitalGains ? ` | Other 2026 Realized Cap Gains: ${fmt(inputs.otherCapitalGains)}` : ''),
      `Program: ${creditLabel} | Liquidity Factor: ${liqFactor.toFixed(2)} | Fee Rate: ${currentFeePct.toFixed(2)}%`,
      `Initial Wire (Month 1): ${fmt(outputs.initialCapitalCommitted)}` +
        (reInv ? ` | Rolled ${reInv.totalRounds}x -> Cumulative Shares (AA): ${fmt(outputs.purchaseAmount)}` : ''),
      '',
      'CASH FLOW & LIQUIDITY:',
      `  Gross Liquidity Sale Proceeds (BB / Schedule 3): ${fmt(outputs.liquidityProceeds)}`,
      `  Deductible Dealer & Legal Fees (CC / Line 22100): -${fmt(outputs.feesPayable)}`,
      `  Net Cash Returned to Personal Bank: ${fmtSigned(outputs.netCashProceeds)}`,
      `  Net Out-of-Pocket Winter Float: ${fmt(outputs.netCashOutlay)}`,
      '',
      'CRA TAX EFFECTS (YEAR 1 & YEAR 2):',
      `  Federal CEE Savings (Form T1229): +${fmt(outputs.federalCeeSavings)}`,
      `  Provincial CEE Savings (Form T1229): +${fmt(outputs.provincialCeeSavings)}`,
      `  Fee Tax Benefit (Line 22100): +${fmt(outputs.feeTaxBenefit)}`,
      `  Federal ITC (Form T2038): +${fmt(outputs.federalItc)}`,
      ...(outputs.provincialItc > 0 ? [`  Provincial ITC (EE): +${fmt(outputs.provincialItc)}`] : []),
      `  Capital Gains Tax ($0 ACB, 50% of BB): -${fmt(outputs.capitalGainsTaxPayable)}`,
      `  Net Year-1 Tax Savings: +${fmt(outputs.netTaxSavings2026)}`,
      ...(carryBack && carryBack.totalRetroactiveRefund > 0
        ? [`  3-Year Carry-Back Refund: +${fmt(carryBack.totalRetroactiveRefund)}`]
        : []),
      `  Year-2 Tax on Federal ITC Income Inclusion (GG): -${fmt(outputs.taxOnItcInclusion2027)}`,
      '',
      'OUTCOMES & 2024 BILL C-69 AMT (FORM T691):',
      `  Year-1 Cash Profit: ${fmtSigned(outputs.profit2026)} (${outputs.afterTaxReturn2026.toFixed(1)}% on float)`,
      `  Final Net Profit (Post Year-2 Inclusion): ${fmtSigned(outputs.overallProfit)} (${outputs.overallAfterTaxReturn.toFixed(1)}% ROI / ${outputs.equivalentGicReturn.toFixed(1)}% GIC equiv.)`,
      `  2024 AMT Status: ${amt.isAmtTriggered ? `TRIGGERED (+${fmt(amt.additionalAmtPayable)} recoverable over 7 yrs)` : `SAFE (${fmt(amt.headroomBeforeAmt)} tax headroom)`}`,
      `  Regular Fed Tax: ${fmt(amt.regularFederalTax)} vs. Net Fed AMT: ${fmt(amt.netFederalAmt)}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedCpa(true);
      setTimeout(() => setCopiedCpa(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked in headless context
    }
  };

  const selectedArchetype: DealArchetypeId | null =
    inputs.creditType === 'critical_mineral' &&
    Math.abs((inputs.liquidityFactor ?? 1.5) - 1.5) < 0.01
      ? 'critical_mineral_30'
      : inputs.creditType === 'standard_mineral' &&
        Math.abs((inputs.liquidityFactor ?? 1.5) - 1.4149) < 0.01
      ? 'standard_mineral_15'
      : null;

  const presets = isPro ? [20000, 50000, 105000, 190000, 250000] : [20000, 50000, 100000, 150000];
  const currentRounds = inputs.enableReinvestment ? (inputs.reinvestmentRounds ?? 2) : 1;
  const liqFactor = inputs.liquidityFactor ?? 1.5;
  const currentFeePct = Number(((inputs.feeRate ?? 0.102245) * 100).toFixed(4));
  const currentProvItcPct = Number(((inputs.provincialItcRateOverride ?? 0) * 100).toFixed(2));

  const initialCash = Math.round(outputs.initialCapitalCommitted);
  const totalPurchase = Math.round(outputs.purchaseAmount);
  const netProceeds = Math.round(outputs.netCashProceeds);
  const netFloat = Math.round(outputs.netCashOutlay);
  const year1CashProfit = Math.round(outputs.profit2026);
  const overallProfit = Math.round(outputs.overallProfit);
  const year2Tax = Math.round(outputs.taxOnItcInclusion2027);
  const taxSavedThisSpring = Math.round(
    outputs.netTaxSavings2026 + (carryBack?.totalRetroactiveRefund || 0)
  );

  return (
    <div className="space-y-6">
      {/* Calm Context Strip + Simple/Pro Sub-Toggle */}
      <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          {!isPro ? (
            <>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                <strong className="text-white">What is a flow-through share?</strong> Canadian exploration companies pass 100% of their tax write-offs (+ a 15%–30% federal credit) to high-tax-bracket earners, while a pre-arranged institutional buyer purchases your shares at closing so you don&apos;t hold mining stock.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('skeptic')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <span>Sounds too good to be true? Read the Skeptic&apos;s Breakdown &amp; Real Risks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              <strong className="text-white">Deal-Desk Mode:</strong> Enter exact term-sheet share prices, include prior-year ITC inclusion or other 2026 capital gains for accurate Bill C-69 AMT headroom, pin deals to compare A vs. B, and copy a CPA summary.
            </p>
          )}
        </div>

        {/* Simple Estimator vs Deal Desk / Pro Switch */}
        <div
          role="tablist"
          aria-label="Calculator detail level"
          className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center self-start md:self-center shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isPro}
            onClick={() => onCalculatorModeChange('simple')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              !isPro
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Simple Estimator</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isPro}
            onClick={() => onCalculatorModeChange('pro')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              isPro
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Deal Desk / Pro</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: INPUTS */}
        <div className="lg:col-span-5 bg-slate-900/95 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-6 shadow-xl">
          {/* 1. Compensation & Province */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                1. Compensation &amp; Province
              </span>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                {isPro
                  ? `Fed ${(outputs.federalMarginalRate * 100).toFixed(1)}% + Prov ${(outputs.provincialMarginalRate * 100).toFixed(2)}% = ${(outputs.combinedMarginalRate * 100).toFixed(2)}%`
                  : `${(outputs.combinedMarginalRate * 100).toFixed(1)}% Top Bracket`}
              </span>
            </div>

            {/* Mode Switch: Base+Bonus+RSUs vs Total Income */}
            <div className="flex items-center justify-between gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setIncomeInputMode('rsu')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                  incomeInputMode === 'rsu' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Base + Bonus + RSUs
              </button>
              <button
                type="button"
                onClick={() => setIncomeInputMode('total')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                  incomeInputMode === 'total' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Total T4 Income
              </button>
            </div>

            {incomeInputMode === 'rsu' ? (
              <div className="space-y-3">
                {/* Base / Bonus / RSU Inputs */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Base Salary</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                      <input
                        type="number"
                        step="5000"
                        value={compensation.baseSalary}
                        onChange={(e) => updateCompensationField('baseSalary', Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-5 pr-2 text-white text-xs sm:text-sm font-bold font-mono focus:ring-1 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Cash Bonus</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                      <input
                        type="number"
                        step="5000"
                        value={compensation.cashBonus}
                        onChange={(e) => updateCompensationField('cashBonus', Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-5 pr-2 text-white text-xs sm:text-sm font-bold font-mono focus:ring-1 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Vested RSUs</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                      <input
                        type="number"
                        step="5000"
                        value={compensation.rsuVesting}
                        onChange={(e) => updateCompensationField('rsuVesting', Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 pl-5 pr-2 text-emerald-300 text-xs sm:text-sm font-bold font-mono focus:ring-1 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Live RSU Tax Bite Callout */}
                {compensation.rsuVesting > 0 && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-slate-300 flex items-center justify-between gap-2">
                    <span>
                      Incremental CRA tax on {fmt(compensation.rsuVesting)} RSU vests:
                    </span>
                    <span className="font-mono font-bold text-rose-400 shrink-0">
                      -{fmt(rsuAnalysis.rsuIncrementalTax)} ({rsuAnalysis.effectiveRsuTaxRate}%)
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Total 2026 Taxable Income</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
                  <input
                    type="number"
                    step="5000"
                    value={inputs.estimatedIncome}
                    onChange={(e) => onChange({ ...inputs, estimatedIncome: Math.max(0, Number(e.target.value)) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-7 pr-3 text-white text-base font-bold font-mono focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
            )}

            {/* Province + Total Income readout */}
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Province</label>
                <select
                  value={inputs.province}
                  onChange={(e) => onChange({ ...inputs, province: e.target.value as ProvinceCode })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-white text-xs sm:text-sm font-medium focus:ring-1 focus:ring-emerald-500 outline-none cursor-pointer"
                >
                  {PROVINCE_OPTIONS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label} ({p.rateHint})
                    </option>
                  ))}
                </select>
              </div>
              <div className="bg-slate-950 border border-slate-800/80 rounded-xl px-3 py-2 text-right">
                <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Combined Total Comp</span>
                <span className="text-sm font-bold font-mono text-white">{fmt(inputs.estimatedIncome)}</span>
              </div>
            </div>

            {/* Proactive Accredited Investor Notice for < $200k income */}
            {inputs.estimatedIncome < 200000 && (
              <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-3 text-[11px] text-amber-200 leading-relaxed">
                <strong className="text-amber-300">Eligibility Note:</strong> Private flow-through offerings typically require Accredited Investor status ($200k+ solo / $300k+ joint income for 2 prior years + current, or $1M+ liquid assets).{' '}
                <button
                  type="button"
                  onClick={() => onNavigateTab('closing')}
                  className="underline text-amber-300 hover:text-amber-200 font-semibold"
                >
                  Check eligibility →
                </button>
              </div>
            )}

            {/* Pro Mode: Prior-Year ITC Inclusion & Other 2026 Cap Gains + 3-Year Carry-Back */}
            {isPro && (
              <div className="space-y-3 pt-2 border-t border-slate-800/80">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">
                      Prior-Year ITC Inclusion ($)
                    </label>
                    <input
                      type="number"
                      step="1000"
                      placeholder="0"
                      value={inputs.priorYearItcInclusion || ''}
                      onChange={(e) =>
                        onChange({ ...inputs, priorYearItcInclusion: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white text-xs font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">
                      Other 2026 Cap Gains ($)
                    </label>
                    <input
                      type="number"
                      step="5000"
                      placeholder="0"
                      value={inputs.otherCapitalGains || ''}
                      onChange={(e) =>
                        onChange({ ...inputs, otherCapitalGains: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white text-xs font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onChange({ ...inputs, enableRetroactive: !inputs.enableRetroactive })}
                    className="w-full flex items-center justify-between text-[11px] font-medium text-sky-400 hover:text-sky-300 py-1 transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      3-Year Carry-Back Optimizer (2025 / 2024 / 2023)
                    </span>
                    {inputs.enableRetroactive ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {inputs.enableRetroactive && (
                    <div className="mt-2 p-2.5 bg-slate-950 rounded-xl border border-sky-900/40 grid grid-cols-3 gap-2">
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
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1 px-2 text-white text-xs font-mono outline-none focus:border-sky-500"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. Deal Type & Initial Cash Wire */}
          <div className="space-y-3.5 pt-5 border-t border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  2. Deal Type &amp; Initial Wire
                </span>
                {!isPro && (
                  <div className="relative group">
                    <button
                      type="button"
                      aria-label="Explain deal types"
                      className="text-slate-500 hover:text-slate-300 focus:outline-none"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block group-focus-within:block w-64 p-3 bg-slate-900 border border-slate-700 rounded-xl text-[11px] text-slate-300 shadow-2xl z-50 pointer-events-none leading-relaxed">
                      <p className="font-semibold text-white mb-1">Why two deal types?</p>
                      <p>
                        Critical minerals (lithium, copper, nickel) get a <strong>30% federal tax credit</strong>; standard minerals get <strong>15%</strong>. The institutional buyer buys your shares at a ~29%–33% discount to cover their 4-month holding risk.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* AMT-Safe Pill with Tooltip */}
              <div className="relative group">
                {amt.isAmtTriggered ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-500/30 cursor-help">
                    <AlertTriangle className="w-3 h-3" />
                    Triggers AMT
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/20 cursor-help">
                    <ShieldCheck className="w-3 h-3" />
                    AMT-Safe
                  </span>
                )}
                <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-64 p-3 bg-slate-900 border border-slate-700 rounded-xl text-[11px] text-slate-300 shadow-2xl z-50 pointer-events-none leading-relaxed">
                  <p className="font-semibold text-white mb-1">2024 Alternative Minimum Tax (AMT)</p>
                  <p>
                    Canada&apos;s Bill C-69 AMT caps how much tax you can wipe out in one year. Staying <strong>AMT-Safe</strong> avoids an extra Year-1 minimum tax bill.
                  </p>
                </div>
              </div>
            </div>

            {/* Real-World Deal Type Selector */}
            {!isPro ? (
              <div className="grid grid-cols-2 gap-2.5">
                {(['critical_mineral_30', 'standard_mineral_15'] as DealArchetypeId[]).map((id) => {
                  const active = selectedArchetype === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyDealArchetype(id)}
                      className={`text-left p-3 rounded-2xl border transition-all ${
                        active
                          ? 'bg-emerald-950/30 border-emerald-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">
                        {id === 'critical_mineral_30' ? 'Critical Mineral (30%)' : 'Standard Mineral (15%)'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                        {id === 'critical_mineral_30'
                          ? '30% federal credit • Higher ROI'
                          : '15% federal credit • More common'}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                <label className="text-[11px] text-slate-400 block mb-1.5">Federal Tax Credit Program</label>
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
                      onClick={() =>
                        onChange({
                          ...inputs,
                          creditType: c.id,
                          liquidityFactor: c.id === 'standard_mineral' ? 1.4149 : 1.5,
                          feeRate: c.id === 'standard_mineral' ? 0.0962 : 0.102245,
                        })
                      }
                      className={`py-1.5 px-2 rounded-lg border text-center transition-all ${
                        inputs.creditType === c.id
                          ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{c.label}</div>
                      <div className="text-[10px] opacity-75">{c.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Wire Amount Presets & Input */}
            <div className={`grid gap-1.5 ${isPro ? 'grid-cols-5' : 'grid-cols-4'}`}>
              {presets.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => onChange({ ...inputs, purchaseAmount: amount })}
                  className={`py-2 rounded-xl border text-xs font-bold font-mono transition-all ${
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
                onChange={(e) => onChange({ ...inputs, purchaseAmount: Math.max(0, Number(e.target.value)) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-8 pr-4 text-white text-lg font-bold font-mono focus:ring-1 focus:ring-emerald-500 outline-none"
              />
            </div>

            {/* One-Click Max AMT-Safe Optimizer */}
            {maxAmtSafe > 0 && (
              <div className="flex items-center justify-between gap-2 bg-slate-950/90 border border-slate-800/90 rounded-xl px-3 py-2 text-xs">
                <span className="text-slate-400 text-[11px]">
                  Max AMT-safe initial wire ({currentRounds}x): <strong className="font-mono text-slate-200">{fmt(maxAmtSafe)}</strong>
                </span>
                {inputs.purchaseAmount !== maxAmtSafe && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...inputs, purchaseAmount: maxAmtSafe })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 shrink-0"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Snap to {fmt(maxAmtSafe)}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3. Single Tranche vs. Monthly Rollover */}
          <div className="space-y-3 pt-5 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                3. Single Tranche vs. Monthly Rollover
              </span>
              {isPro && currentRounds > 1 && (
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
                  Rolling: {(inputs.reinvestGrossProceeds ?? true) ? 'Gross' : 'Net'}
                </button>
              )}
            </div>

            {!isPro ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onChange({ ...inputs, enableReinvestment: false })}
                  className={`text-left p-3 rounded-2xl border transition-all ${
                    !inputs.enableReinvestment
                      ? 'bg-emerald-950/30 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-0.5">
                    <Zap className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Single Tranche</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    Cash-back returns 3–5 business days after closing.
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
                  className={`text-left p-3 rounded-2xl border transition-all ${
                    inputs.enableReinvestment
                      ? 'bg-indigo-950/40 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-0.5">
                    <Repeat className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Monthly Rollover</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    Dealer holds proceeds &amp; reinvests next month.
                  </p>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { rounds: 1, label: '1x Single' },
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
                    className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-all ${
                      currentRounds === opt.rounds
                        ? 'bg-indigo-500/25 border-indigo-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {inputs.enableReinvestment && reInv && (
              <div className="p-3 bg-slate-950 border border-indigo-500/30 rounded-2xl space-y-2.5 animate-in fade-in duration-200">
                {!isPro && (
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
                )}
                <div className="text-xs text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400">Cumulative Share Write-Offs:</span>
                  <span className="font-mono font-bold text-indigo-300">
                    {fmt(initialCash)} → {fmt(totalPurchase)} ({(totalPurchase / Math.max(1, initialCash)).toFixed(2)}x)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 4. Deal Desk Term Sheet Overrides (Pro mode only) */}
          {isPro && (
            <div className="space-y-3 pt-5 border-t border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  4. Term-Sheet Parameters
                </span>
                <div className="bg-slate-950 p-0.5 rounded-lg border border-slate-800 flex text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTermSheetMode('factor')}
                    className={`px-2 py-0.5 rounded font-semibold ${
                      termSheetMode === 'factor' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Factor &amp; %
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTermSheetMode('exact');
                      const estFee = Number((inputs.purchaseAmount * (inputs.feeRate ?? 0.102245)).toFixed(2));
                      setExactFeeDollars(estFee);
                    }}
                    className={`px-2 py-0.5 rounded font-semibold ${
                      termSheetMode === 'exact' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Exact Sheet ($)
                  </button>
                </div>
              </div>

              {termSheetMode === 'factor' ? (
                <>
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
                      <label className="text-[11px] text-slate-400">Dealer, Legal &amp; Banking Fee %</label>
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
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">%</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 flex-1">
                        {[8, 9.62, 10.22, 12].map((pct) => {
                          const isSelected = Math.abs(currentFeePct - pct) < 0.05;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => onChange({ ...inputs, feeRate: Number((pct / 100).toFixed(6)) })}
                              className={`py-1.5 rounded-lg text-[11px] font-mono font-semibold border transition-all ${
                                isSelected
                                  ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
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
                </>
              ) : (
                <div className="space-y-3 bg-slate-950 p-3.5 rounded-xl border border-indigo-900/40">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Sub Price / Sh</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={subSharePrice}
                        onChange={(e) => applyExactTermSheet(Number(e.target.value), saleSharePrice, exactFeeDollars)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Sale Price / Sh</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={saleSharePrice}
                        onChange={(e) => applyExactTermSheet(subSharePrice, Number(e.target.value), exactFeeDollars)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Total Fees ($)</label>
                      <input
                        type="number"
                        step="100"
                        min="0"
                        value={exactFeeDollars}
                        onChange={(e) => applyExactTermSheet(subSharePrice, saleSharePrice, Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-2 text-white text-xs font-mono outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>
                      Implied Factor: <strong className="font-mono text-sky-400">{liqFactor.toFixed(4)}x</strong>
                    </span>
                    <span>
                      Implied Fee: <strong className="font-mono text-rose-400">{currentFeePct.toFixed(2)}%</strong>
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: OUTPUTS */}
        <div className="lg:col-span-7 space-y-5">
          {!isPro ? (
            /* SIMPLE MODE OUTPUTS */
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              {amt.isAmtTriggered && (
                <div className="bg-amber-950/50 border-b border-amber-500/30 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong className="text-amber-300">2024 AMT Triggered:</strong> Adds {fmt(amt.additionalAmtPayable)} in Year-1 minimum tax (recoverable over 7 years against regular tax).
                    </span>
                  </div>
                  {maxAmtSafe > 0 && (
                    <button
                      type="button"
                      onClick={() => onChange({ ...inputs, purchaseAmount: maxAmtSafe })}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-semibold shrink-0"
                    >
                      Set to {fmt(maxAmtSafe)}
                    </button>
                  )}
                </div>
              )}

              <div className="p-6 sm:p-7 space-y-6">
                {/* Two-Horizon Profit Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-slate-950 to-emerald-950/30 rounded-2xl p-5 border border-emerald-500/30">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Spring Cash Profit (Year 1)
                    </span>
                    <div className="text-3xl sm:text-4xl font-black font-mono text-emerald-400 tracking-tight mt-1.5">
                      {fmtSigned(year1CashProfit)}
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Estimated April CRA refund above your {fmt(netFloat)} winter float ({outputs.afterTaxReturn2026.toFixed(1)}% cash return).
                    </p>
                  </div>

                  <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Final Net Profit (If Done Once)
                    </span>
                    <div className="text-3xl sm:text-4xl font-black font-mono text-white tracking-tight mt-1.5">
                      {fmtSigned(overallProfit)}
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Net of Year-2 tax on the federal credit (-{fmt(year2Tax)}) — equal to a{' '}
                      <strong className="text-sky-400">{outputs.equivalentGicReturn.toFixed(1)}% pre-tax GIC</strong>.
                    </p>
                  </div>
                </div>

                {/* 2026 CRA Tax Bill Visual Bar */}
                <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800/90 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-200">
                      Estimated 2026 CRA Tax Bill Drops by{' '}
                      <strong className="text-emerald-400">{taxReductionPct}%</strong>
                    </span>
                    <span className="font-mono text-xs">
                      <span className="line-through text-rose-400/80">{fmt(baselineTaxBill)}</span>
                      <ArrowRight className="w-3 h-3 inline mx-1.5 text-slate-500" />
                      <strong className="text-emerald-400">{fmt(newTaxBill)}</strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                    <div
                      className="bg-slate-600 h-full transition-all duration-500"
                      style={{ width: `${Math.max(5, 100 - taxReductionPct)}%` }}
                    />
                    <div
                      className="bg-emerald-500 h-full transition-all duration-500"
                      style={{ width: `${taxReductionPct}%` }}
                    />
                  </div>
                </div>

                {/* Real-World 3-Stage Cash Timeline */}
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Realistic Cash Timeline (Not Just Paper Numbers)</span>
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
                    <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-amber-400 uppercase">
                          {reInv ? `1. Months 1–${reInv.totalRounds}` : '1. ~6–9 Bus. Days'}
                        </span>
                        <span className="text-slate-500">Full Float</span>
                      </div>
                      <div className="text-2xl font-extrabold font-mono text-white">
                        {fmt(initialCash)}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {reInv
                          ? `Wired 3–4 business days before Month 1 closing; rolled ${reInv.totalRounds}x to generate ${fmt(totalPurchase)} of write-offs.`
                          : 'Wired 3–4 business days before closing; liquidity cash-back returns 3–5 business days after closing.'}
                      </p>
                    </div>

                    <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800/90 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-sky-400 uppercase">2. Over Winter</span>
                        <span className="text-slate-500">4–5 Months</span>
                      </div>
                      <div className="text-2xl font-extrabold font-mono text-sky-400">
                        {fmt(netFloat)}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {netProceeds > 0
                          ? `Dealer returns +${fmt(netProceeds)} net of fees. Only ${fmt(netFloat)} remains out-of-pocket until tax filing.`
                          : `All proceeds rolled into extra tranches. Net float carried until April is ${fmt(netFloat)}.`}
                      </p>
                    </div>

                    <div className="bg-emerald-950/20 rounded-2xl p-4 border border-emerald-500/30 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-emerald-400 uppercase">3. March – May</span>
                        <span className="text-emerald-400/80">$0 Tied Up</span>
                      </div>
                      <div className="text-2xl font-extrabold font-mono text-emerald-400">
                        +{fmt(taxSavedThisSpring)}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        T101 slip arrives by Mar 31. April CRA refund repays your {fmt(netFloat)} float + leaves{' '}
                        <strong className="text-emerald-300">{fmtSigned(year1CashProfit)} cash</strong>.
                      </p>
                    </div>
                  </div>
                </div>

                {/* RSU Funding & Dec 31 Hard Deadline Note */}
                <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-slate-400">
                  <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-slate-200">RSU Timing &amp; Dec 31 Cutoff:</strong> Unlike RRSPs (March 1), flow-through shares must close before <strong className="text-slate-200">December 31</strong>. Selling freshly vested RSUs triggers ~$0 extra capital gain, but budget ~2 weeks to settle &amp; move cash into personal chequing before the wire deadline.{' '}
                    <button
                      type="button"
                      onClick={() => onNavigateTab('closing')}
                      className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-0.5"
                    >
                      Pre-flight readiness checklist →
                    </button>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* DEAL DESK / PRO MODE OUTPUTS */
            <div className="space-y-5">
              {/* 4-KPI Executive Strip */}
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

              {/* Pinned Scenario A vs. Current (Scenario B) Comparison Strip */}
              {pinnedA && (
                <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-4 space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                      <Pin className="w-3.5 h-3.5" />
                      <span>Scenario A ({pinnedA.label}) vs. Current (Scenario B)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPinnedA(null)}
                      className="text-slate-400 hover:text-white inline-flex items-center gap-1 text-[11px]"
                    >
                      <X className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    {[
                      {
                        label: 'Net Float',
                        a: fmt(pinnedA.netCashOutlay),
                        b: fmt(outputs.netCashOutlay),
                        delta: outputs.netCashOutlay - pinnedA.netCashOutlay,
                        invertGood: true,
                      },
                      {
                        label: 'Year 1 Profit',
                        a: fmtSigned(pinnedA.profit2026),
                        b: fmtSigned(outputs.profit2026),
                        delta: outputs.profit2026 - pinnedA.profit2026,
                      },
                      {
                        label: 'Final Net Profit',
                        a: fmtSigned(pinnedA.overallProfit),
                        b: fmtSigned(outputs.overallProfit),
                        delta: outputs.overallProfit - pinnedA.overallProfit,
                      },
                      {
                        label: 'AMT Headroom',
                        a: pinnedA.isAmtTriggered ? `-${fmt(pinnedA.additionalAmtPayable)}` : fmt(pinnedA.headroomBeforeAmt),
                        b: amt.isAmtTriggered ? `-${fmt(amt.additionalAmtPayable)}` : fmt(amt.headroomBeforeAmt),
                        delta:
                          (amt.isAmtTriggered ? -amt.additionalAmtPayable : amt.headroomBeforeAmt) -
                          (pinnedA.isAmtTriggered ? -pinnedA.additionalAmtPayable : pinnedA.headroomBeforeAmt),
                      },
                    ].map((row) => (
                      <div key={row.label} className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 space-y-1">
                        <div className="text-[10px] text-slate-500 uppercase font-bold">{row.label}</div>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-slate-400">A: {row.a}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-white font-bold">B: {row.b}</span>
                          <span
                            className={`text-[10px] font-bold ${
                              Math.abs(row.delta) < 1
                                ? 'text-slate-500'
                                : (row.invertGood ? row.delta < 0 : row.delta > 0)
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {Math.abs(row.delta) < 1 ? '—' : fmtSigned(row.delta)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Two-Column Accounting Sheet */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="px-5 py-3.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Live Deal &amp; Tax Accounting Sheet
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePinScenario}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-indigo-300 transition-colors"
                    >
                      <Pin className="w-3 h-3" />
                      <span>{pinnedA ? 'Update Pin A' : 'Pin to Compare'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyCpaSummary}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-emerald-300 transition-colors"
                    >
                      {copiedCpa ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCpa ? 'Copied for CPA' : 'Copy CPA Summary'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onShowAdvancedMath}
                      className="text-[11px] font-semibold text-slate-400 hover:text-white underline decoration-slate-600 ml-1"
                    >
                      Modal
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800 text-xs">
                  {/* Left half: Cash Flow & Liquidity */}
                  <div className="p-5 space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-2">
                      Cash Flow &amp; Liquidity Mechanics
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
                      <span className="text-slate-400">Dealer &amp; Legal Fees (CC)</span>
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

                  {/* Right half: CRA Tax Effects */}
                  <div className="p-5 space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                      CRA Tax Effects (Year 1 &amp; Year 2)
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Federal CEE Deduction Savings</span>
                      <span className="font-mono text-slate-200">+{fmt(outputs.federalCeeSavings)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Provincial CEE Deduction Savings</span>
                      <span className="font-mono text-slate-200">+{fmt(outputs.provincialCeeSavings)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Fee Tax Benefit (Line 22100)</span>
                      <span className="font-mono text-slate-200">+{fmt(outputs.feeTaxBenefit)}</span>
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
                      <span className="text-slate-200">Net Year-1 Tax Savings</span>
                      <span className="font-mono text-emerald-400">+{fmt(outputs.netTaxSavings2026)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] pt-1 text-slate-400">
                      <span>Less: Year-2 Tax on ITC Inclusion (GG)</span>
                      <span className="font-mono text-rose-400">-{fmt(outputs.taxOnItcInclusion2027)}</span>
                    </div>
                  </div>
                </div>

                {/* AMT Detail Bar */}
                <div className="px-5 py-3 bg-slate-950/60 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className={`w-3.5 h-3.5 ${amt.isAmtTriggered ? 'text-amber-400' : 'text-emerald-400'}`} />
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

              {/* Conditional: Monthly Rollover Tranche Table */}
              {reInv && (
                <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5" />
                      Monthly Tranche Schedule ({reInv.totalRounds} Months)
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">
                      {(reInv.totalCumulativePurchase / Math.max(1, reInv.initialCashInjected)).toFixed(2)}x Write-Off Multiplier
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

              {/* Conditional: 3-Year Carry-Back Breakdown */}
              {carryBack && carryBack.totalRetroactiveRefund > 0 && (
                <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-sky-300 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      3-Year Retroactive Carry-Back Optimization
                    </span>
                    <span className="font-mono font-bold text-sky-400">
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
          )}
        </div>
      </div>
    </div>
  );
};
