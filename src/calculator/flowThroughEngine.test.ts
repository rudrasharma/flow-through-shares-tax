import { describe, it, expect } from 'vitest';
import { calculateFlowThrough, findMaxAmtSafePurchase } from './flowThroughEngine';
import { calculateRsuTaxBite } from './taxEngine';
import { CalculatorInputs } from './types';

describe('Flow-Through Engine - Benchmarks & Tech RSU Helpers', () => {
  it('should match the $105,000 Critical Mineral (30% CMETC) illustration accurately', () => {
    const result = calculateFlowThrough({
      estimatedIncome: 350000, // Top Ontario bracket (33% + 20.53% = 53.53%)
      province: 'ON',
      purchaseAmount: 105000.00,
      creditType: 'critical_mineral',
      liquidityProceedsOverride: 70000.00,
      feeAmountOverride: 10735.73,
    });

    expect(result.purchaseAmount).toBe(105000.00);
    expect(result.liquidityProceeds).toBe(70000.00);
    expect(result.feesPayable).toBe(10735.73);
    expect(result.netCashProceeds).toBe(59264.27);
    expect(result.netCashOutlay).toBe(45735.73);

    expect(result.federalMarginalRate).toBe(0.33);
    expect(result.provincialMarginalRate).toBe(0.2053);
    expect(result.combinedMarginalRate).toBe(0.5353);

    expect(result.federalCeeSavings).toBe(34650.00);
    expect(result.provincialCeeSavings).toBe(21556.50);
    expect(result.federalItc).toBe(31500.00);
    expect(result.provincialItc).toBe(0.00);
    expect(result.feeTaxBenefit).toBeCloseTo(5746.83, 1);
    expect(result.capitalGainsTaxPayable).toBe(18735.50);

    expect(result.netTaxSavings2026).toBeCloseTo(74717.83, 1);
    expect(Math.round(result.profit2026)).toBe(28982);
    expect(result.afterTaxReturn2026).toBe(63.4);

    expect(result.taxOnItcInclusion2027).toBeCloseTo(16861.95, 1);
    expect(Math.round(result.overallProfit)).toBe(12120);
    expect(result.overallAfterTaxReturn).toBe(26.5);
    expect(result.equivalentGicReturn).toBe(57.0);
  });

  it('should match the $190,000.02 Critical Mineral (30% CMETC) illustration accurately', () => {
    const result = calculateFlowThrough({
      estimatedIncome: 500000,
      province: 'ON',
      purchaseAmount: 190000.02,
      creditType: 'critical_mineral',
      liquidityProceedsOverride: 126666.68,
      feeAmountOverride: 19426.55,
    });

    expect(result.purchaseAmount).toBe(190000.02);
    expect(result.liquidityProceeds).toBe(126666.68);
    expect(result.feesPayable).toBe(19426.55);
    expect(result.netCashProceeds).toBe(107240.13);
    expect(result.netCashOutlay).toBe(82759.89);

    expect(result.federalCeeSavings).toBe(62700.01);
    expect(result.provincialCeeSavings).toBe(39007.00);
    expect(result.federalItc).toBe(57000.01);
    expect(result.feeTaxBenefit).toBeCloseTo(10399.03, 1);
    expect(result.capitalGainsTaxPayable).toBe(33902.34);

    expect(result.netTaxSavings2026).toBeCloseTo(135203.71, 1);
    expect(Math.round(result.profit2026)).toBe(52444);
    expect(result.afterTaxReturn2026).toBe(63.4);

    expect(result.taxOnItcInclusion2027).toBeCloseTo(30512.10, 1);
    expect(Math.round(result.overallProfit)).toBe(21932);
    expect(result.overallAfterTaxReturn).toBe(26.5);
    expect(result.equivalentGicReturn).toBe(57.0);
  });

  it('should match the $20,009.18 Standard Mineral (15% METC) example offering accurately', () => {
    const result = calculateFlowThrough({
      estimatedIncome: 350000,
      province: 'ON',
      purchaseAmount: 20009.18,
      creditType: 'standard_mineral',
      liquidityProceedsOverride: 14141.48,
      feeAmountOverride: 1924.88,
    });

    expect(result.netCashProceeds).toBe(12216.60);
    expect(result.netCashOutlay).toBe(7792.58);

    expect(result.federalCeeSavings).toBe(6603.03);
    expect(result.provincialCeeSavings).toBe(4107.88);
    expect(result.federalItc).toBe(3001.38);
    expect(result.feeTaxBenefit).toBeCloseTo(1030.39, 1);
    expect(result.capitalGainsTaxPayable).toBe(3784.97);

    expect(result.netTaxSavings2026).toBeCloseTo(10957.71, 1);
    expect(Math.round(result.profit2026)).toBe(3165);
    expect(result.afterTaxReturn2026).toBe(40.6);

    expect(result.taxOnItcInclusion2027).toBeCloseTo(1606.64, 1);
    expect(Math.round(result.overallProfit)).toBe(1558);
    expect(result.overallAfterTaxReturn).toBe(20.0);
    expect(result.equivalentGicReturn).toBe(43.0);
  });

  it('should find maximum AMT-safe initial investment for both single-turn and rollover strategies', () => {
    const baseInputs: CalculatorInputs = {
      estimatedIncome: 350000,
      province: 'ON',
      purchaseAmount: 100000,
      creditType: 'critical_mineral',
      liquidityFactor: 1.50,
      feeRate: 0.102245,
      enableReinvestment: false,
    };

    const maxSafeSingle = findMaxAmtSafePurchase(baseInputs);
    expect(maxSafeSingle).toBeGreaterThan(90000);
    expect(calculateFlowThrough({ ...baseInputs, purchaseAmount: maxSafeSingle }).amt.isAmtTriggered).toBe(false);
    expect(calculateFlowThrough({ ...baseInputs, purchaseAmount: maxSafeSingle + 5000 }).amt.isAmtTriggered).toBe(true);

    const rolloverInputs: CalculatorInputs = {
      ...baseInputs,
      enableReinvestment: true,
      reinvestmentRounds: 2,
      reinvestGrossProceeds: true,
    };
    const maxSafeRollover = findMaxAmtSafePurchase(rolloverInputs);
    expect(maxSafeRollover).toBeGreaterThan(50000);
    expect(maxSafeRollover).toBeLessThan(maxSafeSingle);
    expect(calculateFlowThrough({ ...rolloverInputs, purchaseAmount: maxSafeRollover }).amt.isAmtTriggered).toBe(false);
    expect(calculateFlowThrough({ ...rolloverInputs, purchaseAmount: maxSafeRollover + 5000 }).amt.isAmtTriggered).toBe(true);
  });

  it('should compute RSU incremental tax bite on top of base salary and bonus', () => {
    const analysis = calculateRsuTaxBite(260000, 160000, 'ON');
    // At $260k+ base/bonus in ON, every incremental RSU dollar sits in the 53.53% combined top bracket
    expect(analysis.rsuIncrementalTax).toBeCloseTo(160000 * 0.5353, 0);
    expect(analysis.effectiveRsuTaxRate).toBe(53.5);
  });

  it('should tighten AMT headroom when other 2026 capital gains are present and expand it with prior-year ITC inclusion', () => {
    const baseline: CalculatorInputs = {
      estimatedIncome: 350000,
      province: 'ON',
      purchaseAmount: 100000,
      creditType: 'critical_mineral',
      liquidityFactor: 1.50,
      feeRate: 0.102245,
    };

    const baseRes = calculateFlowThrough(baseline);
    const withCapGains = calculateFlowThrough({ ...baseline, otherCapitalGains: 100000 });
    const withPriorItc = calculateFlowThrough({ ...baseline, priorYearItcInclusion: 30000 });

    // Other realized capital gains are 100% included in Bill C-69 AMT vs 50% regular -> shrinks AMT headroom
    expect(withCapGains.amt.headroomBeforeAmt).toBeLessThan(baseRes.amt.headroomBeforeAmt);
    // Prior-year ITC inclusion adds 100% regular income (taxed at 33% fed vs 20.5% AMT) -> expands AMT headroom
    expect(withPriorItc.amt.headroomBeforeAmt).toBeGreaterThan(baseRes.amt.headroomBeforeAmt);
  });
});
