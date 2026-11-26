import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Search, HelpCircle } from 'lucide-react';

type FaqCategory = 'All' | 'Wire & Funding' | 'Tech & RSUs' | 'Paperwork & Risks' | 'Tax & Filing';

interface FaqItem {
  category: Exclude<FaqCategory, 'All'>;
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  // All 7 real operational Wire & Funding FAQs (anonymized)
  {
    category: 'Wire & Funding',
    q: 'Do I have to do a wire transfer, or can the dealer pull funds automatically?',
    a: 'Regulated exempt market dealers generally cannot auto-debit your bank account. Accepted funding methods are typically: (1) a bank wire transfer, (2) a bank draft or certified cheque couriered to the dealer or deposited at their clearing bank, or (3) an account-to-account transfer if you bank at the same institution.',
  },
  {
    category: 'Wire & Funding',
    q: 'What beneficiary name goes on the wire transfer?',
    a: 'Funds are wired to a segregated trust account—typically "[Registered EMD] Inc. In Trust" (or an abbreviated equivalent if your bank’s payee field has a character limit). Never wire investment funds to an individual salesperson’s personal account.',
  },
  {
    category: 'Wire & Funding',
    q: 'Why do I have to wire an odd number exact to the penny (e.g., $20,009.18)?',
    a: 'Share quantities must be whole integers (for instance, 4,052 shares × $4.94 = $20,009.18). Sending the exact penny amount shown on page 1 of your subscription summary ensures rapid trust-account reconciliation prior to closing.',
  },
  {
    category: 'Wire & Funding',
    q: 'Should I include my name in the transfer memo?',
    a: 'Yes—always include your full legal name in the wire additional-information / memo field regardless of payment method (wire, draft, or transfer) so the operations team can match the deposit directly to your signed subscription agreement.',
  },
  {
    category: 'Wire & Funding',
    q: 'If my spouse and I are both participating, can we send one combined wire?',
    a: 'While separate wires per subscriber are strongly preferred, dealers may accept one combined transfer if you notify them in advance and explicitly include BOTH legal names and the exact penny total covering both subscriptions.',
  },
  {
    category: 'Wire & Funding',
    q: 'Can I send funds from a corporate or brokerage account for a personal purchase?',
    a: 'Sometimes acceptable for incoming funding if you notify the dealer beforehand for reconciliation. However, for a personal purchase, return liquidity proceeds MUST be wired back to a personal bank account in your own name (matching your void cheque)—never to a corporate account.',
  },
  {
    category: 'Wire & Funding',
    q: 'How strict are the funding deadlines, and how long is my money actually out?',
    a: 'Funding cutoffs are strict because the whole tranche closes simultaneously with the issuer and institutional liquidity buyer. Funds are typically required 3–4 business days BEFORE closing, and proceeds return 3–5 business days AFTER closing (following verbal void-cheque confirmation)—roughly 6–9 business days total.',
  },

  // Tech & RSU Questions
  {
    category: 'Tech & RSUs',
    q: 'My employer already does sell-to-cover (~50% tax withheld) on RSU vests. How does this help?',
    a: 'When RSUs vest, your employer reports the full value as T4 employment income and withholds tax at source via sell-to-cover. Because a flow-through tranche lowers your net taxable income and adds a 15%–30% tax credit on April’s T1 return, the CRA sends you a cash refund cheque returning the excess tax already withheld.',
  },
  {
    category: 'Tech & RSUs',
    q: 'Should I max out my RRSP and TFSA before looking at flow-through shares?',
    a: 'Almost always yes. Your RRSP gives you a 100% tax deduction with zero dealer fees, zero 29%–33% liquidity discount, and zero issuer compliance risk. Flow-through shares are generally only considered for high T4/RSU earners once registered room is already maxed out.',
  },
  {
    category: 'Tech & RSUs',
    q: 'Can I fund the purchase by selling freshly vested RSUs?',
    a: 'Yes—that is one of the cleanest funding sources. Selling shares immediately on vest day generates ~$0 additional capital gain because your Adjusted Cost Base (ACB) equals the fair market value at vest.',
  },
  {
    category: 'Tech & RSUs',
    q: 'Does holding tech RSUs make me a "Public Company Insider" on the subscription form?',
    a: 'Usually no. Securities Schedule B forms ask whether you (or a household family member) are a formal officer, director, or 10%+ voting shareholder of any public issuer (or hold securities of the mining issuer). Standard engineering/management RSU grants don’t trigger this—though you should verify your employer’s personal trading policy.',
  },
  {
    category: 'Tech & RSUs',
    q: 'Should I buy flow-through shares personally or inside a corporation?',
    a: 'If you have high personal T4/RSU income, buying personally is dramatically better because only individuals qualify for the 15% METC / 30% CMETC federal tax credits (corporations get the CEE deduction only).',
  },

