import React, { useState } from 'react';
import { Sparkles, Edit2, Check, X } from 'lucide-react';
import type { Outline } from '../types';

interface OutlineEditorProps {
  outline: Outline | null;
  isGenerating: boolean;
  onGenerate: (instructions?: string) => void;
  onEdit: (outline: Outline) => void | Promise<void>;
}

export const OutlineEditor: React.FC<OutlineEditorProps> = ({
  outline,
  isGenerating,
  onGenerate,
  onEdit,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [editedOutline, setEditedOutline] = useState<Outline | null>(null);

  if (!outline) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Generate Outline
        </h3>

        <textarea
          value={additionalInstructions}
          onChange={(e) => setAdditionalInstructions(e.target.value)}
          placeholder="Optional: Add specific requirements or topics you want to cover..."
          className="w-full h-24 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        <button
          onClick={() => onGenerate(additionalInstructions || undefined)}
          disabled={isGenerating}
          className="mt-4 w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          <Sparkles className="w-5 h-5" />
          {isGenerating ? 'Generating...' : 'Generate Outline'}
        </button>
      </div>
    );
  }

  const handleSaveEdit = () => {
    if (editedOutline) {
      onEdit(editedOutline);
      setIsEditing(false);
      setEditedOutline(null);
    }
  };

  const handleStartEdit = () => {
    setEditedOutline(JSON.parse(JSON.stringify(outline)));
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedOutline(null);
  };

  const currentOutline = isEditing && editedOutline ? editedOutline : outline;

  const updateTitle = (value: string) => {
    if (editedOutline) {
      setEditedOutline({ ...editedOutline, title: value });
    }
  };

  const updateSection = (index: number, field: string, value: string) => {
    if (editedOutline) {
      const newSections = [...editedOutline.sections];
      if (field === 'title') {
        newSections[index] = { ...newSections[index], title: value };
      }
      setEditedOutline({ ...editedOutline, sections: newSections });
    }
  };

  const updatePoint = (sectionIndex: number, pointIndex: number, value: string) => {
    if (editedOutline) {
      const newSections = [...editedOutline.sections];
      newSections[sectionIndex].points[pointIndex] = value;
      setEditedOutline({ ...editedOutline, sections: newSections });
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Outline</h3>
        {!isEditing ? (
          <button
            onClick={handleStartEdit}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
          >
            <Edit2 className="w-4 h-4" />
            Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleCancelEdit}
              className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              className="flex items-center gap-1 text-sm text-green-600 hover:text-green-800"
            >
              <Check className="w-4 h-4" />
              Save
            </button>
          </div>
        )}
      </div>

      {/* Title */}
      <div className="mb-4">
        {isEditing ? (
          <input
            type="text"
            value={currentOutline.title}
            onChange={(e) => updateTitle(e.target.value)}
            className="text-xl font-bold w-full p-2 border border-gray-300 rounded"
          />
        ) : (
          <h4 className="text-xl font-bold text-gray-800">{outline.title}</h4>
        )}
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {currentOutline.sections.map((section, sIndex) => (
          <div key={sIndex} className="border-l-2 border-blue-200 pl-4">
            {isEditing ? (
              <input
                type="text"
                value={section.title}
                onChange={(e) => updateSection(sIndex, 'title', e.target.value)}
                className="font-medium w-full p-1 border border-gray-300 rounded mb-2"
              />
            ) : (
              <h5 className="font-medium text-gray-700">{section.title}</h5>
            )}

            <ul className="list-disc list-inside text-gray-600 text-sm space-y-1">
              {section.points.map((point, pIndex) => (
                <li key={pIndex}>
                  {isEditing ? (
                    <input
                      type="text"
                      value={point}
                      onChange={(e) => updatePoint(sIndex, pIndex, e.target.value)}
                      className="w-full p-1 border border-gray-300 rounded text-sm"
                    />
                  ) : (
                    point
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
