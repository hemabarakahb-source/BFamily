import React, { useState } from 'react';
import { generatePortrait } from '../services/geminiService';

interface PhotoHandlerProps {
  currentPhoto?: string;
  onPhotoUpdate: (url: string) => void;
  personName: string;
}

const PhotoHandler: React.FC<PhotoHandlerProps> = ({ currentPhoto, onPhotoUpdate, personName }) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'generate'>('upload');
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onPhotoUpdate(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    setError(null);
    try {
      const fullPrompt = `${personName}, ${prompt}`;
      const imageUrl = await generatePortrait(fullPrompt);
      if (imageUrl) {
        onPhotoUpdate(imageUrl);
      } else {
        setError('Failed to generate image. Please try again.');
      }
    } catch (err) {
      setError('An error occurred during generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mt-6 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
      <div className="flex space-x-4 mb-4 border-b border-slate-600 pb-2">
        <button
          onClick={() => setActiveTab('upload')}
          className={`pb-2 text-sm font-medium transition-colors ${
            activeTab === 'upload' ? 'text-gold-400 border-b-2 border-gold-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Upload Photo
        </button>
        <button
          onClick={() => setActiveTab('generate')}
          className={`pb-2 text-sm font-medium transition-colors ${
            activeTab === 'generate' ? 'text-gold-400 border-b-2 border-gold-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Generate with AI
        </button>
      </div>

      {activeTab === 'upload' ? (
        <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-600 rounded-lg p-6 hover:bg-slate-700/30 transition-colors">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className="cursor-pointer flex flex-col items-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-sm text-slate-300">Click to upload image</span>
          </label>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">Describe appearance (e.g., "wearing a 1970s suit, glasses, kind smile").</p>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full bg-slate-900 text-slate-200 text-sm p-3 rounded-lg border border-slate-700 focus:border-gold-500 focus:outline-none resize-none h-24"
            placeholder={`Describe ${personName}...`}
          />
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full bg-gradient-to-r from-gold-600 to-yellow-600 hover:from-gold-500 hover:to-yellow-500 text-white text-sm font-semibold py-2 px-4 rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex justify-center items-center gap-2"
          >
            {isGenerating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Dreaming...
              </>
            ) : (
              'Generate Portrait'
            )}
          </button>
          {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
        </div>
      )}
    </div>
  );
};

export default PhotoHandler;