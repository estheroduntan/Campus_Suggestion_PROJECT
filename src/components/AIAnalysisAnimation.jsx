import React, { useState, useEffect } from 'react';

const AIAnalysisAnimation = ({ isVisible, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const analysisSteps = [
    "Initializing AI analysis...",
    "Processing text content...",
    "Identifying key topics...",
    "Matching with existing categories...",
    "Calculating confidence scores...",
    "Finalizing category selection..."
  ];

  useEffect(() => {
    if (!isVisible) {
      setProgress(0);
      setCurrentStep(0);
      return;
    }

    // Progress animation
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 2;
      });
    }, 100);

    // Step animation
    const stepInterval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= analysisSteps.length - 1) {
          clearInterval(stepInterval);
          return analysisSteps.length - 1;
        }
        return prev + 1;
      });
    }, 1500);

    // Complete animation after 12 seconds
    const timer = setTimeout(() => {
      clearInterval(progressInterval);
      clearInterval(stepInterval);
      setProgress(100);
      if (onComplete) onComplete();
    }, 12000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(stepInterval);
      clearTimeout(timer);
    };
  }, [isVisible, onComplete]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-70">
      <div className="bg-white rounded-xl shadow-xl p-8 max-w-md w-full mx-4">
        <div className="flex items-center mb-6">
          <div className="w-12 h-12 flex-shrink-0 bg-green-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
          </div>
          <h2 className="ml-4 text-xl font-semibold text-gray-800">AI Category Analysis</h2>
        </div>

        <div className="mb-6">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-600 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="mt-2 flex justify-between text-sm text-gray-600">
            <span>Analyzing</span>
            <span>{progress}%</span>
          </div>
        </div>

        <div className="space-y-3">
          {analysisSteps.map((step, index) => (
            <div key={index} className="flex items-center">
              {index <= currentStep ? (
                <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-gray-300"></div>
              )}
              <span className={`ml-3 ${index <= currentStep ? 'text-gray-800' : 'text-gray-400'}`}>
                {step}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Our AI is analyzing your suggestion to find the most relevant category.</p>
          <p className="mt-1">This process takes a few moments to ensure accurate categorization.</p>
          <p className="mt-3 text-xs text-gray-400">The AI is comparing your suggestion with existing categories and calculating confidence scores to determine the best match.</p>
        </div>
      </div>
    </div>
  );
};

export default AIAnalysisAnimation;
