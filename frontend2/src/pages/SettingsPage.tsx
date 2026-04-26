import React from 'react';
import { APIKeyInput } from '../components';

export const SettingsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            OpenAI API Configuration
          </h2>
          <p className="text-gray-600 mb-6">
            Your API key is stored locally and only used to communicate with OpenAI services.
            We never send your key to our servers.
          </p>
          <APIKeyInput />
        </div>
      </main>
    </div>
  );
};
