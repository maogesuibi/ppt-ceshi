import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, Trash2 } from 'lucide-react';
import { getFileUrl } from '../api';
import { useStore } from '../stores';

export const TemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const { templates, loadTemplates, useTemplate, deleteTemplate, error } = useStore();

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleUseTemplate = async (id: number) => {
    try {
      await useTemplate(id);
      navigate('/create');
    } catch {
      // Store error is already set.
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm('Delete this template?');
    if (!confirmed) {
      return;
    }

    try {
      await deleteTemplate(id);
    } catch {
      // Store error is already set.
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-800">My Templates</h1>
          <p className="text-gray-500">Manage your saved presentation templates</p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {templates.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-600">No templates yet</h3>
            <p className="text-gray-400 mt-2">
              Save a completed presentation as a template to use it again
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
              >
                <div className="aspect-video bg-gray-100 flex items-center justify-center">
                  {template.preview_image_path ? (
                    <img
                      src={getFileUrl(template.preview_image_path)}
                      alt={template.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileText className="w-12 h-12 text-gray-300" />
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-medium text-gray-800">{template.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                    <span className="bg-gray-100 px-2 py-0.5 rounded">
                      {template.category}
                    </span>
                    <span>•</span>
                    <span>{template.slide_count} slides</span>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <button
                      onClick={() => handleUseTemplate(template.id)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 px-3 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Use
                    </button>
                    <button
                      onClick={() => handleDelete(template.id)}
                      className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
