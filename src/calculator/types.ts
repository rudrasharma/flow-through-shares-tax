export type ProvinceCode = 'ON' | 'BC' | 'AB' | 'SK' | 'MB' | 'QC' | 'NB' | 'NS' | 'PE' | 'NL' | 'YT' | 'NT' | 'NU';

export interface ProvinceInfo {
  code: ProvinceCode;
  name: string;
  topMarginalRate: number; // e.g. 0.2053 for Ontario with surtax
  defaultProvincialItcRate: number; // usually 0, e.g. for critical minerals
}

export type ExplorationCreditType = 'critical_mineral' | 'standard_mineral' | 'none';

export type DealArchetypeId = 'critical_mineral_30' | 'standard_mineral_15';

export interface DealArchetype {
  id: DealArchetypeId;
  label: string;
  shortLabel: string;
  creditType: ExplorationCreditType;
  federalItcRate: number;
  defaultLiquidityFactor: number;
  defaultFeeRate: number;
  description: string;
}

export const DEAL_ARCHETYPES: Record<DealArchetypeId, DealArchetype> = {
  critical_mineral_30: {
    id: 'critical_mineral_30',
    label: 'Critical Mineral (30% CMETC)',
    shortLabel: '30% CMETC',
    creditType: 'critical_mineral',
    federalItcRate: 0.30,
    defaultLiquidityFactor: 1.50,
    defaultFeeRate: 0.102245,
    description: 'Higher federal tax credit (30% CMETC), typical ~33% liquidity discount & ~10.22% fees.',
  },
  standard_mineral_15: {
    id: 'standard_mineral_15',
    label: 'Standard Mineral (15% METC)',
    shortLabel: '15% METC',
    creditType: 'standard_mineral',
    federalItcRate: 0.15,
    defaultLiquidityFactor: 1.4149,
    defaultFeeRate: 0.0962,
    description: 'More common grassroots mineral deal (15% METC), tighter ~29% liquidity discount & ~9.62% fees.',
  },
};

export interface CompensationBreakdown {
  baseSalary: number;
  cashBonus: number;
  rsuVesting: number;
}

export interface RsuTaxBiteAnalysis {
  totalTaxWithoutRsu: number;
  totalTaxWithRsu: number;
  rsuIncrementalTax: number;
  effectiveRsuTaxRate: number;
}

export interface ReinvestmentRound {
  roundNumber: number; // 1 = initial, 2 = month 2 reinvestment, etc.
  monthLabel: string; // e.g. "Month 1 (Initial)", "Month 2 (Reinvested)"
  purchaseAmount: number;
  grossLiquidityProceeds: number;
  feesPayable: number;
  netProceedsAvailable: number;
}

export interface ReinvestmentSummary {
  totalRounds: number;
  initialCashInjected: number; // Only what investor wired in Month 1
  totalCumulativePurchase: number; // Sum of all flow-through shares bought across rounds
  totalCumulativeGrossProceeds: number; // Sum of all liquidity sales
  totalCumulativeFees: number; // Sum of all dealer/legal fees
  finalCashReturnedToInvestor: number; // Cash returned after the final round
  rounds: ReinvestmentRound[];
}

export interface CalculatorInputs {
  estimatedIncome: number;
  province: ProvinceCode;
  purchaseAmount: number; // AA (Initial capital committed in Month 1)
  creditType: ExplorationCreditType;
  
  // Monthly Reinvestment Compounding (Tranche Rollover)
  enableReinvestment?: boolean;
  reinvestmentRounds?: number; // Total rounds including initial (e.g. 2 = Initial + 1 next-month reinvestment, up to 4)
  reinvestGrossProceeds?: boolean; // true = reinvest gross liquidity proceeds (e.g. $6,667 on $10k), false = reinvest net of fees

  // Retroactive Tax Recovery
  enableRetroactive?: boolean;
  incomeYearMinus1?: number; // 2025
  incomeYearMinus2?: number; // 2024
  incomeYearMinus3?: number; // 2023

