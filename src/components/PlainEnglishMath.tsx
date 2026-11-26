import { FlowThroughOutputs } from '../calculator/types';
import { AlertTriangle, CheckCircle2, ChevronRight, History, Repeat } from 'lucide-react';

interface PlainEnglishMathProps {
  outputs: FlowThroughOutputs;
}

const fmt = (val: number) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2 }).format(val);

const fmtSigned = (val: number) => (val >= 0 ? `+${fmt(val)}` : `-${fmt(Math.abs(val))}`);

export function PlainEnglishMath({ outputs }: PlainEnglishMathProps) {
  const { amt, carryBackDetails, reinvestmentDetails: reInv } = outputs;
  const hasCarryBack = carryBackDetails && carryBackDetails.totalRetroactiveRefund > 0;
  const grossTaxCreditsAndDeductions =
    outputs.federalCeeSavings +
    outputs.provincialCeeSavings +
    outputs.feeTaxBenefit +
    outputs.federalItc +
    outputs.provincialItc;

  return (
    <div className="space-y-5 text-slate-300 text-sm">
      {reInv && (
        <div className="bg-slate-950 border border-indigo-900/50 rounded-2xl p-5 space-y-3">
          <h4 className="font-bold text-white text-base flex items-center gap-2">
            <Repeat className="w-5 h-5 text-indigo-400" />
            Monthly Reinvestment Breakdown ({reInv.totalRounds} Tranches)
          </h4>
          <p className="text-xs text-slate-400">
            Initial Month-1 wire of <strong className="text-white">{fmt(reInv.initialCashInjected)}</strong> rolled across {reInv.totalRounds} monthly tranches:
          </p>
          <ul className="space-y-2 border-l-2 border-indigo-900/60 pl-4 ml-2">
            {reInv.rounds.map((r) => (
              <li key={r.roundNumber} className="flex justify-between text-xs">
                <span className="text-slate-400">
                  {r.monthLabel} (Sale: {fmt(r.grossLiquidityProceeds)}, Fees: {fmt(r.feesPayable)}):
                </span>
                <span className="font-mono font-semibold text-white">
                  {fmt(r.purchaseAmount)} purchased
                </span>
              </li>
            ))}
            <li className="flex justify-between border-t border-slate-800 pt-2 font-semibold text-xs">
              <span>Total Cumulative Flow-Through Shares Purchased (AA):</span>
              <span className="text-indigo-400 font-mono">{fmt(reInv.totalCumulativePurchase)}</span>
            </li>
          </ul>
        </div>
      )}

      {/* 1. Deductions & Credits */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h4 className="font-bold text-white text-base flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          1. Tax Deductions &amp; Credits Earned
        </h4>
        <p className="text-xs text-slate-400">
          Based on <strong className="text-white">{fmt(outputs.purchaseAmount)}</strong> of flow-through share purchases (T1229) plus <strong className="text-white">{fmt(outputs.feesPayable)}</strong> in deductible fees (Line 22100):
        </p>
        <ul className="space-y-2 border-l-2 border-slate-800 pl-4 ml-2 text-xs">
          <li className="flex justify-between">
            <span>Federal CEE Deduction Savings:</span>
            <span className="font-mono font-medium text-white">+{fmt(outputs.federalCeeSavings)}</span>
          </li>
          <li className="flex justify-between">
            <span>Provincial CEE Deduction Savings:</span>
            <span className="font-mono font-medium text-white">+{fmt(outputs.provincialCeeSavings)}</span>
          </li>
          <li className="flex justify-between">
            <span>Deductible Dealer &amp; Legal Fee Benefit (Line 22100):</span>
            <span className="font-mono font-medium text-white">+{fmt(outputs.feeTaxBenefit)}</span>
          </li>
          <li className="flex justify-between">
            <span>Federal Mineral Tax Credit (T2038):</span>
            <span className="font-mono font-medium text-emerald-300">+{fmt(outputs.federalItc)}</span>
          </li>
          {outputs.provincialItc > 0 && (
            <li className="flex justify-between">
              <span>Provincial Mineral Tax Credit:</span>
              <span className="font-mono font-medium text-emerald-300">+{fmt(outputs.provincialItc)}</span>
            </li>
          )}
          <li className="flex justify-between border-t border-slate-800 pt-2 font-semibold">
            <span>Total Gross Tax Deductions &amp; Credits:</span>
            <span className="font-mono text-emerald-400">+{fmt(grossTaxCreditsAndDeductions)}</span>
          </li>
        </ul>
      </div>

      {hasCarryBack && (
        <div className="bg-slate-950 border border-sky-900/50 rounded-2xl p-5 space-y-3">
          <h4 className="font-bold text-white text-base flex items-center gap-2">
            <History className="w-5 h-5 text-sky-400" />
            Retroactive 3-Year Carry-Back
          </h4>
          <p className="text-xs text-slate-400">
            Excess Non-Capital Losses and unused Investment Tax Credits carried back against prior years&apos; taxes:
          </p>
          <ul className="space-y-2 border-l-2 border-slate-800 pl-4 ml-2 text-xs">
            <li className="flex justify-between">
              <span>Excess Deductions (Non-Capital Loss) Carried Back:</span>
              <span className="font-mono font-medium text-white">{fmt(carryBackDetails!.ceeCarriedBack)}</span>
            </li>
            <li className="flex justify-between">
              <span>Unused Tax Credits Carried Back:</span>
              <span className="font-mono font-medium text-white">{fmt(carryBackDetails!.itcCarriedBack)}</span>
            </li>
            <li className="flex justify-between border-t border-slate-800 pt-2 font-semibold">
              <span>Total Retroactive CRA Refund:</span>
              <span className="font-mono text-sky-400">+{fmt(carryBackDetails!.totalRetroactiveRefund)}</span>
            </li>
          </ul>
        </div>
      )}

      {/* 2. Liquidity Sale & Net Cash Float */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h4 className="font-bold text-white text-base flex items-center gap-2">
          <ChevronRight className="w-5 h-5 text-sky-400" />
          2. Liquidity Exit &amp; Net Cash Outlay
        </h4>
        <ul className="space-y-2 border-l-2 border-slate-800 pl-4 ml-2 text-xs">
          <li className="flex justify-between">
            <span>Initial Capital Wired (Month 1):</span>
            <span className="font-mono font-medium text-white">-{fmt(outputs.initialCapitalCommitted)}</span>
          </li>
          <li className="flex justify-between">
            <span>Gross Liquidity Sale Proceeds (BB):</span>
            <span className="font-mono font-medium text-white">+{fmt(outputs.liquidityProceeds)}</span>
          </li>
          {reInv && (
            <li className="flex justify-between text-indigo-400">
              <span>Less: Proceeds Reinvested in Subsequent Months:</span>
              <span className="font-mono">-{fmt(outputs.purchaseAmount - outputs.initialCapitalCommitted)}</span>
            </li>
          )}
          <li className="flex justify-between text-rose-400">
            <span>Less: Dealer, Legal &amp; Banking Fees (CC):</span>
            <span className="font-mono">-{fmt(outputs.feesPayable)}</span>
          </li>
          <li className="flex justify-between border-t border-slate-800 pt-2 font-semibold">
            <span>Net Out-of-Pocket Winter Float:</span>
            <span className="font-mono text-amber-300">-{fmt(outputs.netCashOutlay)}</span>
          </li>
        </ul>
      </div>

      {/* 3. Capital Gains, AMT & Year 2 Reconciliation */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h4 className="font-bold text-white text-base flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          3. Capital Gains ($0 Cost Base), 2024 AMT &amp; Year-2 Inclusion
        </h4>
        <p className="text-xs text-slate-400">
          Because the Adjusted Cost Base (ACB) of flow-through shares is $0, the full liquidity sale ({fmt(outputs.liquidityProceeds)}) is reported on Schedule 3 as a capital gain (50% taxable). Federal ITCs claimed in Year 1 are also added back to income in Year 2.
        </p>
        <ul className="space-y-2 border-l-2 border-slate-800 pl-4 ml-2 text-xs">
          <li className="flex justify-between">
            <span>Capital Gains Tax Payable (Schedule 3):</span>
            <span className="font-mono font-medium text-rose-400">-{fmt(outputs.capitalGainsTaxPayable)}</span>
          </li>
          <li className="flex justify-between font-semibold text-white">
            <span>Net Year-1 Tax Savings (After Cap Gains Tax):</span>
            <span className="font-mono text-emerald-400">+{fmt(outputs.netTaxSavings2026)}</span>
          </li>
          <li className="flex justify-between">
            <span>2024 Bill C-69 AMT Impact:</span>
            {amt.isAmtTriggered ? (
              <span className="font-mono text-amber-400">
                -{fmt(amt.additionalAmtPayable)} additional AMT (7-yr carryforward)
              </span>
            ) : (
              <span className="font-mono text-emerald-400">
                $0 ({fmt(amt.headroomBeforeAmt)} tax headroom)
              </span>
            )}
          </li>
          <li className="flex justify-between pt-2 border-t border-slate-800">
            <span>Less: Year-2 Tax on Federal Credit Income Inclusion:</span>
            <span className="font-mono text-rose-400">-{fmt(outputs.taxOnItcInclusion2027)}</span>
          </li>
        </ul>
      </div>

      {/* Bottom Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-emerald-950/30 border border-emerald-800/60 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-white text-sm">Spring Cash Profit (Year 1)</h4>
            <p className="text-[11px] text-slate-400">Before Year-2 credit inclusion tax</p>
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400">
            {fmtSigned(outputs.profit2026)}
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-white text-sm">Final Net Profit (If Done Once)</h4>
            <p className="text-[11px] text-slate-400">All taxes paid ({outputs.equivalentGicReturn.toFixed(1)}% pre-tax GIC eq.)</p>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {fmtSigned(outputs.overallProfit)}
          </div>
        </div>
      </div>
    </div>
  );
}
