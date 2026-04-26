import React from 'react';
import { Check } from 'lucide-react';
import type { StepType } from '../types';

interface StepIndicatorProps {
  currentStep: StepType;
}

const steps: { key: StepType; label: string }[] = [
  { key: 'draft', label: 'Topic' },
  { key: 'outline', label: 'Outline' },
  { key: 'image', label: 'Preview' },
  { key: 'pptx', label: 'PPTX' },
  { key: 'complete', label: 'Complete' },
];

export const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep }) => {
  const currentIndex = steps.findIndex(s => s.key === currentStep);

  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((step, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isPending = index > currentIndex;

        return (
          <React.Fragment key={step.key}>
            {index > 0 && (
              <div
                className={`w-8 h-0.5 ${
                  isCompleted ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              />
            )}
            <div className="flex items-center gap-1">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium
                  ${isCompleted ? 'bg-blue-600 text-white' : ''}
                  ${isCurrent ? 'bg-blue-100 text-blue-600 border-2 border-blue-600' : ''}
                  ${isPending ? 'bg-gray-100 text-gray-400 border border-gray-300' : ''}
                `}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
              </div>
              <span
                className={`text-sm ${
                  isCurrent ? 'text-blue-600 font-medium' : 'text-gray-500'
                }`}
              >
                {step.label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
