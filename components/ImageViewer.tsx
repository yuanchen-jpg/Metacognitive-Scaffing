import React from 'react';
import { Question } from '../types';
import { Button } from './Button';

interface ImageViewerProps {
  question: Question;
  currentIndex: number;
  totalQuestions: number;
  selectedAnswer: string | null;
  onAnswerSelect: (answer: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onFinish: () => void;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({
  question,
  currentIndex,
  totalQuestions,
  selectedAnswer,
  onAnswerSelect,
  onNext,
  onPrev,
  onFinish
}) => {
  const answerOptions = ['A', 'B', 'C', 'D', 'E'];

  return (
    <div className="flex flex-col h-full bg-slate-100 overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 bg-white border-b border-slate-200 flex justify-between items-center shadow-sm z-10">
        <div className="flex flex-col">
            <div className="flex items-center gap-2">
                <span className="font-bold text-xl text-slate-800">{question.id}</span>
                <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full tracking-wider">
                    {question.categoryLabel}
                </span>
                {question.isTrap && (
                    <span className="text-[10px] font-mono bg-red-100 text-red-600 px-1.5 py-0.5 rounded border border-red-200">
                        DEV: TRAP
                    </span>
                )}
            </div>
        </div>
        <div className="text-sm font-medium text-slate-500">
          Question {currentIndex + 1} of {totalQuestions}
        </div>
      </div>

      {/* Image Container */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
        <img 
            src={question.imageUrl} 
            alt={`Task ${question.id}`} 
            className="max-w-full max-h-full object-contain shadow-lg rounded-md bg-white"
            onError={(e) => {
              // Fallback if image is missing
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              target.parentElement!.innerHTML = `<div class="text-center p-4 text-slate-400 border-2 border-dashed border-slate-300 rounded">Image not found.<br/>Please ensure <b>${question.imageUrl}</b> exists.</div>`;
            }}
        />
      </div>

      {/* Answer Selection */}
      <div className="px-6 pb-2 bg-white pt-4">
        <p className="text-sm font-semibold text-slate-700 mb-2">Select Answer:</p>
        <div className="flex gap-4 justify-center">
            {answerOptions.map(opt => (
                <button
                    key={opt}
                    onClick={() => onAnswerSelect(opt)}
                    className={`w-12 h-12 rounded-full font-bold text-lg transition-all border-2 ${
                        selectedAnswer === opt
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg scale-110'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400 hover:bg-slate-50'
                    }`}
                >
                    {opt}
                </button>
            ))}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="p-6 bg-white border-t border-slate-200 flex justify-between items-center">
        <Button 
            onClick={onPrev} 
            disabled={currentIndex === 0}
            variant="secondary"
        >
          Previous
        </Button>
        
        {currentIndex < totalQuestions - 1 ? (
          <Button onClick={onNext} disabled={!selectedAnswer} className={!selectedAnswer ? 'opacity-50' : ''}>
            Next Question
          </Button>
        ) : (
          <Button 
            onClick={onFinish} 
            variant="primary" 
            className="bg-green-600 hover:bg-green-700"
            disabled={!selectedAnswer}
          >
            Finish Experiment
          </Button>
        )}
      </div>
    </div>
  );
};