import React, { useState } from 'react';
import { FlowThroughOutputs } from '../calculator/types';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  FileWarning,
  Handshake,
  Pickaxe,
  Scale,
  ShieldAlert,
  UserCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface SkepticsGuideViewProps {
  outputs: FlowThroughOutputs;
  onGoToCalculator: () => void;
  onGoToClosing: () => void;
}

const fmt = (val: number) => `$${Math.round(val).toLocaleString()}`;

export const SkepticsGuideView: React.FC<SkepticsGuideViewProps> = ({
  outputs,
  onGoToCalculator,
  onGoToClosing,
}) => {
  const [openClause, setOpenClause] = useState<number>(0);

  const discountAmount = Math.round(outputs.purchaseAmount - outputs.liquidityProceeds);
  const discountPct =
    outputs.purchaseAmount > 0
      ? ((discountAmount / outputs.purchaseAmount) * 100).toFixed(1)
      : '33.3';
  const grossTaxIncentives = Math.round(
    outputs.federalCeeSavings +
      outputs.provincialCeeSavings +
      outputs.feeTaxBenefit +
      outputs.federalItc +
      outputs.provincialItc
  );

  const parties = [
    {
      role: '1. Ottawa & Province',
      headline: 'Subsidizes Domestic Exploration',
      money: `+${fmt(grossTaxIncentives)} gross credits/deductions`,
      why: 'Under Income Tax Act ss. 66(12.6) & 127(9), Canada lets resource companies renounce 100% of qualifying exploration spend (CEE) and pass through 15%–30% federal tax credits to domestic taxpayers instead of paying direct government grants.',
      icon: Building2,
      accent: 'text-[#0F766E]',
      border: 'border-[#E6E4DD]',
      pillBg: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    },
    {
      role: '2. Junior Exploration Co.',
      headline: 'Raises Capital With Less Dilution',
      money: `${fmt(outputs.purchaseAmount)} issued`,
      why: 'Early-stage drillers have zero revenue, so multi-million-dollar exploration deductions sit unused on their books. By flowing them through to high-tax-bracket earners, they issue shares at a premium rather than diluting shareholders at rock-bottom prices.',
      icon: Pickaxe,
      accent: 'text-[#B45309]',
      border: 'border-[#E6E4DD]',
      pillBg: 'bg-[#FAF9F6] text-[#141413] border-[#E6E4DD]',
    },
    {
      role: '3. Institutional Liquidity Buyer',
      headline: 'Gets Paid to Hold the Stock',
      money: `-${fmt(discountAmount)} (~${discountPct}%) discount`,
      why: 'Private placement shares carry a statutory 4-month securities hold. An institutional buyer or resource fund buys your shares on Day 1 at ~29%–33% below subscription price, absorbing 100% of the 4-month price risk in exchange for that built-in discount.',
      icon: Handshake,
      accent: 'text-[#1E293B]',
      border: 'border-[#E6E4DD]',
      pillBg: 'bg-[#FAF9F6] text-[#4B4A45] border-[#E6E4DD]',
    },
    {
      role: '4. Regulated Dealer (EMD)',
      headline: 'Structures, Complies & Clears',
      money: `-${fmt(outputs.feesPayable)} fees (CC)`,
      why: 'An Exempt Market Dealer handles issuer due diligence, NI 45-106 compliance, FINTRAC KYC/AML, escrow settlement, and institutional block placement—charging ~9.6%–10.2% (and disclosing any referral splits, often ~30% of net commission).',
      icon: Scale,
      accent: 'text-[#4B4A45]',
      border: 'border-[#E6E4DD]',
      pillBg: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
    },
    {
      role: '5. You (RSU Earner)',
      headline: 'Keep the Residual Tax Spread',
      money: `+${fmt(outputs.overallProfit)} net (post-Y2)`,
      why: `Your tax savings (${fmt(grossTaxIncentives)}) exceed the liquidity discount + fees + capital gains tax (${fmt(outputs.capitalGainsTaxPayable)}) + Year-2 credit inclusion (${fmt(outputs.taxOnItcInclusion2027)}). Nobody is giving free money—everyone is pricing a different asset.`,
      icon: UserCheck,
      accent: 'text-[#0F766E]',
      border: 'border-[#99F6E4]',
      pillBg: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    },
  ];

  const scaryClauses = [
    {
      title: 'The Yellow "WARNING! You could lose your entire investment" Box',
      citation: 'Form 45-106F9 (Risk Acknowledgement Form)',
      looksLike: 'Looks like you are wiring $100k into a penny mining stock that could go to $0 tomorrow.',
      reality:
        'Provincial securities regulators mandate this verbatim warning box on EVERY private placement sold under the Accredited Investor exemption. Legally, the form evaluates the underlying flow-through share on a standalone basis (before your separate pre-arranged liquidity sale agreement). If the institutional liquidity trade closes on schedule, you exit immediately at the pre-agreed price rather than holding the stock through the 4-month lockup.',
    },
    {
      title: '"Tax Shelter Identification Number: Pending" + CRA Non-Endorsement Text',
      citation: 'Income Tax Act s. 237.1 / Form T5001',
      looksLike: 'The word "Tax Shelter" + disclaimer saying CRA "does not confirm entitlement" sounds like an aggressive loophole about to get audited.',
      reality:
        'Under Canadian tax law, almost any syndicated investment where first-year deductions + losses equal or exceed the investor’s net cost MUST apply for a CRA Tax Shelter ID. That verbatim disclaimer is mandatory statutory wording stating that registering an ID is administrative (for CRA tracking), not an advance tax ruling. Paradoxically, having a Tax Shelter ID means the structure is transparently filed on the CRA’s radar—not hidden.',
    },
    {
      title: 'Disclosed Agency Agreement & Tax Indemnity Waiver',
      citation: 'Memorandum of Agreement (Agent / Principal)',
      looksLike: 'Why am I appointing the dealer as my "Agent" to buy and immediately sell shares—and signing a waiver saying the dealer gives no tax advice?',
      reality:
        'As a private-market Exempt Market Dealer (not a discount stock brokerage), the dealer acts as your disclosed agent so the shares can settle into the institutional block exit automatically without you manually opening a brokerage account or waiting on physical certificates. Securities firms are legally prohibited from acting as your personal CPA, so their contract requires you to rely on your own tax advisor.',
    },
    {
      title: 'Referral Arrangements & Affiliated Liquidity Fund Conflicts',
      citation: 'NI 31-103 Relationship Disclosure Document',
      looksLike: 'Why do they disclose paying 30% of net commission to a referrer or consulting for the institutional fund buying my shares?',
      reality:
        'Under Canadian Client Focused Reforms (NI 31-103), every regulated dealer MUST hand you a Relationship Disclosure Document flagging potential conflicts—such as a financial advisor receiving a ~30% commission split for introducing you, or a sister fund acting as liquidity buyer. Scams hide fees and conflicts in silence; regulated EMDs are forced to put every conflict in writing and get your signature.',
    },
  ];

  const realRisks = [
    {
      title: '1. Issuer Exploration Spend / CRA Disallowance Risk',
      severity: 'Low–Moderate',
      desc: 'Your tax deductions legally depend on the junior mining company actually spending 100% of your subscription dollars on eligible Canadian Exploration Expenses within 24 months. If an issuer misclassifies expenses or fails to spend the money, CRA can reassess and disallow part of your deduction. Subscription agreements include an issuer indemnity, but collecting from a cash-strapped junior miner isn’t guaranteed.',
    },
    {
      title: '2. 2024 Bill C-69 Alternative Minimum Tax (AMT)',
      severity: 'Predictable (Model Beforehand)',
      desc: 'Canada’s 2024 AMT overhaul increased the minimum tax rate to 20.5% and restricted credit/deduction usage. If you oversize your flow-through purchase—or stack large capital gains / option exercises in the same tax year—you trigger extra Year-1 AMT. It is recoverable over the next 7 years against regular tax, but creates a real Year-1 cash-flow surprise if ignored.',
    },
    {
      title: '3. Year-2 Federal Credit Income Inclusion Surprise',
      severity: 'Certain (Budget For It)',
      desc: 'Claiming the 15% METC or 30% CMETC reduces your tax dollar-for-dollar in Year 1, but CRA requires you to add that credit back into taxable income in Year 2 (payable April of Year 3). Always evaluate the "Final Net Profit (If Done Once)" metric—not just the flashy Year-1 cash number.',
    },
    {
      title: '4. Leverage & Funding Cutoff Risk',
      severity: 'Avoidable',
      desc: 'Dealers expressly warn against borrowing money (HELOC / margin) to fund tranches because loan principal and interest remain due regardless of CRA refund timing. Also, missing the strict 3–4 business day pre-close wire cutoff can push your cash out of an offering or delay reconciliation.',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Calm Editorial Header */}
      <div className="bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-card">
        <div className="space-y-2 max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
            Skeptic&apos;s Breakdown
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#141413] tracking-tight">
            Why Does This Look Sketchy—And Where Does the Return Actually Come From?
          </h2>
          <p className="text-sm text-[#4B4A45] leading-relaxed">
            Any high-earning engineer seeing a 25%–60% tax return immediately asks:{' '}
            <em className="text-[#141413] font-medium">&ldquo;If there&apos;s no free lunch in finance, who is on the other side of this trade?&rdquo;</em>{' '}
            Below is the exact dollar split using your live scenario (<span className="tabular-nums font-semibold text-[#141413]">{fmt(outputs.initialCapitalCommitted)}</span> initial wire), plus why the DocuSign legal packet reads the way it does.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToCalculator}
          className="self-start md:self-center shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-xs font-semibold text-white transition-colors shadow-xs"
        >
          <span>Back to Calculator</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Section 1: Follow the Money Live Economics */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
            1. Follow the Money (Live Numbers From Your Scenario)
          </h3>
          <span className="text-xs text-[#6F6D66] tabular-nums font-medium">
            Cumulative Shares: <strong className="text-[#141413]">{fmt(outputs.purchaseAmount)}</strong> · Sale Proceeds:{' '}
            <strong className="text-[#141413]">{fmt(outputs.liquidityProceeds)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {parties.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className={`bg-white border ${p.border} rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-card`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wider leading-tight ${p.accent}`}>
                      {p.role}
                    </span>
                    <Icon className={`w-4 h-4 ${p.accent} shrink-0`} />
                  </div>
                  <h4 className="text-sm font-bold text-[#141413] leading-snug">{p.headline}</h4>
                  <div className={`text-xs tabular-nums font-bold px-2.5 py-1.5 rounded-lg border ${p.pillBg}`}>
                    {p.money}
                  </div>
                  <p className="text-xs text-[#4B4A45] leading-relaxed">{p.why}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: Scary DocuSign Clause Decoder */}
      <div className="bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-7 space-y-5 shadow-card">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#B45309] font-bold text-xs uppercase tracking-wider">
            <FileWarning className="w-4 h-4" />
            <span>2. Why the Paperwork Looks Like a Scam (DocuSign Decoder)</span>
          </div>
          <p className="text-xs sm:text-sm text-[#4B4A45]">
            If you ever review a standard 30+ page Canadian flow-through subscription packet, you will encounter these 4 alarming disclosures. Click each to see what it legally means:
          </p>
        </div>

        <div className="divide-y divide-[#E6E4DD]">
          {scaryClauses.map((c, idx) => {
            const isOpen = openClause === idx;
            return (
              <div key={idx} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenClause(isOpen ? -1 : idx)}
                  className="w-full text-left flex items-center justify-between gap-3 group"
                >
                  <div>
                    <div className="text-sm font-bold text-[#141413] group-hover:text-[#0F766E] transition-colors">
                      {c.title}
                    </div>
                    <div className="text-xs font-mono text-[#6F6D66] mt-0.5">{c.citation}</div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#6F6D66] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#6F6D66] shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs animate-in fade-in duration-200">
                    <div className="bg-[#FFF1F2] border border-[#FECDD3] rounded-2xl p-4 space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#BE123C] block">
                        Why It Looks Sketchy
                      </span>
                      <p className="text-[#4B4A45] leading-relaxed">{c.looksLike}</p>
                    </div>
                    <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4 space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E] block">
                        Legal Reality
                      </span>
                      <p className="text-[#115E59] leading-relaxed">{c.reality}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: The 4 Real Risks (No BS) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B4A45] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B45309]" />
            <span>3. The 4 Real Risks That Actually Exist</span>
          </h3>
          <button
            type="button"
            onClick={onGoToClosing}
            className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] inline-flex items-center gap-1"
          >
            <span>See Eligibility &amp; Closing Mechanics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {realRisks.map((r, idx) => (
            <div key={idx} className="bg-white border border-[#E6E4DD] rounded-2xl p-5 space-y-2.5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#141413] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>{r.title}</span>
                </h4>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E6E4DD] text-[#4B4A45] shrink-0">
                  {r.severity}
                </span>
              </div>
              <p className="text-xs text-[#4B4A45] leading-relaxed">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
