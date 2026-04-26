import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../stores';
import {
  StepIndicator,
  OutlineEditor,
  ImagePreview,
  PPTXResult,
  VersionHistory,
} from '../components';
import type { StyleType, Outline } from '../types';

export const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentProject,
    currentStep,
    outline,
    imagePath,
    pptxPath,
    currentStyle,
    isGenerating,
    generateOutline,
    saveOutline,
    generateImage,
    convertToPPTX,
    rollback,
    saveTemplate,
    error,
    setError,
  } = useStore();

  useEffect(() => {
    if (!currentProject) {
      navigate('/');
    }
  }, [currentProject, navigate]);

  if (!currentProject) {
    return null;
  }

  const handleEditOutline = async (editedOutline: Outline) => {
    await saveOutline(editedOutline);
  };

  const handleSaveTemplate = async () => {
    if (!pptxPath) {
      setError('No PPTX found to save as a template.');
      return;
    }

    const templateName = window.prompt('Template name', currentProject.name)?.trim();
    if (!templateName) {
      return;
    }

    try {
      const slideCount = outline?.sections?.length ? outline.sections.length + 1 : 0;
      await saveTemplate(
        templateName,
        pptxPath,
        currentStyle || 'business',
        imagePath,
        slideCount,
      );
      window.alert('Template saved successfully.');
    } catch {
      // Store error is already set.
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-gray-500 hover:text-gray-700">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-semibold text-gray-800">{currentProject.name}</h1>
              <p className="text-sm text-gray-500">{currentProject.topic.slice(0, 50)}...</p>
            </div>
          </div>

          <StepIndicator currentStep={currentStep} />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            {(currentStep === 'draft' || currentStep === 'outline' || currentStep === 'image' || currentStep === 'pptx') && (
              <OutlineEditor
                outline={outline}
                isGenerating={isGenerating}
                onGenerate={generateOutline}
                onEdit={handleEditOutline}
              />
            )}

            {(currentStep === 'outline' || currentStep === 'image' || currentStep === 'pptx') && (
              <ImagePreview
                imagePath={imagePath}
                isGenerating={isGenerating}
                onGenerate={(style: StyleType) => generateImage(style)}
                onConvert={convertToPPTX}
              />
            )}

            {currentStep === 'pptx' && pptxPath && (
              <PPTXResult
                pptxPath={pptxPath}
                onSaveTemplate={handleSaveTemplate}
              />
            )}
          </div>

          <div className="col-span-1">
            <VersionHistory
              versions={currentProject.versions}
              currentStep={currentStep}
              onRollback={rollback}
            />
          </div>
        </div>
      </main>
    </div>
  );
};
