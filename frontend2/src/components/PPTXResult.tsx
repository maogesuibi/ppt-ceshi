import React from 'react';
import { Download, Save, Check } from 'lucide-react';
import { getFileUrl } from '../api';

interface PPTXResultProps {
  pptxPath: string | null;
  onSaveTemplate: () => void;
}

export const PPTXResult: React.FC<PPTXResultProps> = ({
  pptxPath,
  onSaveTemplate,
}) => {
  if (!pptxPath) {
    return null;
  }

  const handleDownload = () => {
    window.open(getFileUrl(pptxPath), '_blank');
  };

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
          <Check className="w-6 h-6 text-green-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-green-800">
            PPTX Generated Successfully!
          </h3>
          <p className="text-sm text-green-600">Your presentation is ready</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleDownload}
          className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          Download PPTX
        </button>

        <button
          onClick={onSaveTemplate}
          className="flex items-center justify-center gap-2 py-2 px-4 bg-white border border-green-300 text-green-700 rounded-lg hover:bg-green-50 transition-colors"
        >
          <Save className="w-4 h-4" />
          Save as Template
        </button>
      </div>
    </div>
  );
};