  // Paperwork & Risks
  {
    category: 'Paperwork & Risks',
    q: 'Does having a "Tax Shelter ID" mean I am going to get audited?',
    a: 'Under ITA s. 237.1, any syndicated structure where first-year tax benefits exceed net cost must register for a CRA Tax Shelter Identification Number. Having an ID does not mean it is illegal—it means the deal is transparently registered and tracked by the CRA (entered via Form T5004).',
  },
  {
    category: 'Paperwork & Risks',
    q: 'Why does the DocuSign include a yellow warning saying I could lose 100% of my money?',
    a: 'Provincial securities commissions require Form 45-106F9 on all accredited private placements, assessing the mining shares on a standalone basis. Even though a separate liquidity contract sells the shares at closing, regulators still mandate the statutory warning.',
  },
  {
    category: 'Paperwork & Risks',
    q: 'What does "Issuer Indemnification Risk" mean?',
    a: 'Your tax deductions require the junior miner to spend 100% of your capital on qualifying exploration expenses on schedule. If the miner misuses funds and the CRA reassesses investors, the miner contractually promises to indemnify you—but collecting cash from an insolvent explorer isn’t guaranteed.',
  },

  // Tax & Filing
  {
    category: 'Tax & Filing',
    q: 'How does Monthly Reinvestment ("Hold & Reinvest Next Month") multiply deductions?',
    a: 'Instead of wiring your ~67% liquidity cash-back to your bank account 5 days after Month 1 closing, the dealer holds those funds in trust and subscribes you into Month 2’s offering. A single $20,000 initial wire rolled once buys ~$33,333 in total share write-offs (just watch the 2024 AMT threshold).',
  },
  {
    category: 'Tax & Filing',
    q: 'How does the 3-Year Carry-Back optimization work?',
    a: 'Deductions (CEE) cannot be carried back directly—unless they exceed current-year income to create a Non-Capital Loss, which carries back 3 years. Unused Investment Tax Credits (15% METC / 30% CMETC) CAN be carried back directly up to 3 years against prior taxes paid.',
  },
  {
    category: 'Tax & Filing',
    q: 'What is the difference between "Pure Investment" and "Charity Flow-Through"?',
    a: 'In a Pure Investment structure (modeled in this calculator), the shares are sold to a liquidity buyer and you pocket cash back. In a Charity Flow-Through structure, you donate the shares to a registered charity instead of selling them directly—stacking a charitable donation tax credit to cut the net out-of-pocket cost of a major gift.',
  },
];

const CATEGORIES: FaqCategory[] = ['All', 'Wire & Funding', 'Tech & RSUs', 'Paperwork & Risks', 'Tax & Filing'];

export const ComprehensiveFaqView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const qLower = search.trim().toLowerCase();
      const matchesText =
        !qLower ||
        item.q.toLowerCase().includes(qLower) ||
        item.a.toLowerCase().includes(qLower);
      return matchesCat && matchesText;
    });
  }, [search, selectedCategory]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-7 space-y-5 shadow-card">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#0F766E] text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-4 h-4" />
            <span>Complete Reference FAQ</span>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[#141413] tracking-tight">
            Wire Logistics, RSU Withholdings, Paperwork &amp; CRA Rules
          </h2>
          <p className="text-xs sm:text-sm text-[#4B4A45]">
            Every real question first-time participants ask—including exact wire transfer &amp; bank draft rules from real closing packages.
          </p>
        </div>

        {/* Search + Category Filter Pills */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C897F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions (e.g., wire, RSU, Tax Shelter ID, AMT, rollover, void cheque)..."
              className="w-full bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#1E293B] focus:bg-white rounded-xl py-2.5 pl-10 pr-4 text-sm text-[#141413] placeholder:text-[#8C897F] outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setOpenIndex(0);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  selectedCategory === cat
                    ? 'bg-[#1E293B] border-[#1E293B] text-white'
                    : 'bg-[#FAF9F6] border-[#E6E4DD] text-[#4B4A45] hover:text-[#141413] hover:border-[#B9B5A8]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Accordion List */}
      <div className="bg-white border border-[#E6E4DD] rounded-3xl divide-y divide-[#E6E4DD] px-6 shadow-card">
        {filteredFaqs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#6F6D66]">
            No matching questions found for &ldquo;{search}&rdquo;.
          </div>
        ) : (
          filteredFaqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full text-left flex items-start justify-between gap-4 group"
                >
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                      {item.category}
                    </span>
                    <div className="text-sm font-bold text-[#141413] group-hover:text-[#0F766E] transition-colors">
                      {item.q}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#6F6D66] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#6F6D66] shrink-0 mt-1" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs sm:text-sm text-[#4B4A45] leading-relaxed pr-6 animate-in fade-in duration-150">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
