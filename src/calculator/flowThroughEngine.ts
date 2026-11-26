import { CalculatorInputs, FlowThroughOutputs, CarryBackDetails, ReinvestmentRound, ReinvestmentSummary } from './types';
import { getMarginalTaxRates, calculateTaxSavings, calculateSplitTaxSavings, estimateTotalTax, PROVINCES } from './taxEngine';
import { calculateAmt } from './amtEngine';

// Default critical mineral deal parameters
export const DEFAULT_LIQUIDITY_FACTOR = 1.50;
export const DEFAULT_FEE_RATE = 0.102245;

/**
 * Models an immediate-liquidity Canadian flow-through share purchase,
 * including optional monthly reinvestment rollovers, 3-year carry-back optimization,
 * and 2024 Bill C-69 Alternative Minimum Tax (AMT).
 */
export function calculateFlowThrough(inputs: CalculatorInputs): FlowThroughOutputs {
  const {
    estimatedIncome,
    province,
    purchaseAmount: initialCapital,
    creditType,
    liquidityFactor = DEFAULT_LIQUIDITY_FACTOR,
    liquidityProceedsOverride,
    feeRate = DEFAULT_FEE_RATE,
    feeAmountOverride,
    provincialItcRateOverride,
    enableRetroactive = false,
    incomeYearMinus1 = 0,
    incomeYearMinus2 = 0,
    incomeYearMinus3 = 0,
    priorYearItcInclusion = 0,
    otherCapitalGains = 0,
    enableReinvestment = false,
    reinvestmentRounds = 2,
    reinvestGrossProceeds = true,
  } = inputs;

  // Build tranches if monthly reinvestment is enabled
  const numRounds = enableReinvestment ? Math.max(2, Math.min(4, reinvestmentRounds)) : 1;
  const rounds: ReinvestmentRound[] = [];

  let totalCumulativePurchase = 0;
  let totalCumulativeGrossProceeds = 0;
  let totalCumulativeFees = 0;
  let currentPurchase = initialCapital;

  for (let i = 1; i <= numRounds; i++) {
    const isFirstRound = i === 1;
    const roundPurchase = Number(currentPurchase.toFixed(2));

    const roundGrossProceeds = (isFirstRound && liquidityProceedsOverride !== undefined && !enableReinvestment)
      ? liquidityProceedsOverride
      : Number((roundPurchase / liquidityFactor).toFixed(2));

    const roundFees = (isFirstRound && feeAmountOverride !== undefined && !enableReinvestment)
      ? feeAmountOverride
      : Number((roundPurchase * feeRate).toFixed(2));

    const roundNetProceeds = Number((roundGrossProceeds - roundFees).toFixed(2));

    rounds.push({
      roundNumber: i,
      monthLabel: i === 1 ? 'Month 1 (Initial)' : `Month ${i} (Reinvested)`,
      purchaseAmount: roundPurchase,
      grossLiquidityProceeds: roundGrossProceeds,
      feesPayable: roundFees,
      netProceedsAvailable: roundNetProceeds,
    });

    totalCumulativePurchase = Number((totalCumulativePurchase + roundPurchase).toFixed(2));
    totalCumulativeGrossProceeds = Number((totalCumulativeGrossProceeds + roundGrossProceeds).toFixed(2));
    totalCumulativeFees = Number((totalCumulativeFees + roundFees).toFixed(2));

    // Next month's tranche uses gross or net proceeds depending on dealer rollover convention
    currentPurchase = reinvestGrossProceeds ? roundGrossProceeds : roundNetProceeds;
  }

  const AA = totalCumulativePurchase;
  const BB = totalCumulativeGrossProceeds;
  const CC = totalCumulativeFees;

  // Net cash returned after all intermediate proceeds are rolled into subsequent tranches
  const netCashProceeds = Number((initialCapital + BB - AA - CC).toFixed(2));
  const netCashOutlay = Number((initialCapital - netCashProceeds).toFixed(2));

  const reinvestmentDetails: ReinvestmentSummary | undefined = enableReinvestment
    ? {
        totalRounds: numRounds,
        initialCashInjected: initialCapital,
        totalCumulativePurchase: AA,
        totalCumulativeGrossProceeds: BB,
        totalCumulativeFees: CC,
        finalCashReturnedToInvestor: netCashProceeds,
        rounds,
      }
    : undefined;

  const effectiveBaselineIncome = Number(
    (estimatedIncome + priorYearItcInclusion + otherCapitalGains * 0.50).toFixed(2)
  );

  const { federalMarginalRate, provincialMarginalRate, combinedMarginalRate } =
    getMarginalTaxRates(effectiveBaselineIncome, province);

  let federalItcRate = 0.30;
  if (creditType === 'standard_mineral') {
    federalItcRate = 0.15;
  } else if (creditType === 'none') {
    federalItcRate = 0.00;
  }

  const provInfo = PROVINCES[province];
  const provincialItcRate = provincialItcRateOverride !== undefined
    ? provincialItcRateOverride
    : (provInfo?.defaultProvincialItcRate ?? 0.0);

  const EE = Number((AA * provincialItcRate).toFixed(2));
  const ceeBase = Number((AA - EE).toFixed(2));

  // T1 income ordering: taxable capital gain (50% of BB) adds to income before CEE & carrying-charge deductions
  const taxableCapGain = Number((BB * 0.50).toFixed(2));
  const grossIncomeWithCapGain = Number((effectiveBaselineIncome + taxableCapGain).toFixed(2));
  const capitalGainsTaxPayable = calculateTaxSavings(grossIncomeWithCapGain, taxableCapGain, province);

  // 1. CEE Deduction Savings (federal & provincial separated cleanly)
  const ceeUsedY0 = Math.min(ceeBase, grossIncomeWithCapGain);
  const ceeSplit = calculateSplitTaxSavings(grossIncomeWithCapGain, ceeUsedY0, province);
  const federalCeeSavings = ceeSplit.federalSavings;
  const provincialCeeSavings = ceeSplit.provincialSavings;

  // 2. Deductible Dealer & Legal Fee Savings (Line 22100) stacked below CEE
  const incomeAfterCee = Math.max(0, Number((grossIncomeWithCapGain - ceeUsedY0).toFixed(2)));
  const feeUsedY0 = Math.min(CC, incomeAfterCee);
  const feeTaxBenefit = calculateTaxSavings(incomeAfterCee, feeUsedY0, province);

  // 3. Federal & Provincial Investment Tax Credits
  const DD = Number((federalItcRate * ceeBase).toFixed(2));
  const provincialItc = EE;

  // Unused deductions generate a Non-Capital Loss eligible for 3-year carry-back
  const totalDeductionsUsedY0 = ceeUsedY0 + feeUsedY0;
  const excessDeductions = Math.max(0, Number((ceeBase + CC - totalDeductionsUsedY0).toFixed(2)));

  // Carry-Back Engine
  const carryBackDetails: CarryBackDetails = {
    ceeCarriedBack: 0,
    itcCarriedBack: 0,
    refundFromYearMinus1: 0,
    refundFromYearMinus2: 0,
    refundFromYearMinus3: 0,
    totalRetroactiveRefund: 0,
  };

  let netTaxSavings2026 = Number((
    federalCeeSavings +
    provincialCeeSavings +
    feeTaxBenefit +
    DD +
    provincialItc -
    capitalGainsTaxPayable
  ).toFixed(2));

  if (enableRetroactive) {
    let remainingLoss = excessDeductions;

    // 1. Apply Non-Capital Loss to highest-income prior years first (max 3 years back)
    const pastYears = [
      { year: 1, income: incomeYearMinus1, lossApplied: 0 },
      { year: 2, income: incomeYearMinus2, lossApplied: 0 },
      { year: 3, income: incomeYearMinus3, lossApplied: 0 },
    ].sort((a, b) => b.income - a.income);

    for (const py of pastYears) {
      if (remainingLoss > 0 && py.income > 0) {
        const lossApplied = Math.min(remainingLoss, py.income);
        const refund = calculateTaxSavings(py.income, lossApplied, province);

        remainingLoss -= lossApplied;
        py.lossApplied = lossApplied;
        carryBackDetails.ceeCarriedBack = Number((carryBackDetails.ceeCarriedBack + lossApplied).toFixed(2));
        carryBackDetails.totalRetroactiveRefund = Number((carryBackDetails.totalRetroactiveRefund + refund).toFixed(2));

        if (py.year === 1) carryBackDetails.refundFromYearMinus1 = Number((carryBackDetails.refundFromYearMinus1 + refund).toFixed(2));
        if (py.year === 2) carryBackDetails.refundFromYearMinus2 = Number((carryBackDetails.refundFromYearMinus2 + refund).toFixed(2));
        if (py.year === 3) carryBackDetails.refundFromYearMinus3 = Number((carryBackDetails.refundFromYearMinus3 + refund).toFixed(2));
      }
    }

    // 2. Cap Y0 ITC at Y0 tax payable after deductions, then carry excess ITCs back up to 3 years
    const y0TaxableAfterDeductions = Math.max(0, grossIncomeWithCapGain - totalDeductionsUsedY0);
    const estimatedY0Tax = estimateTotalTax(y0TaxableAfterDeductions, province);
    const itcAvailable = DD + provincialItc;
    const itcUsedY0 = Math.min(itcAvailable, estimatedY0Tax);
    const excessItc = Math.max(0, Number((itcAvailable - itcUsedY0).toFixed(2)));

    netTaxSavings2026 = Number((
      federalCeeSavings +
      provincialCeeSavings +
      feeTaxBenefit +
      itcUsedY0 -
      capitalGainsTaxPayable
    ).toFixed(2));

    if (excessItc > 0) {
      let remainingItc = excessItc;
      for (const py of pastYears) {
        if (remainingItc > 0 && py.income > 0) {
          const taxRemaining = estimateTotalTax(Math.max(0, py.income - py.lossApplied), province);
          const itcApplied = Math.min(remainingItc, taxRemaining);

          remainingItc = Number((remainingItc - itcApplied).toFixed(2));
          carryBackDetails.itcCarriedBack = Number((carryBackDetails.itcCarriedBack + itcApplied).toFixed(2));
          carryBackDetails.totalRetroactiveRefund = Number((carryBackDetails.totalRetroactiveRefund + itcApplied).toFixed(2));

          if (py.year === 1) carryBackDetails.refundFromYearMinus1 = Number((carryBackDetails.refundFromYearMinus1 + itcApplied).toFixed(2));
          if (py.year === 2) carryBackDetails.refundFromYearMinus2 = Number((carryBackDetails.refundFromYearMinus2 + itcApplied).toFixed(2));
          if (py.year === 3) carryBackDetails.refundFromYearMinus3 = Number((carryBackDetails.refundFromYearMinus3 + itcApplied).toFixed(2));
        }
      }
    }
  }

  const profit2026 = Number((netTaxSavings2026 + carryBackDetails.totalRetroactiveRefund - netCashOutlay).toFixed(2));
  const afterTaxReturn2026 = netCashOutlay > 0
    ? Number(((profit2026 / netCashOutlay) * 100).toFixed(1))
    : 0;

  const taxOnItcInclusion2027 = Number((combinedMarginalRate * DD).toFixed(2));
  const overallProfit = Number((profit2026 - taxOnItcInclusion2027).toFixed(2));
  const overallAfterTaxReturn = netCashOutlay > 0
    ? Number(((overallProfit / netCashOutlay) * 100).toFixed(1))
    : 0;

  const afterTaxReturnDecimal = overallAfterTaxReturn / 100;
  const taxComplement = 1 - combinedMarginalRate;
  const equivalentGicReturn = taxComplement > 0
    ? Number(((afterTaxReturnDecimal / taxComplement) * 100).toFixed(1))
    : 0;

  const amt = calculateAmt({
    estimatedIncome,
    province,
    purchaseAmount: AA,
    liquidityProceeds: BB,
    feesPayable: CC,
    federalItc: DD,
    netCashOutlay,
    netTaxSavings2026: netTaxSavings2026 + carryBackDetails.totalRetroactiveRefund,
    priorYearItcInclusion,
    otherCapitalGains,
  });

  return {
    purchaseAmount: AA,
    initialCapitalCommitted: initialCapital,
    estimatedIncome,
    province,
    liquidityProceeds: BB,
    feesPayable: CC,
    netCashProceeds,
    netCashOutlay,
    federalMarginalRate,
    provincialMarginalRate,
    combinedMarginalRate,
    federalCeeSavings,
    provincialCeeSavings,
    federalItc: DD,
    provincialItc,
    feeTaxBenefit,
    capitalGainsTaxPayable,
    netTaxSavings2026,
    profit2026,
    afterTaxReturn2026,
    taxOnItcInclusion2027,
    overallProfit,
    overallAfterTaxReturn,
    equivalentGicReturn,
    amt,
    carryBackDetails: enableRetroactive ? carryBackDetails : undefined,
    reinvestmentDetails,
  };
}

