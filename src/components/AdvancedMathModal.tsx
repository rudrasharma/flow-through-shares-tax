import { useEffect } from 'react';
import { FlowThroughOutputs } from '../calculator/types';
import { PlainEnglishMath } from './PlainEnglishMath';
import { X } from 'lucide-react';

interface AdvancedMathModalProps {
  isOpen: boolean;
  onClose: () => void;
  outputs: FlowThroughOutputs;
}

export function AdvancedMathModal({ isOpen, onClose, outputs }: AdvancedMathModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="math-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/45 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white border border-[#E6E4DD] rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-elevated animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E4DD] bg-[#FAF9F6]">
          <div>
            <h3 id="math-modal-title" className="font-display text-lg sm:text-xl font-bold text-[#141413]">
              The Math Explained
            </h3>
            <p className="text-xs sm:text-sm text-[#6F6D66] mt-0.5">
              Line-by-line breakdown of cash flow, CRA deductions, and 2024 Bill C-69 AMT
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close math breakdown"
            className="p-2 text-[#6F6D66] hover:text-[#141413] hover:bg-[#EFECE4] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar bg-[#F7F6F2]/50">
          <PlainEnglishMath outputs={outputs} />
        </div>
      </div>
    </div>
  );
}
