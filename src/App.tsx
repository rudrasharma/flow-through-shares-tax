import { useState, useMemo } from 'react';
import { CalculatorInputs, CompensationBreakdown, FlowThroughOutputs } from './calculator/types';
import { calculateFlowThrough, DEFAULT_FEE_RATE, DEFAULT_LIQUIDITY_FACTOR } from './calculator/flowThroughEngine';
import { Header, NavTab } from './components/Header';
import { RsuCalculatorView } from './components/RsuCalculatorView';
import { SkepticsGuideView } from './components/SkepticsGuideView';
import { ClosingWalkthroughView } from './components/ClosingWalkthroughView';
import { ComprehensiveFaqView } from './components/ComprehensiveFaqView';
import { AdvancedMathModal } from './components/AdvancedMathModal';
import { ShieldAlert } from 'lucide-react';

const DEFAULT_COMPENSATION: CompensationBreakdown = {
  baseSalary: 200000,
  cashBonus: 25000,
  rsuVesting: 125000,
};

const DEFAULT_INPUTS: CalculatorInputs = {
  estimatedIncome: 350000,
  province: 'ON',
  purchaseAmount: 100000.00,
  creditType: 'critical_mineral',
  liquidityFactor: DEFAULT_LIQUIDITY_FACTOR,
  feeRate: DEFAULT_FEE_RATE,
  enableReinvestment: false,
  reinvestmentRounds: 2,
  reinvestGrossProceeds: true,
};

function getInitialTab(): NavTab {
  if (typeof window !== 'undefined') {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'skeptic' || tab === 'closing' || tab === 'faq' || tab === 'calculator') {
      return tab;
    }
  }
  return 'calculator';
}

function getInitialCalcMode(): 'simple' | 'pro' {
  if (typeof window !== 'undefined') {
    const mode = new URLSearchParams(window.location.search).get('mode');
    if (mode === 'pro' || mode === 'experienced') return 'pro';
  }
  return 'simple';
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>(getInitialTab);
  const [calculatorMode, setCalculatorMode] = useState<'simple' | 'pro'>(getInitialCalcMode);
  const [compensation, setCompensation] = useState<CompensationBreakdown>(DEFAULT_COMPENSATION);
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);

  const outputs: FlowThroughOutputs = useMemo(() => {
    return calculateFlowThrough(inputs);
  }, [inputs]);

  const handleReset = () => {
    setCompensation(DEFAULT_COMPENSATION);
    setInputs(DEFAULT_INPUTS);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onReset={handleReset}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'calculator' && (
          <RsuCalculatorView
            inputs={inputs}
            compensation={compensation}
            onCompensationChange={setCompensation}
            onChange={setInputs}
            outputs={outputs}
            onShowAdvancedMath={() => setIsAdvancedModalOpen(true)}
            onNavigateTab={setActiveTab}
            calculatorMode={calculatorMode}
            onCalculatorModeChange={setCalculatorMode}
          />
        )}

        {activeTab === 'skeptic' && (
          <SkepticsGuideView
            outputs={outputs}
            onGoToCalculator={() => setActiveTab('calculator')}
            onGoToClosing={() => setActiveTab('closing')}
          />
        )}

        {activeTab === 'closing' && <ClosingWalkthroughView />}

        {activeTab === 'faq' && <ComprehensiveFaqView />}
      </main>

      <footer className="border-t border-slate-800/90 bg-slate-950 py-5 text-slate-400 text-xs mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Educational tax estimator modeled on Canadian Income Tax Act ss. 66(12.6), 127(9), 127.5 (Bill C-69 AMT) &amp; 237.1. Not tax, legal, or investment advice.
            </span>
          </div>
          <span className="text-[11px] text-slate-500 shrink-0">
            Consult a qualified Canadian CPA before transacting.
          </span>
        </div>
      </footer>

      <AdvancedMathModal
        isOpen={isAdvancedModalOpen}
        onClose={() => setIsAdvancedModalOpen(false)}
        outputs={outputs}
      />
    </div>
  );
}

export default App;
