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
  ArrowDown,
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
  const [exactFeeDollars, setExactFeeDollars] = useState<number>(
    Math.round(inputs.purchaseAmount * (inputs.feeRate ?? 0.102245))
  );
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

  const currentRounds = inputs.enableReinvestment ? (inputs.reinvestmentRounds ?? 2) : 1;
  const liqFactor = inputs.liquidityFactor ?? 1.5;
  const currentFeePct = Number(((inputs.feeRate ?? 0.102245) * 100).toFixed(4));
  const currentProvItcPct = Number(((inputs.provincialItcRateOverride ?? 0) * 100).toFixed(2));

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

  // Interactive slider bounds & live AMT cliff marker
  const sliderMin = 10000;
  const sliderMax = Math.max(
    250000,
    Math.ceil((Math.max(maxAmtSafe * 1.4, inputs.purchaseAmount) || 250000) / 10000) * 10000
  );
  const clampedSliderVal = Math.min(sliderMax, Math.max(sliderMin, inputs.purchaseAmount));
  const amtMarkerPct =
    maxAmtSafe > sliderMin
      ? Math.min(98, Math.max(4, ((maxAmtSafe - sliderMin) / (sliderMax - sliderMin)) * 100))
      : 0;

  const sliderTrackBg =
    amtMarkerPct > 0
      ? `linear-gradient(to right, #CCFBF1 0%, #99F6E4 ${amtMarkerPct}%, #FDE68A ${amtMarkerPct}%, #FCD34D 100%)`
      : '#E6E4DD';

  // Waterfall bar proportions (scaled to the largest positive/negative dollar figure)
  const waterfallScale = Math.max(1, initialCash, Math.abs(netProceeds), taxSavedThisSpring, Math.abs(overallProfit));
  const wfBarWidth = (val: number) => `${Math.max(3, Math.min(100, (Math.abs(val) / waterfallScale) * 100))}%`;

  return (
    <div className="space-y-6">
      {/* Editorial Top Bar + Simple / Deal Desk Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-[#E6E4DD]">
        <div className="space-y-1.5 max-w-3xl">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#141413] tracking-tight">
            {isPro ? 'Deal-Desk Tax & AMT Modeler' : 'Estimate Your RSU Tax Offset'}
          </h2>
          {!isPro ? (
            <p className="text-sm text-[#4B4A45] leading-relaxed">
              Canadian exploration companies pass 100% of their tax write-offs (+ a 15%–30% federal credit) to high-bracket earners, while an institutional buyer purchases the shares at closing so you don&apos;t hold mining stock.{' '}
              <button
                type="button"
                onClick={() => onNavigateTab('skeptic')}
                className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:text-[#115E59] underline decoration-[#99F6E4] underline-offset-4 transition-colors"
              >
                <span>Sounds too good to be true?</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </p>
          ) : (
            <p className="text-sm text-[#4B4A45] leading-relaxed">
              Enter exact term-sheet share prices, include prior-year ITC inclusion or other 2026 capital gains for accurate Bill C-69 AMT headroom, pin deals to compare A vs. B, and copy a CPA summary.
            </p>
          )}
        </div>

        {/* Simple Estimator vs Deal Desk / Pro Switch */}
        <div
          role="tablist"
          aria-label="Calculator detail level"
          className="bg-[#EFECE4] p-1 rounded-xl border border-[#E6E4DD] flex items-center self-start md:self-end shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isPro}
            onClick={() => onCalculatorModeChange('simple')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              !isPro
                ? 'bg-[#1E293B] text-white shadow-sm'
                : 'text-[#6F6D66] hover:text-[#141413]'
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
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              isPro
                ? 'bg-[#1E293B] text-white shadow-sm'
                : 'text-[#6F6D66] hover:text-[#141413]'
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
        <div className="lg:col-span-5 bg-white border border-[#E6E4DD] rounded-3xl p-5 sm:p-6 space-y-6 shadow-card">
          {/* 1. Compensation & Province */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
                1. Compensation &amp; Province
              </span>
              <span className="text-xs font-medium tabular-nums text-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 rounded-full border border-[#99F6E4]">
                {isPro
                  ? `Fed ${(outputs.federalMarginalRate * 100).toFixed(1)}% + Prov ${(outputs.provincialMarginalRate * 100).toFixed(2)}% = ${(outputs.combinedMarginalRate * 100).toFixed(2)}%`
                  : `${(outputs.combinedMarginalRate * 100).toFixed(1)}% Top Bracket`}
              </span>
            </div>

            {/* Mode Switch: Base+Bonus+RSUs vs Total Income */}
            <div className="flex items-center justify-between gap-1.5 bg-[#F1EFE9] p-1 rounded-xl border border-[#E6E4DD] text-xs">
              <button
                type="button"
                onClick={() => setIncomeInputMode('rsu')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                  incomeInputMode === 'rsu'
                    ? 'bg-white text-[#141413] shadow-xs border border-[#E6E4DD]/80'
                    : 'text-[#6F6D66] hover:text-[#141413]'
                }`}
              >
                Base + Bonus + RSUs
              </button>
              <button
                type="button"
                onClick={() => setIncomeInputMode('total')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all ${
                  incomeInputMode === 'total'
                    ? 'bg-white text-[#141413] shadow-xs border border-[#E6E4DD]/80'
                    : 'text-[#6F6D66] hover:text-[#141413]'
                }`}
              >
                Total T4 Income
              </button>
            </div>

            {incomeInputMode === 'rsu' ? (
              <div className="space-y-3">
                {/* Base / Bonus / RSU Inputs */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-xs font-medium text-[#6F6D66] block mb-1">Base Salary</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6F6D66] text-xs">$</span>
                      <input
                        type="number"
                        step="5000"
                        value={compensation.baseSalary}
                        onChange={(e) => updateCompensationField('baseSalary', Number(e.target.value))}
                        className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 pl-6 pr-2 text-[#141413] text-sm font-semibold tabular-nums outline-none transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#6F6D66] block mb-1">Cash Bonus</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6F6D66] text-xs">$</span>
                      <input
                        type="number"
                        step="5000"
                        value={compensation.cashBonus}
                        onChange={(e) => updateCompensationField('cashBonus', Number(e.target.value))}
                        className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 pl-6 pr-2 text-[#141413] text-sm font-semibold tabular-nums outline-none transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#6F6D66] block mb-1">Vested RSUs</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#0F766E] text-xs">$</span>
                      <input
                        type="number"
                        step="5000"
                        value={compensation.rsuVesting}
                        onChange={(e) => updateCompensationField('rsuVesting', Number(e.target.value))}
                        className="w-full bg-[#F0FDFA]/60 border border-[#99F6E4] focus:border-[#0F766E] focus:bg-white rounded-xl py-2 pl-6 pr-2 text-[#0F766E] text-sm font-bold tabular-nums outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Live RSU Tax Bite Callout */}
                {compensation.rsuVesting > 0 && (
                  <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl px-3.5 py-2.5 text-xs text-[#4B4A45] flex items-center justify-between gap-2">
                    <span>
                      Incremental CRA tax on {fmt(compensation.rsuVesting)} RSU vests
                    </span>
                    <span className="tabular-nums font-bold text-[#BE123C] shrink-0">
                      -{fmt(rsuAnalysis.rsuIncrementalTax)} ({rsuAnalysis.effectiveRsuTaxRate}%)
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium text-[#6F6D66] block mb-1">Total 2026 Taxable Income</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6F6D66] text-sm">$</span>
                  <input
                    type="number"
                    step="5000"
                    value={inputs.estimatedIncome}
                    onChange={(e) => onChange({ ...inputs, estimatedIncome: Math.max(0, Number(e.target.value)) })}
                    className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2.5 pl-7 pr-3 text-[#141413] text-base font-bold tabular-nums outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Province + Total Income readout */}
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label className="text-xs font-medium text-[#6F6D66] block mb-1">Province</label>
                <select
                  value={inputs.province}
                  onChange={(e) => onChange({ ...inputs, province: e.target.value as ProvinceCode })}
                  className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2.5 px-3 text-[#141413] text-sm font-medium outline-none cursor-pointer transition-colors"
                >
                  {PROVINCE_OPTIONS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label} ({p.rateHint})
                    </option>
                  ))}
                </select>
              </div>
              <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl px-3.5 py-2 text-right">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#6F6D66] block">
                  Combined Comp
                </span>
                <span className="text-sm font-bold tabular-nums text-[#141413]">{fmt(inputs.estimatedIncome)}</span>
              </div>
            </div>

            {/* Proactive Accredited Investor Notice for < $200k income */}
            {inputs.estimatedIncome < 200000 && (
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3.5 text-xs text-[#92400E] leading-relaxed">
                <strong className="text-[#78350F]">Eligibility Note:</strong> Private flow-through offerings typically require Accredited Investor status ($200k+ solo / $300k+ joint income for 2 prior years + current, or $1M+ liquid assets).{' '}
                <button
                  type="button"
                  onClick={() => onNavigateTab('closing')}
                  className="underline text-[#92400E] hover:text-[#78350F] font-semibold"
                >
                  Check eligibility →
                </button>
              </div>
            )}

            {/* Pro Mode: Prior-Year ITC Inclusion & Other 2026 Cap Gains + 3-Year Carry-Back */}
            {isPro && (
              <div className="space-y-3 pt-3 border-t border-[#E6E4DD]">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-medium text-[#6F6D66] block mb-1">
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
                      className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 px-3 text-[#141413] text-xs font-semibold tabular-nums outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#6F6D66] block mb-1">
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
                      className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 px-3 text-[#141413] text-xs font-semibold tabular-nums outline-none"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onChange({ ...inputs, enableRetroactive: !inputs.enableRetroactive })}
                    className="w-full flex items-center justify-between text-xs font-semibold text-[#1E293B] hover:text-[#0F766E] py-1 transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      3-Year Carry-Back Optimizer (2025 / 2024 / 2023)
                    </span>
                    {inputs.enableRetroactive ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {inputs.enableRetroactive && (
                    <div className="mt-2 p-3 bg-[#FAF9F6] rounded-xl border border-[#E6E4DD] grid grid-cols-3 gap-2">
                      {[
                        { key: 'incomeYearMinus1' as const, label: '2025 Income' },
                        { key: 'incomeYearMinus2' as const, label: '2024 Income' },
                        { key: 'incomeYearMinus3' as const, label: '2023 Income' },
                      ].map((yr) => (
                        <div key={yr.key}>
                          <label className="text-[11px] font-medium text-[#6F6D66] block mb-1">{yr.label}</label>
                          <input
                            type="number"
                            placeholder="0"
                            value={inputs[yr.key] || ''}
                            onChange={(e) => onChange({ ...inputs, [yr.key]: Number(e.target.value) })}
                            className="w-full bg-white border border-[#E6E4DD] focus:border-[#1E293B] rounded-lg py-1.5 px-2 text-[#141413] text-xs font-semibold tabular-nums outline-none"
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
          <div className="space-y-4 pt-5 border-t border-[#E6E4DD]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
                  2. Deal Type &amp; Initial Wire
                </span>
                {!isPro && (
                  <div className="relative group">
                    <button
                      type="button"
                      aria-label="Explain deal types"
                      className="text-[#8C897F] hover:text-[#141413] focus:outline-none"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block group-focus-within:block w-64 p-3.5 bg-[#141413] text-white rounded-xl text-xs shadow-elevated z-50 pointer-events-none leading-relaxed">
                      <p className="font-semibold mb-1">Why two deal types?</p>
                      <p className="text-[#D5D2C8]">
                        Critical minerals (lithium, copper, nickel) get a <strong className="text-white">30% federal tax credit</strong>; standard minerals get <strong className="text-white">15%</strong>. The institutional buyer purchases your shares at a ~29%–33% discount to cover their 4-month holding risk.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* AMT-Safe Pill with Tooltip */}
              <div className="relative group">
                {amt.isAmtTriggered ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 rounded-full border border-[#FDE68A] cursor-help">
                    <AlertTriangle className="w-3 h-3" />
                    Triggers AMT
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 rounded-full border border-[#99F6E4] cursor-help">
                    <ShieldCheck className="w-3 h-3" />
                    AMT-Safe
                  </span>
                )}
                <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-64 p-3.5 bg-[#141413] text-white rounded-xl text-xs shadow-elevated z-50 pointer-events-none leading-relaxed">
                  <p className="font-semibold mb-1">2024 Alternative Minimum Tax (AMT)</p>
                  <p className="text-[#D5D2C8]">
                    Canada&apos;s Bill C-69 AMT caps how much tax you can wipe out in one year. Staying <strong className="text-white">AMT-Safe</strong> avoids an extra Year-1 minimum tax bill.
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
                      className={`text-left p-3.5 rounded-2xl border transition-all ${
                        active
                          ? 'bg-[#1E293B] border-[#1E293B] text-white shadow-sm'
                          : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#141413] hover:border-[#B9B5A8]'
                      }`}
                    >
                      <div className="text-xs font-bold">
                        {id === 'critical_mineral_30' ? 'Critical Mineral (30%)' : 'Standard Mineral (15%)'}
                      </div>
                      <div className={`text-xs mt-1 leading-snug ${active ? 'text-[#CBD5E1]' : 'text-[#6F6D66]'}`}>
                        {id === 'critical_mineral_30'
                          ? '30% credit • Higher ROI'
                          : '15% credit • More common'}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium text-[#6F6D66] block mb-1.5">Federal Tax Credit Program</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'critical_mineral', label: '30% CMETC', sub: 'Critical' },
                      { id: 'standard_mineral', label: '15% METC', sub: 'Standard' },
                      { id: 'none', label: '0% CEE Only', sub: 'No ITC' },
                    ] as { id: ExplorationCreditType; label: string; sub: string }[]
                  ).map((c) => {
                    const active = inputs.creditType === c.id;
                    return (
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
                        className={`py-2 px-2 rounded-xl border text-center transition-all ${
                          active
                            ? 'bg-[#1E293B] border-[#1E293B] text-white shadow-xs'
                            : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#4B4A45] hover:border-[#B9B5A8]'
                        }`}
                      >
                        <div className="text-xs font-bold">{c.label}</div>
                        <div className={`text-[11px] ${active ? 'text-[#CBD5E1]' : 'text-[#6F6D66]'}`}>{c.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Wire Amount Input + Interactive AMT-Cliff Slider */}
            <div className="space-y-3">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6F6D66] text-base font-medium">$</span>
                <input
                  type="number"
                  step="5000"
                  aria-label="Initial wire amount"
                  value={inputs.purchaseAmount}
                  onChange={(e) => onChange({ ...inputs, purchaseAmount: Math.max(0, Number(e.target.value)) })}
                  className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2.5 pl-8 pr-4 text-[#141413] text-xl font-bold tabular-nums outline-none transition-colors"
                />
              </div>

              {/* Interactive Range Slider with Live AMT-Safe Marker */}
              <div className="space-y-1.5 pt-1">
                <div className="relative flex items-center">
                  <input
                    type="range"
                    aria-label="Slide to adjust initial wire amount and test AMT cliff"
                    min={sliderMin}
                    max={sliderMax}
                    step={5000}
                    value={clampedSliderVal}
                    onChange={(e) => onChange({ ...inputs, purchaseAmount: Number(e.target.value) })}
                    className="wealth-slider w-full h-2 rounded-full"
                    style={{ background: sliderTrackBg }}
                  />
                  {amtMarkerPct > 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-[#B45309] rounded-full"
                      style={{ left: `${amtMarkerPct}%` }}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6F6D66] tabular-nums">
                  <span>{fmt(sliderMin)}</span>
                  {maxAmtSafe > 0 && (
                    <span className="font-semibold text-[#0F766E]">
                      AMT-Safe ceiling: {fmt(maxAmtSafe)}
                    </span>
                  )}
                  <span>{fmt(sliderMax)}</span>
                </div>
              </div>

              {/* Quick Preset Chips */}
              <div className={`grid gap-1.5 ${isPro ? 'grid-cols-5' : 'grid-cols-4'}`}>
                {presets.map((amount) => {
                  const active = inputs.purchaseAmount === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => onChange({ ...inputs, purchaseAmount: amount })}
                      className={`py-1.5 rounded-xl border text-xs font-semibold tabular-nums transition-all ${
                        active
                          ? 'bg-[#1E293B] border-[#1E293B] text-white'
                          : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#4B4A45] hover:border-[#B9B5A8] hover:text-[#141413]'
                      }`}
                    >
                      ${(amount / 1000).toFixed(0)}k
                    </button>
                  );
                })}
              </div>

              {/* One-Click Max AMT-Safe Optimizer */}
              {maxAmtSafe > 0 && inputs.purchaseAmount !== maxAmtSafe && (
                <div className="flex items-center justify-between gap-2 bg-[#F0FDFA] border border-[#99F6E4] rounded-xl px-3.5 py-2 text-xs">
                  <span className="text-[#115E59]">
                    Max AMT-safe wire ({currentRounds}x):{' '}
                    <strong className="tabular-nums text-[#0F766E]">{fmt(maxAmtSafe)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onChange({ ...inputs, purchaseAmount: maxAmtSafe })}
                    className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:text-[#115E59] shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Snap to {fmt(maxAmtSafe)}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3. Single Tranche vs. Monthly Rollover */}
          <div className="space-y-3 pt-5 border-t border-[#E6E4DD]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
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
                  className="text-xs font-semibold text-[#1E293B] hover:text-[#0F766E] underline decoration-[#D5D2C8] underline-offset-2"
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
                  className={`text-left p-3.5 rounded-2xl border transition-all ${
                    !inputs.enableReinvestment
                      ? 'bg-[#1E293B] border-[#1E293B] text-white shadow-sm'
                      : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#141413] hover:border-[#B9B5A8]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                    <Zap className={`w-3.5 h-3.5 ${!inputs.enableReinvestment ? 'text-[#5EEAD4]' : 'text-[#0F766E]'}`} />
                    <span>Single Tranche</span>
                  </div>
                  <p className={`text-xs leading-snug ${!inputs.enableReinvestment ? 'text-[#CBD5E1]' : 'text-[#6F6D66]'}`}>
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
                  className={`text-left p-3.5 rounded-2xl border transition-all ${
                    inputs.enableReinvestment
                      ? 'bg-[#1E293B] border-[#1E293B] text-white shadow-sm'
                      : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#141413] hover:border-[#B9B5A8]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                    <Repeat className={`w-3.5 h-3.5 ${inputs.enableReinvestment ? 'text-[#5EEAD4]' : 'text-[#1E293B]'}`} />
                    <span>Monthly Rollover</span>
                  </div>
                  <p className={`text-xs leading-snug ${inputs.enableReinvestment ? 'text-[#CBD5E1]' : 'text-[#6F6D66]'}`}>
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
                    className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-all ${
                      currentRounds === opt.rounds
                        ? 'bg-[#1E293B] border-[#1E293B] text-white'
                        : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#4B4A45] hover:text-[#141413]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {inputs.enableReinvestment && reInv && (
              <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E4DD] rounded-2xl space-y-2.5">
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
                        className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          (inputs.reinvestmentRounds ?? 2) === opt.rounds
                            ? 'bg-[#1E293B] border-[#1E293B] text-white'
                            : 'bg-white border-[#E6E4DD] text-[#4B4A45] hover:text-[#141413]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="text-xs text-[#4B4A45] flex items-center justify-between gap-2">
                  <span>Cumulative Write-Offs</span>
                  <span className="tabular-nums font-bold text-[#141413]">
                    {fmt(initialCash)} → {fmt(totalPurchase)} ({(totalPurchase / Math.max(1, initialCash)).toFixed(2)}x)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 4. Deal Desk Term Sheet Overrides (Pro mode only) */}
          {isPro && (
            <div className="space-y-3.5 pt-5 border-t border-[#E6E4DD]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
                  4. Term-Sheet Parameters
                </span>
                <div className="bg-[#F1EFE9] p-0.5 rounded-lg border border-[#E6E4DD] flex text-xs">
                  <button
                    type="button"
                    onClick={() => setTermSheetMode('factor')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      termSheetMode === 'factor'
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#6F6D66] hover:text-[#141413]'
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
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      termSheetMode === 'exact'
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#6F6D66] hover:text-[#141413]'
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
                        <label className="text-xs font-medium text-[#6F6D66]">Liquidity Factor</label>
                        <span className="text-xs tabular-nums font-semibold text-[#0F766E]">
                          {((1 / liqFactor) * 100).toFixed(1)}% back
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="1.0"
                        value={liqFactor}
                        onChange={(e) => onChange({ ...inputs, liquidityFactor: Number(e.target.value) || 1.5 })}
                        className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 px-3 text-[#141413] text-sm font-semibold tabular-nums outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-[#6F6D66]">Provincial ITC %</label>
                        <span className="text-[11px] text-[#6F6D66]">ON 5% / BC 20%</span>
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
                          className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 pl-3 pr-7 text-[#141413] text-sm font-semibold tabular-nums outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6F6D66] text-xs">%</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-[#6F6D66]">Dealer, Legal &amp; Banking Fee %</label>
                      <span className="text-xs tabular-nums font-semibold text-[#BE123C]">
                        {fmt(outputs.feesPayable)} total
                      </span>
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
                          className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2 pl-3 pr-6 text-[#141413] text-sm font-semibold tabular-nums outline-none"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6F6D66] text-xs">%</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 flex-1">
                        {[8, 9.62, 10.22, 12].map((pct) => {
                          const isSelected = Math.abs(currentFeePct - pct) < 0.05;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => onChange({ ...inputs, feeRate: Number((pct / 100).toFixed(6)) })}
                              className={`py-2 rounded-xl text-xs tabular-nums font-semibold border transition-all ${
                                isSelected
                                  ? 'bg-[#1E293B] border-[#1E293B] text-white'
                                  : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#4B4A45] hover:text-[#141413]'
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
                <div className="space-y-3 bg-[#FAF9F6] p-3.5 rounded-2xl border border-[#E6E4DD]">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] font-medium text-[#6F6D66] block mb-1">Sub Price / Sh</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={subSharePrice}
                        onChange={(e) => applyExactTermSheet(Number(e.target.value), saleSharePrice, exactFeeDollars)}
                        className="w-full bg-white border border-[#E6E4DD] focus:border-[#1E293B] rounded-lg py-1.5 px-2 text-[#141413] text-xs font-semibold tabular-nums outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#6F6D66] block mb-1">Sale Price / Sh</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={saleSharePrice}
                        onChange={(e) => applyExactTermSheet(subSharePrice, Number(e.target.value), exactFeeDollars)}
                        className="w-full bg-white border border-[#E6E4DD] focus:border-[#1E293B] rounded-lg py-1.5 px-2 text-[#141413] text-xs font-semibold tabular-nums outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#6F6D66] block mb-1">Total Fees ($)</label>
                      <input
                        type="number"
                        step="100"
                        min="0"
                        value={exactFeeDollars}
                        onChange={(e) => applyExactTermSheet(subSharePrice, saleSharePrice, Number(e.target.value))}
                        className="w-full bg-white border border-[#E6E4DD] focus:border-[#1E293B] rounded-lg py-1.5 px-2 text-[#141413] text-xs font-semibold tabular-nums outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B4A45] pt-2 border-t border-[#E6E4DD]">
                    <span>
                      Implied Factor: <strong className="tabular-nums text-[#141413]">{liqFactor.toFixed(4)}x</strong>
                    </span>
                    <span>
                      Implied Fee: <strong className="tabular-nums text-[#BE123C]">{currentFeePct.toFixed(2)}%</strong>
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: STICKY UNIFIED OUTPUTS */}
        <div id="results-panel" className="lg:col-span-7 lg:sticky lg:top-20 space-y-5">
          {/* Anchored Unified Hero Card (Consistent across Simple & Pro) */}
          <div className="bg-white border border-[#E6E4DD] rounded-3xl overflow-hidden shadow-card">
            {/* Conditional 2024 AMT Triggered Banner */}
            {amt.isAmtTriggered && (
              <div className="bg-[#FFFBEB] border-b border-[#FDE68A] px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>
                    <strong className="text-[#78350F]">2024 AMT Triggered:</strong> Adds{' '}
                    <strong className="tabular-nums">{fmt(amt.additionalAmtPayable)}</strong> in Year-1 minimum tax (recoverable over 7 years against regular tax).
                  </span>
                </div>
                {maxAmtSafe > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...inputs, purchaseAmount: maxAmtSafe })}
                    className="px-3 py-1 rounded-lg bg-[#1E293B] hover:bg-[#0F172A] text-white font-semibold shrink-0 transition-colors"
                  >
                    Set to {fmt(maxAmtSafe)}
                  </button>
                )}
              </div>
            )}

            <div className="p-6 sm:p-7 space-y-6">
              {/* Two-Horizon Hero KPIs (Always in the exact same spot) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#F0FDFA] rounded-2xl p-5 border border-[#99F6E4]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                    Spring Cash Profit (Year 1)
                  </span>
                  <div className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-[#0F766E] tracking-tight mt-1.5">
                    {fmtSigned(year1CashProfit)}
                  </div>
                  <p className="text-xs text-[#115E59] mt-2 leading-relaxed">
                    Estimated April CRA refund above your <strong className="tabular-nums">{fmt(netFloat)}</strong> winter float ({outputs.afterTaxReturn2026.toFixed(1)}% return).
                  </p>
                </div>

                <div className="bg-[#FAF9F6] rounded-2xl p-5 border border-[#E6E4DD]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
                      Final Net Profit (Post-Y2)
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#1E293B] bg-white px-2 py-0.5 rounded-full border border-[#E6E4DD]">
                      {outputs.equivalentGicReturn.toFixed(1)}% GIC eq.
                    </span>
                  </div>
                  <div className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-[#141413] tracking-tight mt-1.5">
                    {fmtSigned(overallProfit)}
                  </div>
                  <p className="text-xs text-[#6F6D66] mt-2 leading-relaxed">
                    Net of Year-2 tax on the federal credit (<span className="tabular-nums font-medium text-[#BE123C]">-{fmt(year2Tax)}</span>) — {outputs.overallAfterTaxReturn.toFixed(1)}% after-tax ROI.
                  </p>
                </div>
              </div>

              {/* Visual Dollar-Flow Waterfall */}
              <div className="bg-[#FAF9F6] rounded-2xl p-4 sm:p-5 border border-[#E6E4DD] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
                    Where Every Dollar Goes
                  </span>
                  <span className="text-xs text-[#6F6D66]">
                    2026 CRA Tax Bill:{' '}
                    <span className="line-through tabular-nums text-[#BE123C]">{fmt(baselineTaxBill)}</span>
                    <ArrowRight className="w-3 h-3 inline mx-1 text-[#8C897F]" />
                    <strong className="tabular-nums text-[#0F766E]">{fmt(newTaxBill)}</strong>{' '}
                    <span className="text-[#0F766E] font-semibold">(-{taxReductionPct}%)</span>
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  {[
                    {
                      label: reInv ? `Initial Wire (Rolled ${reInv.totalRounds}x)` : 'Initial Wire Out',
                      value: `-${fmt(initialCash)}`,
                      width: wfBarWidth(initialCash),
                      barClass: 'bg-[#1E293B]',
                      textClass: 'text-[#141413]',
                    },
                    {
                      label: 'Cash Returned After Closing (Net of Fees)',
                      value: fmtSigned(netProceeds),
                      width: wfBarWidth(netProceeds),
                      barClass: 'bg-[#64748B]',
                      textClass: 'text-[#4B4A45]',
                    },
                    {
                      label: 'Spring CRA Tax Savings (Refund / Reduction)',
                      value: `+${fmt(taxSavedThisSpring)}`,
                      width: wfBarWidth(taxSavedThisSpring),
                      barClass: 'bg-[#0F766E]',
                      textClass: 'text-[#0F766E]',
                    },
                    {
                      label: 'Year-2 Tax on Federal Credit Inclusion',
                      value: `-${fmt(year2Tax)}`,
                      width: wfBarWidth(year2Tax),
                      barClass: 'bg-[#E11D48]/75',
                      textClass: 'text-[#BE123C]',
                    },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#4B4A45] font-medium">{row.label}</span>
                        <span className={`tabular-nums font-bold ${row.textClass}`}>{row.value}</span>
                      </div>
                      <div className="h-2 w-full bg-[#EAE7DF] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                          style={{ width: row.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SIMPLE MODE: 3-Stage Cash Timeline + Dec 31 Note */}
              {!isPro && (
                <>
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B4A45] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                        <span>Realistic Cash Timeline</span>
                      </h3>
                      <button
                        type="button"
                        onClick={onShowAdvancedMath}
                        className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] inline-flex items-center gap-1"
                      >
                        <span>See Full Math</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      <div className="bg-[#FAF9F6] rounded-2xl p-4 border border-[#E6E4DD] space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#141413]">
                            {reInv ? `1. Months 1–${reInv.totalRounds}` : '1. ~6–9 Bus. Days'}
                          </span>
                          <span className="text-[#6F6D66]">Full Float</span>
                        </div>
                        <div className="font-display text-2xl font-extrabold tabular-nums text-[#141413]">
                          {fmt(initialCash)}
                        </div>
                        <p className="text-xs text-[#6F6D66] leading-relaxed">
                          {reInv
                            ? `Wired 3–4 business days before Month 1 closing; rolled ${reInv.totalRounds}x to generate ${fmt(totalPurchase)} of write-offs.`
                            : 'Wired 3–4 business days before closing; liquidity cash-back returns 3–5 business days after closing.'}
                        </p>
                      </div>

                      <div className="bg-[#FAF9F6] rounded-2xl p-4 border border-[#E6E4DD] space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#141413]">2. Over Winter</span>
                          <span className="text-[#6F6D66]">4–5 Months</span>
                        </div>
                        <div className="font-display text-2xl font-extrabold tabular-nums text-[#1E293B]">
                          {fmt(netFloat)}
                        </div>
                        <p className="text-xs text-[#6F6D66] leading-relaxed">
                          {netProceeds > 0
                            ? `Dealer returns +${fmt(netProceeds)} net of fees. Only ${fmt(netFloat)} remains out-of-pocket until April.`
                            : `All proceeds rolled into extra tranches. Net float carried until April is ${fmt(netFloat)}.`}
                        </p>
                      </div>

                      <div className="bg-[#F0FDFA] rounded-2xl p-4 border border-[#99F6E4] space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#0F766E]">3. March – May</span>
                          <span className="text-[#115E59] font-medium">$0 Tied Up</span>
                        </div>
                        <div className="font-display text-2xl font-extrabold tabular-nums text-[#0F766E]">
                          +{fmt(taxSavedThisSpring)}
                        </div>
                        <p className="text-xs text-[#115E59] leading-relaxed">
                          <span className="font-mono">T101</span> arrives by Mar 31. April CRA refund repays your {fmt(netFloat)} float + leaves{' '}
                          <strong className="tabular-nums">{fmtSigned(year1CashProfit)}</strong>.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* RSU Funding & Dec 31 Hard Deadline Note */}
                  <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#4B4A45]">
                    <Info className="w-4 h-4 text-[#1E293B] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong className="text-[#141413]">RSU Timing &amp; Dec 31 Cutoff:</strong> Unlike RRSPs (March 1), flow-through shares must close before{' '}
                      <strong className="text-[#141413]">December 31</strong>. Selling freshly vested RSUs triggers ~$0 extra capital gain, but budget ~2 weeks to settle &amp; move cash into personal chequing before the wire deadline.{' '}
                      <button
                        type="button"
                        onClick={() => onNavigateTab('closing')}
                        className="text-[#0F766E] hover:text-[#115E59] font-semibold underline decoration-[#99F6E4] underline-offset-2"
                      >
                        Pre-flight readiness checklist →
                      </button>
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* PRO MODE: Progressively Disclosed Below the Anchored Hero Card */}
          {isPro && (
            <div className="space-y-5">
              {/* Pinned Scenario A vs. Current (Scenario B) Comparison Strip */}
              {pinnedA && (
                <div className="bg-white border border-[#1E293B]/25 rounded-2xl p-4 space-y-3 shadow-card">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#141413] flex items-center gap-1.5">
                      <Pin className="w-3.5 h-3.5 text-[#0F766E]" />
                      <span>Scenario A ({pinnedA.label}) vs. Current (Scenario B)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPinnedA(null)}
                      className="text-[#6F6D66] hover:text-[#141413] inline-flex items-center gap-1 text-xs font-medium"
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
                      <div key={row.label} className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl p-2.5 space-y-1">
                        <div className="text-[11px] text-[#6F6D66] font-semibold">{row.label}</div>
                        <div className="text-xs tabular-nums text-[#6F6D66]">A: {row.a}</div>
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-[#141413] font-bold">B: {row.b}</span>
                          <span
                            className={`text-[11px] font-bold ${
                              Math.abs(row.delta) < 1
                                ? 'text-[#8C897F]'
                                : (row.invertGood ? row.delta < 0 : row.delta > 0)
                                ? 'text-[#0F766E]'
                                : 'text-[#BE123C]'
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
              <div className="bg-white border border-[#E6E4DD] rounded-3xl overflow-hidden shadow-card">
                <div className="px-5 py-4 bg-[#FAF9F6] border-b border-[#E6E4DD] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#141413]">
                    Live Deal &amp; Tax Accounting Sheet
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePinScenario}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F1EFE9] border border-[#E6E4DD] text-xs font-semibold text-[#141413] transition-colors"
                    >
                      <Pin className="w-3.5 h-3.5 text-[#1E293B]" />
                      <span>{pinnedA ? 'Update Pin A' : 'Pin to Compare'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyCpaSummary}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-xs font-semibold text-white transition-colors"
                    >
                      {copiedCpa ? <Check className="w-3.5 h-3.5 text-[#5EEAD4]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCpa ? 'Copied for CPA' : 'Copy CPA Summary'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onShowAdvancedMath}
                      className="text-xs font-semibold text-[#6F6D66] hover:text-[#141413] underline decoration-[#D5D2C8] underline-offset-2 ml-1"
                    >
                      Modal
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E6E4DD] text-xs">
                  {/* Left half: Cash Flow & Liquidity */}
                  <div className="p-5 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#4B4A45] mb-2">
                      Cash Flow &amp; Liquidity Mechanics
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Initial Wire (Month 1)</span>
                      <span className="tabular-nums font-semibold text-[#141413]">{fmt(outputs.initialCapitalCommitted)}</span>
                    </div>
                    {reInv && (
                      <div className="flex justify-between">
                        <span className="text-[#1E293B] font-medium">Cumulative Share Purchase ({reInv.totalRounds}x)</span>
                        <span className="tabular-nums font-semibold text-[#1E293B]">{fmt(outputs.purchaseAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Gross Liquidity Proceeds (<span className="font-mono">BB</span>)</span>
                      <span className="tabular-nums text-[#141413]">{fmt(outputs.liquidityProceeds)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Dealer &amp; Legal Fees (<span className="font-mono">CC</span>)</span>
                      <span className="tabular-nums text-[#BE123C]">-{fmt(outputs.feesPayable)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Net Cash Returned to Bank</span>
                      <span className="tabular-nums font-semibold text-[#141413]">{fmtSigned(outputs.netCashProceeds)}</span>
                    </div>
                    <div className="flex justify-between pt-2.5 border-t border-[#E6E4DD] font-bold text-sm">
                      <span className="text-[#141413]">Net Cash Outlay (Float)</span>
                      <span className="tabular-nums text-[#B45309]">{fmt(outputs.netCashOutlay)}</span>
                    </div>
                  </div>

                  {/* Right half: CRA Tax Effects */}
                  <div className="p-5 space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0F766E] mb-2">
                      CRA Tax Effects (Year 1 &amp; Year 2)
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Federal CEE Deduction Savings</span>
                      <span className="tabular-nums text-[#141413]">+{fmt(outputs.federalCeeSavings)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Provincial CEE Deduction Savings</span>
                      <span className="tabular-nums text-[#141413]">+{fmt(outputs.provincialCeeSavings)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Fee Tax Benefit (<span className="font-mono">Line 22100</span>)</span>
                      <span className="tabular-nums text-[#141413]">+{fmt(outputs.feeTaxBenefit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">
                        Federal ITC ({inputs.creditType === 'critical_mineral' ? '30%' : inputs.creditType === 'standard_mineral' ? '15%' : '0%'})
                      </span>
                      <span className="tabular-nums font-semibold text-[#0F766E]">+{fmt(outputs.federalItc)}</span>
                    </div>
                    {outputs.provincialItc > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#6F6D66]">Provincial ITC (<span className="font-mono">EE</span>)</span>
                        <span className="tabular-nums font-semibold text-[#0F766E]">+{fmt(outputs.provincialItc)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#6F6D66]">Capital Gains Tax (50% of <span className="font-mono">BB</span>)</span>
                      <span className="tabular-nums text-[#BE123C]">-{fmt(outputs.capitalGainsTaxPayable)}</span>
                    </div>
                    <div className="flex justify-between pt-2.5 border-t border-[#E6E4DD] font-bold text-sm">
                      <span className="text-[#141413]">Net Year-1 Tax Savings</span>
                      <span className="tabular-nums text-[#0F766E]">+{fmt(outputs.netTaxSavings2026)}</span>
                    </div>
                    <div className="flex justify-between text-xs pt-1 text-[#6F6D66]">
                      <span>Less: Year-2 Tax on ITC Inclusion (<span className="font-mono">GG</span>)</span>
                      <span className="tabular-nums text-[#BE123C]">-{fmt(outputs.taxOnItcInclusion2027)}</span>
                    </div>
                  </div>
                </div>

                {/* AMT Detail Bar */}
                <div className="px-5 py-3.5 bg-[#FAF9F6] border-t border-[#E6E4DD] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B4A45]">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className={`w-4 h-4 ${amt.isAmtTriggered ? 'text-[#B45309]' : 'text-[#0F766E]'}`} />
                    <span>
                      Regular Fed Tax: <strong className="tabular-nums text-[#141413]">{fmt(amt.regularFederalTax)}</strong> vs. Net Fed AMT:{' '}
                      <strong className="tabular-nums text-[#141413]">{fmt(amt.netFederalAmt)}</strong>
                    </span>
                  </div>
                  <span className="tabular-nums">
                    AMT Adj. Income: <strong className="text-[#141413]">{fmt(amt.amtAdjustedTaxableIncome)}</strong>{' '}
                    <span className="text-[#6F6D66]">(Exempt: $173,205)</span>
                  </span>
                </div>
              </div>

              {/* Conditional: Monthly Rollover Tranche Table */}
              {reInv && (
                <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 space-y-3 shadow-card">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#141413] flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5 text-[#1E293B]" />
                      Monthly Tranche Schedule ({reInv.totalRounds} Months)
                    </span>
                    <span className="tabular-nums text-[#0F766E] font-bold">
                      {(reInv.totalCumulativePurchase / Math.max(1, reInv.initialCashInjected)).toFixed(2)}x Write-Off Multiplier
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {reInv.rounds.map((r) => (
                      <div key={r.roundNumber} className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl p-2.5 space-y-0.5">
                        <div className="text-[11px] text-[#6F6D66]">{r.monthLabel}</div>
                        <div className="tabular-nums font-bold text-[#141413]">{fmt(r.purchaseAmount)}</div>
                        <div className="text-[11px] tabular-nums text-[#0F766E]">Liq: {fmt(r.grossLiquidityProceeds)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Conditional: 3-Year Carry-Back Breakdown */}
              {carryBack && carryBack.totalRetroactiveRefund > 0 && (
                <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 space-y-2.5 shadow-card">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#141413] flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#0F766E]" />
                      3-Year Retroactive Carry-Back Optimization
                    </span>
                    <span className="tabular-nums font-bold text-[#0F766E]">
                      +{fmt(carryBack.totalRetroactiveRefund)} CRA Cheque
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl p-2.5 flex justify-between">
                      <span className="text-[#6F6D66]">2025:</span>
                      <span className="tabular-nums font-semibold text-[#141413]">+{fmt(carryBack.refundFromYearMinus1)}</span>
                    </div>
                    <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl p-2.5 flex justify-between">
                      <span className="text-[#6F6D66]">2024:</span>
                      <span className="tabular-nums font-semibold text-[#141413]">+{fmt(carryBack.refundFromYearMinus2)}</span>
                    </div>
                    <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl p-2.5 flex justify-between">
                      <span className="text-[#6F6D66]">2023:</span>
                      <span className="tabular-nums font-semibold text-[#141413]">+{fmt(carryBack.refundFromYearMinus3)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Compact Sticky Mobile Summary Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6E4DD] px-4 py-3 shadow-elevated">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <div>
              <div className="text-[11px] font-medium text-[#6F6D66]">Final Net Profit</div>
              <div className="font-display text-base font-extrabold tabular-nums text-[#0F766E]">
                {fmtSigned(overallProfit)}
              </div>
            </div>
            <div className="h-7 w-px bg-[#E6E4DD]" />
            <div>
              <div className="text-[11px] font-medium text-[#6F6D66]">Winter Float</div>
              <div className="font-display text-sm font-bold tabular-nums text-[#141413]">
                {fmt(netFloat)}
              </div>
            </div>
          </div>

          <a
            href="#results-panel"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E293B] text-white text-xs font-semibold shrink-0"
          >
            <span>{amt.isAmtTriggered ? 'AMT Alert' : 'Breakdown'}</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