/**
 * Finds the maximum initial cash commitment (rounded down to the nearest $1,000, capped at current-year income)
 * before triggering 2024 Bill C-69 Alternative Minimum Tax (AMT).
 */
export function findMaxAmtSafePurchase(inputs: CalculatorInputs): number {
  const maxCap = Math.floor(Math.max(0, inputs.estimatedIncome) / 1000) * 1000;
  if (maxCap <= 0) {
    return 0;
  }

  const evaluatesToAmt = (amount: number): boolean =>
    calculateFlowThrough({
      ...inputs,
      purchaseAmount: amount,
      liquidityProceedsOverride: undefined,
      feeAmountOverride: undefined,
    }).amt.isAmtTriggered;

  if (evaluatesToAmt(0)) {
    return 0;
  }

  // Coarse upward scan in $5,000 increments to find the first AMT trigger boundary reliably
  let lastSafe = 0;
  let firstTrigger = maxCap + 1000;
  for (let amt = 5000; amt <= maxCap; amt += 5000) {
    if (evaluatesToAmt(amt)) {
      firstTrigger = amt;
      break;
    }
    lastSafe = amt;
  }

  // Refine in $1,000 steps between lastSafe and min(firstTrigger, maxCap)
  const upperBound = Math.min(firstTrigger, maxCap);
  let exactSafe = lastSafe;
  for (let amt = lastSafe + 1000; amt <= upperBound; amt += 1000) {
    if (evaluatesToAmt(amt)) {
      break;
    }
    exactSafe = amt;
  }

  return exactSafe;
}
