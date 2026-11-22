import { useState, useMemo } from 'react';
import { CalculatorInputs, FlowThroughOutputs } from './calculator/types';
import { calculateFlowThrough, DEFAULT_FEE_RATE, DEFAULT_LIQUIDITY_FACTOR } from './calculator/flowThroughEngine';
import { Header, ExperienceMode } from './components/Header';
import { HeroExplainer } from './components/HeroExplainer';
import { InteractiveSimulator } from './components/InteractiveSimulator';
import { ExperiencedSimulator } from './components/ExperiencedSimulator';
import { AdvancedMathModal } from './components/AdvancedMathModal';
import { ShieldAlert } from 'lucide-react';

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

function getInitialMode(): ExperienceMode {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'experienced') return 'experienced';
  }
  return 'beginner';
}

export function App() {
  const [inputs, setInputs] = useState<CalculatorInputs>(DEFAULT_INPUTS);
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>(getInitialMode);
  const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);

  const outputs: FlowThroughOutputs = useMemo(() => {
    return calculateFlowThrough(inputs);
  }, [inputs]);

  const handleReset = () => {
    setInputs(DEFAULT_INPUTS);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      <Header
        onReset={handleReset}
        experienceMode={experienceMode}
        onExperienceModeChange={setExperienceMode}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {experienceMode === 'beginner' ? (
          <>
            <HeroExplainer />
            <InteractiveSimulator
              inputs={inputs}
              outputs={outputs}
              onChange={setInputs}
              onShowAdvancedMath={() => setIsAdvancedModalOpen(true)}
              onSwitchToExperienced={() => setExperienceMode('experienced')}
            />
          </>
        ) : (
          <ExperiencedSimulator
            inputs={inputs}
            outputs={outputs}
            onChange={setInputs}
          />
        )}
      </main>

      <footer className="border-t border-slate-800 bg-slate-900/60 py-5 text-slate-400 text-xs mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Based on Canadian Income Tax Act flow-through provisions (ss. 66(12.6), 127(9), 127.5 Bill C-69). Results are estimates for educational illustration.
            </span>
          </div>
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
