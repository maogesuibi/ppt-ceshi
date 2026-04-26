import React, { useState } from 'react';
import { Image, Palette, RefreshCw, FileText } from 'lucide-react';
import { getFileUrl } from '../api';
import type { StyleType } from '../types';

interface ImagePreviewProps {
  imagePath: string | null;
  isGenerating: boolean;
  onGenerate: (style: StyleType) => void;
  onConvert: () => void;
}

const styles: { value: StyleType; label: string; emoji: string }[] = [
  { value: 'business', label: 'Business', emoji: '💼' },
  { value: 'creative', label: 'Creative', emoji: '🎨' },
  { value: 'minimal', label: 'Minimal', emoji: '✨' },
  { value: 'colorful', label: 'Colorful', emoji: '🌈' },
];

export const ImagePreview: React.FC<ImagePreviewProps> = ({
  imagePath,
  isGenerating,
  onGenerate,
  onConvert,
}) => {
  const [selectedStyle, setSelectedStyle] = useState<StyleType>('business');

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Image className="w-5 h-5" />
        Preview Image
      </h3>

      {/* Style Selection */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Palette className="w-4 h-4 inline mr-1" />
          Select Style
        </label>
        <div className="grid grid-cols-4 gap-2">
          {styles.map((style) => (
            <button
              key={style.value}
              onClick={() => setSelectedStyle(style.value)}
              className={`p-2 rounded-lg border-2 transition-all ${
                selectedStyle === style.value
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="text-lg">{style.emoji}</span>
              <span className="block text-xs mt-1">{style.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Image Display */}
      {imagePath ? (
        <div className="mb-4">
          <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
            <img
              src={getFileUrl(imagePath)}
              alt="PPT Preview"
              className="max-w-full max-h-full object-contain"
            />
          </div>
        </div>
      ) : (
        <div className="aspect-video bg-gray-50 rounded-lg flex items-center justify-center mb-4">
          <div className="text-center text-gray-400">
            <Image className="w-12 h-12 mx-auto mb-2" />
            <p>No preview image yet</p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onGenerate(selectedStyle)}
          disabled={isGenerating}
          className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              {imagePath ? 'Regenerate' : 'Generate'}
            </>
          )}
        </button>

        {imagePath && (
          <button
            onClick={onConvert}
            disabled={isGenerating}
            className="flex items-center justify-center gap-2 py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            <FileText className="w-4 h-4" />
            Convert to PPTX
          </button>
        )}
      </div>
    </div>
  );
};
