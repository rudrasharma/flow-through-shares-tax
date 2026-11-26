import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, ClipboardCheck, FileText, ShieldCheck, Building, CalendarClock } from 'lucide-react';

export const ClosingWalkthroughView: React.FC = () => {
  const [checks, setChecks] = useState({
    soloIncome200k: true,
    spouseIncome300k: false,
    financialAssets1m: false,
    netAssets5m: false,
  });

  const [preflight, setPreflight] = useState<Record<string, boolean>>({
    rrspMaxed: false,
    accreditedVerified: false,
    cashInPersonalChequing: false,
    kycDocsReady: false,
    cpaReviewedAmt: false,
    beforeDec31: false,
  });

  const preflightItems = [
    {
      key: 'rrspMaxed',
      title: 'RRSP room maxed out first',
      sub: 'RRSP gives a 100% write-off with zero dealer fees or liquidity discount — usually fill RRSP before considering flow-through.',
    },
    {
      key: 'accreditedVerified',
      title: 'Accredited Investor status confirmed',
      sub: 'Meet $200k solo / $300k joint income (2 prior years + current) or $1M+ liquid financial assets.',
    },
    {
      key: 'cashInPersonalChequing',
      title: 'Liquid cash in a personal chequing account (~2-week buffer)',
      sub: 'Selling vested RSUs takes T+1 settlement + 2–3 days to move to personal chequing, plus wires are due 3–4 business days before closing.',
    },
    {
      key: 'kycDocsReady',
      title: 'Onboarding docs ready (void cheque, SIN, 2 original PDFs, Trusted Contact)',
      sub: 'FINTRAC requires original electronic documents (e.g., bank statement PDF + utility/NOA), not scanned photocopies.',
    },
    {
      key: 'cpaReviewedAmt',
      title: '2024 Bill C-69 AMT & other capital gains checked with CPA',
      sub: 'Especially critical if you also realized capital gains from selling appreciated RSUs or stock options this year.',
    },
    {
      key: 'beforeDec31',
      title: 'Targeted closing strictly BEFORE December 31',
      sub: 'Unlike RRSPs (March 1 deadline), flow-through shares must close inside the calendar year (most Q4 deals fill by mid-December).',
    },
  ];

  const preflightDoneCount = Object.values(preflight).filter(Boolean).length;

  const qualifiesAccredited =
    checks.soloIncome200k || checks.spouseIncome300k || checks.financialAssets1m || checks.netAssets5m;

  const closingSteps = [
    {
      step: 'Step 1',
      timing: 'Before Sharing Any Info',
      title: 'Verify Dealer Registration & OBSI Coverage',
      detail:
        'Look up the Exempt Market Dealer (EMD) firm and dealing representative on Canada’s official registry (aretheyregistered.ca). Confirm they are registered in your province and participate in OBSI (Ombudsman for Banking Services and Investments) for dispute resolution.',
    },
    {
      step: 'Step 2',
      timing: 'Onboarding (DocuSign)',
      title: 'KYC, FINTRAC AML & Trusted Contact Person',
      detail:
        'Regulated EMDs are legally required gatekeepers. Expect to provide your SIN (needed for CRA T101 slips), physical home address (no PO boxes), 2 independent original PDF/electronic verification records (per FINTRAC rules — photocopies aren’t accepted), a void cheque, your CPA’s contact details, and a Trusted Contact Person (mandatory NI 31-103 anti-exploitation safeguard).',
    },
    {
      step: 'Step 3',
      timing: '3–4 Business Days Pre-Close',
      title: 'Exact-to-the-Penny Wire Funding ("In Trust")',
      detail:
        'Because share counts are whole integers (e.g., 4,052 shares × $4.94 = $20,009.18), your wire, certified cheque, or bank draft must match to the penny and be made payable to “[Registered EMD] Inc. In Trust” with your full legal name in the memo. Auto-debit is not used.',
    },
    {
      step: 'Step 4',
      timing: 'Closing Day → +3–5 Bus. Days',
      title: 'Verbal Void-Cheque Check & Liquidity Cash-Back',
      detail:
        'On closing day, the shares are issued and immediately tendered to the institutional buyer. Prior to releasing return proceeds, compliance staff verbally confirm your void-cheque bank digits with you. Net cash arrives 3–5 business days after closing (unless held in trust for a next-month rollover tranche)—meaning full capital is out ~6–9 business days.',
    },
    {
      step: 'Step 5',
      timing: 'By March 31 Next Year',
      title: 'Official T101 Resource Slip & Tax Shelter ID',
      detail:
        'The mining company issues your official T101 (Statement of Resource Expenses) showing your renounced CEE deductions, METC/CMETC eligibility, and finalized CRA Tax Shelter Identification Number. Note that the package typically includes a T101 authorization so the dealer can verify your slip arrives on time.',
    },
    {
      step: 'Step 6',
      timing: 'April Tax Return (+ Year 2)',
      title: 'File Personal T1 Return & Reconcile Year 2 Inclusion',
      detail:
        'You (or your CPA) report both the deductions/credits and the immediate $0-ACB capital gain on your personal T1 return, triggering your April refund. In Year 2, remember to report the Year-1 federal tax credit back into taxable income (unless sheltered with a new tranche).',
    },
  ];

  const craForms = [
    {
      form: 'T101 Slip',
      purpose: 'Statement of Resource Expenses',
      whatToEnter: 'Issued by the mining company by Mar 31; proves CEE amount, CMETC/METC rate, and Tax Shelter ID.',
    },
    {
      form: 'Form T1229',
      purpose: 'Statement of Resource Expenses & Depletion',
      whatToEnter: 'Claims your 100% Canadian Exploration Expense (CEE) deduction against Year-1 income.',
    },
    {
      form: 'Form T2038(IND)',
      purpose: 'Investment Tax Credit (Individuals)',
      whatToEnter: 'Claims the 30% CMETC or 15% METC credit (and handles any 3-year carry-back if deductions exceed Y1 tax).',
    },
    {
      form: 'Form T5004',
      purpose: 'Claim for Tax Shelter Loss or Deduction',
      whatToEnter: 'Mandatory CRA tracking form recording the official Tax Shelter Identification Number.',
    },
    {
      form: 'Schedule 3',
      purpose: 'Capital Gains (or Losses)',
      whatToEnter: 'Reports the immediate share sale: Proceeds = Sale Price (BB), Adjusted Cost Base (ACB) = $0, 50% taxable.',
    },
    {
      form: 'Line 22100',
      purpose: 'Carrying Charges & Interest Expenses',
      whatToEnter: 'Deducts eligible dealer, legal, and transaction fees (CC) on your T1 return.',
    },
    {
      form: 'Form T691',
      purpose: 'Alternative Minimum Tax (AMT)',
      whatToEnter: 'Checks 2024 Bill C-69 minimum tax and tracks any 7-year AMT carry-forward credit if triggered.',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Section 1: Accredited Investor Eligibility Checker */}
      <div className="bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-7 space-y-6 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E6E4DD] pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              NI 45-106 Eligibility Check
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#141413]">
              Do You Qualify as an &ldquo;Accredited Investor&rdquo; (Tech / RSU Edition)?
            </h2>
            <p className="text-xs sm:text-sm text-[#4B4A45]">
              Private-placement flow-through shares are restricted to Accredited Investors in Canada. Check any statement below that applies to you:
            </p>
          </div>

          <div
            className={`px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 shrink-0 ${
              qualifiesAccredited
                ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
            }`}
          >
            {qualifiesAccredited ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                <span>Meets Accredited Investor Criteria</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-[#B45309]" />
                <span>Does Not Meet Standard Criteria</span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          {[
            {
              key: 'soloIncome200k' as const,
              title: 'Individual Pre-Tax Income > $200,000',
              sub: 'Exceeded $200k in each of the last 2 calendar years AND expected this year (includes base, bonus & vested RSUs on your T4).',
            },
            {
              key: 'spouseIncome300k' as const,
              title: 'Combined Spousal Pre-Tax Income > $300,000',
              sub: 'Combined household income exceeded $300k in each of the last 2 calendar years AND expected this year.',
            },
            {
              key: 'financialAssets1m' as const,
              title: 'Financial Assets > $1,000,000 (Excl. Home Equity)',
              sub: 'Cash, ETFs, brokerage accounts, vested RSUs, RRSP/TFSA minus related investment debt. Do NOT count primary residence or real estate.',
            },
            {
              key: 'netAssets5m' as const,
              title: 'Total Household Net Assets > $5,000,000',
              sub: 'Total household assets (including real estate) minus total liabilities ≥ $5,000,000.',
            },
          ].map((item) => {
            const checked = checks[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setChecks({ ...checks, [item.key]: !checked })}
                className={`text-left p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                  checked
                    ? 'bg-[#F0FDFA] border-[#99F6E4]'
                    : 'bg-[#FAF9F6] border-[#E6E4DD] hover:border-[#B9B5A8]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 text-xs ${
                    checked
                      ? 'bg-[#0F766E] border-[#0F766E] text-white font-bold'
                      : 'bg-white border-[#D5D2C8] text-transparent'
                  }`}
                >
                  ✓
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-[#141413]">{item.title}</div>
                  <p className="text-xs text-[#4B4A45] leading-relaxed">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Public Tech Insider Clarification */}
        <div className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#4B4A45]">
          <Building className="w-4 h-4 text-[#1E293B] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#141413]">Note on the &ldquo;Public Company Insider&rdquo; KYC Question:</strong>{' '}
            Working as a software engineer or manager with RSUs at a publicly traded tech company does <strong>not</strong> make you a corporate officer, director, or 10%+ voting shareholder on Schedule B—unless you hold an actual executive officer/board role at a public issuer (or specifically own shares in the junior mining issuer). However, still check your employer&apos;s personal trading / pre-clearance policy if unsure.
          </p>
        </div>
      </div>

      {/* Section 2: Pre-Flight Readiness Checklist */}
      <div className="bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-7 space-y-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E4DD] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B45309]">
              <CalendarClock className="w-4 h-4" />
              <span>Pre-Flight Readiness Checklist</span>
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#141413]">
              What a First-Time T4 Employee Needs Ready Before Participating
            </h3>
          </div>
          <span className="self-start sm:self-center text-xs tabular-nums font-bold px-3.5 py-1.5 rounded-full bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E]">
            {preflightDoneCount} / {preflightItems.length} Ready
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {preflightItems.map((item) => {
            const done = !!preflight[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setPreflight((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                className={`text-left p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                  done
                    ? 'bg-[#F0FDFA] border-[#99F6E4]'
                    : 'bg-[#FAF9F6] border-[#E6E4DD] hover:border-[#B9B5A8]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 text-xs ${
                    done
                      ? 'bg-[#0F766E] border-[#0F766E] text-white font-bold'
                      : 'bg-white border-[#D5D2C8] text-transparent'
                  }`}
                >
                  ✓
                </div>
                <div className="space-y-1">
                  <div className={`font-bold ${done ? 'text-[#0F766E]' : 'text-[#141413]'}`}>{item.title}</div>
                  <p className="text-xs text-[#4B4A45] leading-relaxed">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 3: End-to-End Closing Timeline */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4B4A45]">
          <ClipboardCheck className="w-4 h-4 text-[#0F766E]" />
          <span>Real-World Closing &amp; Funding Sequence</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {closingSteps.map((s) => (
            <div
              key={s.step}
              className="bg-white border border-[#E6E4DD] rounded-2xl p-5 flex flex-col justify-between space-y-3 shadow-card"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 rounded-full border border-[#99F6E4]">
                    {s.step}
                  </span>
                  <span className="text-[#6F6D66] font-medium">{s.timing}</span>
                </div>
                <h3 className="text-sm font-bold text-[#141413]">{s.title}</h3>
                <p className="text-xs text-[#4B4A45] leading-relaxed">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 4: CRA Tax Filing Cheat Sheet */}
      <div className="bg-white border border-[#E6E4DD] rounded-3xl overflow-hidden shadow-card">
        <div className="px-6 py-4 bg-[#FAF9F6] border-b border-[#E6E4DD] flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0F766E]" />
            <h3 className="text-sm font-bold text-[#141413]">April CRA Tax Filing Cheat Sheet (Hand This to Your CPA)</h3>
          </div>
          <span className="text-xs text-[#6F6D66] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
            All standard CRA / T1 forms
          </span>
        </div>

        <div className="divide-y divide-[#E6E4DD] text-xs">
          {craForms.map((f) => (
            <div
              key={f.form}
              className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center hover:bg-[#FAF9F6] transition-colors"
            >
              <div className="sm:col-span-3 font-mono font-bold text-[#0F766E]">{f.form}</div>
              <div className="sm:col-span-3 font-semibold text-[#141413]">{f.purpose}</div>
              <div className="sm:col-span-6 text-[#4B4A45] leading-relaxed">{f.whatToEnter}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