  // Repeat-buyer & external 2026 tax context (optional)
  priorYearItcInclusion?: number; // Prior year's federal ITC added to this year's income
  otherCapitalGains?: number; // Other realized 2026 capital gains (50% regular / 100% AMT inclusion)

  // Advanced deal term overrides (optional)
  liquidityFactor?: number; // default 1.50 (BB = AA / 1.50)
  liquidityProceedsOverride?: number; // exact BB if specified
  feeRate?: number; // default 0.102245 (CC = AA * 0.102245)
  feeAmountOverride?: number; // exact CC if specified
  provincialItcRateOverride?: number; // exact EE rate if specified
}

export interface TaxBracketRate {
  federalMarginalRate: number;
  provincialMarginalRate: number;
  combinedMarginalRate: number;
}

export interface AmtCalculationResult {
  regularFederalTax: number;
  regularProvincialTax: number;
  totalRegularTax: number;

  amtAdjustedTaxableIncome: number;
  amtExemption: number;
  amtTaxableBase: number;
  grossFederalAmt: number;
  allowedAmtCredits: number;
  netFederalAmt: number;
  provincialAmt: number;
  totalAmt: number;

  isAmtTriggered: boolean;
  additionalAmtPayable: number;
  headroomBeforeAmt: number; // how much extra income or lower deduction before AMT triggers

  // Year 1 cash flow adjustment with AMT
  effectiveYear1NetTaxSavings: number;
  effectiveYear1Profit: number;
  effectiveYear1Return: number;
  amtCarryforwardAvailable: number; // 7-year recoverable credit
}

export interface CarryBackDetails {
  ceeCarriedBack: number;
  itcCarriedBack: number;
  refundFromYearMinus1: number;
  refundFromYearMinus2: number;
  refundFromYearMinus3: number;
  totalRetroactiveRefund: number;
}

export interface FlowThroughOutputs {
  // Inputs reflected
  purchaseAmount: number; // Total effective flow-through purchase (cumulative across rounds if reinvested)
  initialCapitalCommitted: number; // Initial cash put in by the user in Month 1
  estimatedIncome: number;
  province: ProvinceCode;

  // Step 2: Sale & Outlay
  liquidityProceeds: number; // BB (Total gross proceeds across rounds)
  feesPayable: number; // CC (Total fees across rounds)
  netCashProceeds: number; // Final cash returned to investor's bank account
  netCashOutlay: number; // True out-of-pocket cash cost = initialCapitalCommitted - netCashProceeds

  // Marginal Tax Profile
  federalMarginalRate: number; // e.g. 0.33
  provincialMarginalRate: number; // e.g. 0.2053
  combinedMarginalRate: number; // e.g. 0.5353

  // Tax Effects (Year 1 / 2026)
  federalCeeSavings: number; // 33% * (AA - EE)
  provincialCeeSavings: number; // 20.53% * (AA - EE)
  federalItc: number; // DD = 30% * (AA - EE)
  provincialItc: number; // EE
  feeTaxBenefit: number; // 53.53% * CC
  capitalGainsTaxPayable: number; // 53.53% * BB * 50%
  netTaxSavings2026: number;

  // Year 1 Profit & Return
  profit2026: number; // FF = netTaxSavings2026 - netCashOutlay
  afterTaxReturn2026: number; // FF / netCashOutlay (e.g. 63.4%)

  // Year 2 Tax & Overall Return
  taxOnItcInclusion2027: number; // GG = 53.53% * DD
  overallProfit: number; // HH = FF - GG
  overallAfterTaxReturn: number; // HH / netCashOutlay (e.g. 26.5%)
  equivalentGicReturn: number; // overallAfterTaxReturn / (1 - combinedMarginalRate) (e.g. 57.0%)

  // Alternative Minimum Tax (AMT) 2024 Bill C-69 analysis
  amt: AmtCalculationResult;
  
  // Retroactive tax recovery details
  carryBackDetails?: CarryBackDetails;

  // Monthly reinvestment compounding details
  reinvestmentDetails?: ReinvestmentSummary;
}
