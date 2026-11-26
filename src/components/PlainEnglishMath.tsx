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
    <div className="space-y-4 text-[#4B4A45] text-sm">
      {reInv && (
        <div className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-3 shadow-xs">
          <h4 className="font-display font-bold text-[#141413] text-base flex items-center gap-2">
            <Repeat className="w-4 h-4 text-[#1E293B]" />
            Monthly Reinvestment Breakdown ({reInv.totalRounds} Tranches)
          </h4>
          <p className="text-xs text-[#6F6D66]">
            Initial Month-1 wire of <strong className="text-[#141413] tabular-nums">{fmt(reInv.initialCashInjected)}</strong> rolled across {reInv.totalRounds} monthly tranches:
          </p>
          <ul className="space-y-2 border-l-2 border-[#E6E4DD] pl-4 ml-1">
            {reInv.rounds.map((r) => (
              <li key={r.roundNumber} className="flex justify-between gap-2 text-xs">
                <span className="text-[#6F6D66]">
                  {r.monthLabel} (Sale: {fmt(r.grossLiquidityProceeds)}, Fees: {fmt(r.feesPayable)})
                </span>
                <span className="tabular-nums font-semibold text-[#141413] shrink-0">
                  {fmt(r.purchaseAmount)} purchased
                </span>
              </li>
            ))}
            <li className="flex justify-between border-t border-[#E6E4DD] pt-2.5 font-semibold text-xs text-[#141413]">
              <span>Total Cumulative Flow-Through Shares Purchased (<span className="font-mono">AA</span>)</span>
              <span className="tabular-nums text-[#0F766E]">{fmt(reInv.totalCumulativePurchase)}</span>
            </li>
          </ul>
        </div>
      )}

      {/* 1. Deductions & Credits */}
      <div className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-3 shadow-xs">
        <h4 className="font-display font-bold text-[#141413] text-base flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
          1. Tax Deductions &amp; Credits Earned
        </h4>
        <p className="text-xs text-[#6F6D66] leading-relaxed">
          Based on <strong className="text-[#141413] tabular-nums">{fmt(outputs.purchaseAmount)}</strong> of flow-through share purchases (<span className="font-mono text-[#4B4A45]">T1229</span>) plus <strong className="text-[#141413] tabular-nums">{fmt(outputs.feesPayable)}</strong> in deductible fees (<span className="font-mono text-[#4B4A45]">Line 22100</span>):
        </p>
        <ul className="space-y-2 border-l-2 border-[#E6E4DD] pl-4 ml-1 text-xs">
          <li className="flex justify-between">
            <span>Federal CEE Deduction Savings</span>
            <span className="tabular-nums font-medium text-[#141413]">+{fmt(outputs.federalCeeSavings)}</span>
          </li>
          <li className="flex justify-between">
            <span>Provincial CEE Deduction Savings</span>
            <span className="tabular-nums font-medium text-[#141413]">+{fmt(outputs.provincialCeeSavings)}</span>
          </li>
          <li className="flex justify-between">
            <span>Deductible Dealer &amp; Legal Fee Benefit (<span className="font-mono">Line 22100</span>)</span>
            <span className="tabular-nums font-medium text-[#141413]">+{fmt(outputs.feeTaxBenefit)}</span>
          </li>
          <li className="flex justify-between">
            <span>Federal Mineral Tax Credit (<span className="font-mono">T2038</span>)</span>
            <span className="tabular-nums font-semibold text-[#0F766E]">+{fmt(outputs.federalItc)}</span>
          </li>
          {outputs.provincialItc > 0 && (
            <li className="flex justify-between">
              <span>Provincial Mineral Tax Credit</span>
              <span className="tabular-nums font-semibold text-[#0F766E]">+{fmt(outputs.provincialItc)}</span>
            </li>
          )}
          <li className="flex justify-between border-t border-[#E6E4DD] pt-2.5 font-semibold text-[#141413]">
            <span>Total Gross Tax Deductions &amp; Credits</span>
            <span className="tabular-nums text-[#0F766E]">+{fmt(grossTaxCreditsAndDeductions)}</span>
          </li>
        </ul>
      </div>

      {hasCarryBack && (
        <div className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-3 shadow-xs">
          <h4 className="font-display font-bold text-[#141413] text-base flex items-center gap-2">
            <History className="w-4 h-4 text-[#1E293B]" />
            Retroactive 3-Year Carry-Back
          </h4>
          <p className="text-xs text-[#6F6D66]">
            Excess Non-Capital Losses and unused Investment Tax Credits carried back against prior years&apos; taxes:
          </p>
          <ul className="space-y-2 border-l-2 border-[#E6E4DD] pl-4 ml-1 text-xs">
            <li className="flex justify-between">
              <span>Excess Deductions (Non-Capital Loss) Carried Back</span>
              <span className="tabular-nums font-medium text-[#141413]">{fmt(carryBackDetails!.ceeCarriedBack)}</span>
            </li>
            <li className="flex justify-between">
              <span>Unused Tax Credits Carried Back</span>
              <span className="tabular-nums font-medium text-[#141413]">{fmt(carryBackDetails!.itcCarriedBack)}</span>
            </li>
            <li className="flex justify-between border-t border-[#E6E4DD] pt-2.5 font-semibold text-[#141413]">
              <span>Total Retroactive CRA Refund</span>
              <span className="tabular-nums text-[#0F766E]">+{fmt(carryBackDetails!.totalRetroactiveRefund)}</span>
            </li>
          </ul>
        </div>
      )}

      {/* 2. Liquidity Sale & Net Cash Float */}
      <div className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-3 shadow-xs">
        <h4 className="font-display font-bold text-[#141413] text-base flex items-center gap-2">
          <ChevronRight className="w-4 h-4 text-[#1E293B]" />
          2. Liquidity Exit &amp; Net Cash Outlay
        </h4>
        <ul className="space-y-2 border-l-2 border-[#E6E4DD] pl-4 ml-1 text-xs">
          <li className="flex justify-between">
            <span>Initial Capital Wired (Month 1)</span>
            <span className="tabular-nums font-medium text-[#141413]">-{fmt(outputs.initialCapitalCommitted)}</span>
          </li>
          <li className="flex justify-between">
            <span>Gross Liquidity Sale Proceeds (<span className="font-mono">BB</span>)</span>
            <span className="tabular-nums font-medium text-[#141413]">+{fmt(outputs.liquidityProceeds)}</span>
          </li>
          {reInv && (
            <li className="flex justify-between text-[#4B4A45]">
              <span>Less: Proceeds Reinvested in Subsequent Months</span>
              <span className="tabular-nums">-{fmt(outputs.purchaseAmount - outputs.initialCapitalCommitted)}</span>
            </li>
          )}
          <li className="flex justify-between text-[#BE123C]">
            <span>Less: Dealer, Legal &amp; Banking Fees (<span className="font-mono">CC</span>)</span>
            <span className="tabular-nums">-{fmt(outputs.feesPayable)}</span>
          </li>
          <li className="flex justify-between border-t border-[#E6E4DD] pt-2.5 font-semibold text-[#141413]">
            <span>Net Out-of-Pocket Winter Float</span>
            <span className="tabular-nums text-[#B45309]">-{fmt(outputs.netCashOutlay)}</span>
          </li>
        </ul>
      </div>

      {/* 3. Capital Gains, AMT & Year 2 Reconciliation */}
      <div className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-3 shadow-xs">
        <h4 className="font-display font-bold text-[#141413] text-base flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B45309]" />
          3. Capital Gains ($0 Cost Base), 2024 AMT &amp; Year-2 Inclusion
        </h4>
        <p className="text-xs text-[#6F6D66] leading-relaxed">
          Because the Adjusted Cost Base (ACB) of flow-through shares is $0, the full liquidity sale (<span className="tabular-nums font-medium text-[#141413]">{fmt(outputs.liquidityProceeds)}</span>) is reported on <span className="font-mono text-[#4B4A45]">Schedule 3</span> as a capital gain (50% taxable). Federal ITCs claimed in Year 1 are also added back to income in Year 2.
        </p>
        <ul className="space-y-2 border-l-2 border-[#E6E4DD] pl-4 ml-1 text-xs">
          <li className="flex justify-between">
            <span>Capital Gains Tax Payable (<span className="font-mono">Schedule 3</span>)</span>
            <span className="tabular-nums font-medium text-[#BE123C]">-{fmt(outputs.capitalGainsTaxPayable)}</span>
          </li>
          <li className="flex justify-between font-semibold text-[#141413]">
            <span>Net Year-1 Tax Savings (After Cap Gains Tax)</span>
            <span className="tabular-nums text-[#0F766E]">+{fmt(outputs.netTaxSavings2026)}</span>
          </li>
          <li className="flex justify-between">
            <span>2024 Bill C-69 AMT Impact (<span className="font-mono">T691</span>)</span>
            {amt.isAmtTriggered ? (
              <span className="tabular-nums font-semibold text-[#B45309]">
                -{fmt(amt.additionalAmtPayable)} additional AMT (7-yr carryforward)
              </span>
            ) : (
              <span className="tabular-nums font-semibold text-[#0F766E]">
                $0 ({fmt(amt.headroomBeforeAmt)} tax headroom)
              </span>
            )}
          </li>
          <li className="flex justify-between pt-2.5 border-t border-[#E6E4DD]">
            <span>Less: Year-2 Tax on Federal Credit Income Inclusion</span>
            <span className="tabular-nums font-medium text-[#BE123C]">-{fmt(outputs.taxOnItcInclusion2027)}</span>
          </li>
        </ul>
      </div>

      {/* Bottom Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <h4 className="font-display font-bold text-[#141413] text-sm">Spring Cash Profit (Year 1)</h4>
            <p className="text-xs text-[#4B4A45]">Before Year-2 credit inclusion tax</p>
          </div>
          <div className="text-xl font-bold tabular-nums text-[#0F766E]">
            {fmtSigned(outputs.profit2026)}
          </div>
        </div>

        <div className="bg-white border border-[#E6E4DD] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <h4 className="font-display font-bold text-[#141413] text-sm">Final Net Profit (If Done Once)</h4>
            <p className="text-xs text-[#6F6D66]">All taxes paid ({outputs.equivalentGicReturn.toFixed(1)}% pre-tax GIC eq.)</p>
          </div>
          <div className="text-xl font-bold tabular-nums text-[#141413]">
            {fmtSigned(outputs.overallProfit)}
          </div>
        </div>
      </div>
    </div>
  );
}
