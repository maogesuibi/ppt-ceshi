import React from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import type { Version, StepType } from '../types';

interface VersionHistoryProps {
  versions: Version[];
  currentStep: StepType;
  onRollback: (versionId: number) => void;
}

const stepLabels: Record<StepType, string> = {
  draft: 'Topic',
  outline: 'Outline',
  image: 'Preview Image',
  pptx: 'PPTX File',
  complete: 'Complete',
};

export const VersionHistory: React.FC<VersionHistoryProps> = ({
  versions,
  currentStep,
  onRollback,
}) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (versions.length === 0) {
    return null;
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
        <Clock className="w-5 h-5" />
        Version History
      </h3>

      <div className="space-y-2">
        {versions.map((version, index) => {
          const isCurrentStep = version.step === currentStep && index === versions.length - 1;
          const canRollback = !isCurrentStep;

          return (
            <div
              key={version.id}
              className={`flex items-center justify-between p-2 rounded ${
                isCurrentStep ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-2 h-2 rounded-full ${
                    isCurrentStep ? 'bg-blue-600' : 'bg-gray-400'
                  }`}
                />
                <div>
                  <span className="font-medium">{stepLabels[version.step]}</span>
                  <span className="text-sm text-gray-500 ml-2">
                    {formatDate(version.created_at)}
                  </span>
                </div>
              </div>

              {canRollback && (
                <button
                  onClick={() => onRollback(version.id)}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                >
                  <RotateCcw className="w-4 h-4" />
                  Rollback
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
