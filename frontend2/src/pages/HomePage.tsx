import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, FileText, Upload } from 'lucide-react';
import { useStore } from '../stores';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { createProject, uploadTemplate, isGenerating, hasAPIKey, error } = useStore();

  const handleStart = async () => {
    if (!topic.trim() || !hasAPIKey) return;
    await createProject(topic.trim());
    navigate('/create');
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleUploadChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    try {
      setIsUploading(true);
      await uploadTemplate(file);
      navigate('/templates');
    } catch {
      // Store error is already set.
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <h1 className="text-4xl font-bold text-gray-800 mb-2 text-center">
        I ❤️ PPT
      </h1>
      <p className="text-gray-600 mb-8 text-center max-w-md">
        Create professional presentations powered by GPT. From idea to editable PPTX in minutes.
      </p>

      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg p-8">
        {!hasAPIKey && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Configure your OpenAI API key in Settings to create new presentations. You can still upload and manage templates.
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <label className="block text-sm font-medium text-gray-700 mb-2">
          What's your presentation about?
        </label>
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., Marketing strategy for a new mobile app, covering target audience, channels, budget, and timeline..."
          className="w-full h-32 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
        />

        <div className="flex gap-4 mt-6">
          <button
            onClick={handleStart}
            disabled={!topic.trim() || !hasAPIKey || isGenerating || isUploading}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-lg font-medium"
          >
            <Play className="w-5 h-5" />
            {isGenerating ? 'Creating...' : 'Start Creating'}
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-3">Or start from:</p>
          <div className="flex gap-4">
            <button
              onClick={() => {
                navigate('/templates');
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FileText className="w-4 h-4" />
              My Templates
            </button>
            <button
              onClick={handleUploadClick}
              disabled={isGenerating || isUploading}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-4 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Upload className="w-4 h-4" />
              {isUploading ? 'Uploading...' : 'Upload PPTX'}
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            className="hidden"
            onChange={handleUploadChange}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 mt-12 w-full max-w-4xl">
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">🎨</span>
          </div>
          <h3 className="font-medium text-gray-800">AI Design</h3>
          <p className="text-sm text-gray-500 mt-1">GPT generates professional designs</p>
        </div>
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">↩️</span>
          </div>
          <h3 className="font-medium text-gray-800">Version History</h3>
          <p className="text-sm text-gray-500 mt-1">Rollback to any step anytime</p>
        </div>
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">📁</span>
          </div>
          <h3 className="font-medium text-gray-800">Template Library</h3>
          <p className="text-sm text-gray-500 mt-1">Save and reuse your designs</p>
        </div>
      </div>
    </div>
  );
};

