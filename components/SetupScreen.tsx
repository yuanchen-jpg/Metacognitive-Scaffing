import React, { useState } from 'react';
import { GroupType, Question, ParticipantProfile, QuestionCategory } from '../types';
import { QUESTION_DATABASE } from '../constants';
import { Button } from './Button';

interface SetupScreenProps {
  onStart: (group: GroupType, questions: Question[], profile: ParticipantProfile) => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({ onStart }) => {
  // Steps: 1=Images, 2=Modules, 3=Group, 4=Profile
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); 
  
  // State for image mapping: Question ID (e.g., "Q1") -> Blob URL
  const [uploadedImages, setUploadedImages] = useState<Record<string, string>>({});
  
  // State for granular question selection
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  // State for UI expansion of categories
  const [expandedCategories, setExpandedCategories] = useState<QuestionCategory[]>([]);
  
  const [selectedGroup, setSelectedGroup] = useState<GroupType | null>(null);
  
  const [profile, setProfile] = useState<ParticipantProfile>({
    name: '',
    age: '',
    education: ''
  });

  const [isLoading, setIsLoading] = useState(false);

  // --- Step 1 Logic: Image Upload & Mapping ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    
    const files = Array.from(e.target.files) as File[];
    const newImageMap = { ...uploadedImages };
    let matchCount = 0;

    files.forEach(file => {
        // Regex to match "Q1", "Question 1", "q-01", etc.
        // Captures the number part.
        const match = file.name.match(/(?:q|question)[\s-_]*(\d+)/i);
        if (match && match[1]) {
            const num = parseInt(match[1], 10);
            const id = `Q${num}`;
            // Check if this ID exists in our database before accepting
            if (QUESTION_DATABASE.some(q => q.id === id)) {
                newImageMap[id] = URL.createObjectURL(file);
                matchCount++;
            }
        }
    });

    setUploadedImages(newImageMap);
  };

  // --- Step 2 Logic: Granular Selection ---
  
  const categories: { id: QuestionCategory; label: string; range: string }[] = [
    { id: 'SEQUENCE', label: 'Completing a Sequence', range: 'Q1-Q7' },
    { id: 'ODD_ONE_OUT', label: 'Identify Odd One Out', range: 'Q8-Q14' },
    { id: 'COMMON_FEATURE', label: 'Identify Common Feature', range: 'Q15-Q21' },
    { id: 'OPERATIONS', label: 'Applying Operations', range: 'Q22-Q28' },
  ];

  const toggleCategoryExpansion = (catId: QuestionCategory) => {
    setExpandedCategories(prev => 
      prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]
    );
  };

  const toggleQuestionSelection = (qId: string) => {
    setSelectedQuestionIds(prev => 
      prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId]
    );
  };

  const toggleCategorySelection = (catId: QuestionCategory, questionsInCat: Question[]) => {
    const idsInCat = questionsInCat.map(q => q.id);
    const allSelected = idsInCat.every(id => selectedQuestionIds.includes(id));

    if (allSelected) {
      // Deselect all
      setSelectedQuestionIds(prev => prev.filter(id => !idsInCat.includes(id)));
    } else {
      // Select all (merge unique)
      setSelectedQuestionIds(prev => Array.from(new Set([...prev, ...idsInCat])));
    }
  };

  const toggleGlobalSelectAll = () => {
    const allIds = QUESTION_DATABASE.map(q => q.id);
    const isAllSelected = allIds.every(id => selectedQuestionIds.includes(id));

    if (isAllSelected) {
      setSelectedQuestionIds([]);
    } else {
      setSelectedQuestionIds(allIds);
    }
  };

  // --- Start Logic ---
  const getPreparedQuestions = (): Question[] => {
    // 1. Filter by specific IDs
    const filtered = QUESTION_DATABASE.filter(q => selectedQuestionIds.includes(q.id));
    
    // 2. Map the uploaded Blob URLs to the question objects
    return filtered.map(q => ({
        ...q,
        // Use the uploaded blob URL if available, otherwise fallback
        imageUrl: uploadedImages[q.id] || q.imageUrl 
    }));
  };

  const handleStart = () => {
    if (!selectedGroup) return;
    const questionsToRun = getPreparedQuestions();
    if (questionsToRun.length === 0) return;

    setIsLoading(true);
    setTimeout(() => {
        onStart(selectedGroup, questionsToRun, profile);
        setIsLoading(false);
    }, 500);
  };

  // --- Renders ---

  const renderStep1Images = () => {
      const allIds = QUESTION_DATABASE.map(q => q.id);
      
      return (
        <div className="space-y-6 animate-fadeIn">
            <h2 className="text-xl font-bold text-slate-800">Step 1: Load Question Images</h2>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-sm text-blue-800">
                <p className="font-semibold mb-1">Instructions:</p>
                <p>Since this is a web prototype, we cannot access your local files directly.</p>
                <p>Please click the button below and select <b>all 28 images</b> (Q1-Q28) at once. The system will automatically match them.</p>
            </div>

            <div className="flex flex-col items-center gap-4">
                <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-6 rounded-lg shadow transition-colors">
                    <span>Select Images (Select All)</span>
                    <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileUpload} />
                </label>
                <p className="text-sm text-slate-500">
                    Loaded: <span className="font-bold text-slate-800">{Object.keys(uploadedImages).length}</span> / {QUESTION_DATABASE.length}
                </p>
            </div>

            {/* Status Grid */}
            <div className="grid grid-cols-7 gap-2">
                {allIds.map(id => {
                    const isLoaded = !!uploadedImages[id];
                    return (
                        <div 
                            key={id}
                            className={`text-xs p-1 text-center rounded border ${
                                isLoaded 
                                ? 'bg-green-100 border-green-300 text-green-700 font-bold' 
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                        >
                            {id}
                        </div>
                    );
                })}
            </div>

            <div className="flex justify-end mt-4">
               <Button 
                 onClick={() => setStep(2)}
                 disabled={Object.keys(uploadedImages).length === 0}
               >
                 Next: Select Questions
               </Button>
            </div>
        </div>
      );
  };

  const renderStep2Module = () => {
    const totalSelected = selectedQuestionIds.length;
    const isGlobalAllSelected = QUESTION_DATABASE.length > 0 && totalSelected === QUESTION_DATABASE.length;

    return (
      <div className="space-y-4 animate-fadeIn">
         <h2 className="text-xl font-bold text-slate-800">Step 2: Select Test Questions</h2>
         <p className="text-sm text-slate-500 mb-4">Expand categories to select specific questions for the experiment.</p>
         
         <div className="flex justify-end mb-2">
            <button 
              onClick={toggleGlobalSelectAll}
              className="text-sm text-indigo-600 font-medium hover:underline"
            >
              {isGlobalAllSelected ? 'Deselect All' : 'Select All Questions'}
            </button>
         </div>

         <div className="space-y-3">
            {categories.map(cat => {
              const questionsInCat = QUESTION_DATABASE.filter(q => q.category === cat.id);
              const selectedCount = questionsInCat.filter(q => selectedQuestionIds.includes(q.id)).length;
              const isCatFull = selectedCount === questionsInCat.length && questionsInCat.length > 0;
              const isExpanded = expandedCategories.includes(cat.id);

              return (
                <div key={cat.id} className="border border-slate-200 rounded-xl overflow-hidden">
                  {/* Category Header */}
                  <div className={`p-4 flex items-center justify-between bg-slate-50 ${isExpanded ? 'border-b border-slate-200' : ''}`}>
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox"
                        checked={isCatFull}
                        onChange={() => toggleCategorySelection(cat.id, questionsInCat)}
                        className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <div className="font-bold text-slate-800">{cat.label}</div>
                        <div className="text-xs text-slate-500">{cat.range} • {selectedCount}/{questionsInCat.length} selected</div>
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleCategoryExpansion(cat.id)}
                      className="text-slate-400 hover:text-indigo-600 p-2"
                    >
                      {isExpanded ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      )}
                    </button>
                  </div>

                  {/* Questions Grid (Collapsible) */}
                  {isExpanded && (
                    <div className="p-4 bg-white grid grid-cols-4 sm:grid-cols-7 gap-2">
                      {questionsInCat.map(q => {
                        const isSelected = selectedQuestionIds.includes(q.id);
                        return (
                          <button
                            key={q.id}
                            onClick={() => toggleQuestionSelection(q.id)}
                            className={`py-2 px-1 text-sm rounded border transition-colors ${
                              isSelected 
                                ? 'bg-indigo-100 border-indigo-400 text-indigo-800 font-bold' 
                                : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                            }`}
                          >
                            {q.id}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
         </div>

         <div className="mt-4 p-4 bg-slate-100 rounded-lg text-sm text-slate-600 flex justify-between items-center">
            <span>Total Questions Selected:</span>
            <span className="font-bold text-lg">{totalSelected}</span>
         </div>

         <div className="flex justify-between mt-6">
            <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
            <Button disabled={totalSelected === 0} onClick={() => setStep(3)}>Next: Experimental Group</Button>
        </div>
      </div>
    );
  };

  const renderStep3Group = () => (
    <div className="space-y-4 animate-fadeIn">
        <h2 className="text-xl font-bold text-slate-800">Step 3: Experimental Condition</h2>
        <div className="grid grid-cols-1 gap-3">
            <button
                onClick={() => setSelectedGroup(GroupType.CONTROL)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  selectedGroup === GroupType.CONTROL 
                    ? 'border-blue-500 bg-blue-50 text-blue-700 ring-2 ring-blue-200' 
                    : 'border-slate-200 hover:border-blue-300'
                }`}
            >
                <div className="font-bold">Control Group</div>
                <div className="text-sm opacity-75">No Scaffolding</div>
            </button>

            <div className="border-t border-slate-200 my-2 pt-2 text-sm text-slate-500 font-semibold">Experimental Subgroups (Metacognitive Scaffolding)</div>
            
            <div className="grid grid-cols-2 gap-3">
                {[
                    { type: GroupType.EXP_PLANNING, label: 'Planning Scaffold', desc: 'Focus on strategy before solving' },
                    { type: GroupType.EXP_MONITORING, label: 'Monitoring Scaffold', desc: 'Focus on tracking thought process' },
                    { type: GroupType.EXP_EVALUATION, label: 'Evaluation Scaffold', desc: 'Focus on checking answer quality' },
                    { type: GroupType.EXP_REFLECTION, label: 'Reflection Scaffold', desc: 'Focus on learning post-task' },
                ].map((g) => (
                    <button
                        key={g.type}
                        onClick={() => setSelectedGroup(g.type)}
                        className={`p-3 rounded-xl border-2 text-left transition-all ${
                            selectedGroup === g.type
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-200'
                            : 'border-slate-200 hover:border-indigo-300'
                        }`}
                    >
                        <div className="font-bold text-sm">{g.label}</div>
                        <div className="text-xs opacity-75">{g.desc}</div>
                    </button>
                ))}
            </div>
        </div>
        <div className="flex justify-between mt-6">
            <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
            <Button disabled={!selectedGroup} onClick={() => setStep(4)}>Next: Participant Info</Button>
        </div>
    </div>
  );

  const renderStep4Profile = () => (
      <div className="space-y-4 animate-fadeIn">
          <h2 className="text-xl font-bold text-slate-800">Step 4: Participant Profile</h2>
          <div className="space-y-3">
              <div>
                  <label className="block text-sm font-medium text-slate-700">Full Name / ID</label>
                  <input 
                    type="text" 
                    className="mt-1 w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    value={profile.name}
                    onChange={(e) => setProfile({...profile, name: e.target.value})}
                  />
              </div>
              <div>
                  <label className="block text-sm font-medium text-slate-700">Age</label>
                  <input 
                    type="number" 
                    className="mt-1 w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    value={profile.age}
                    onChange={(e) => setProfile({...profile, age: e.target.value})}
                  />
              </div>
              <div>
                  <label className="block text-sm font-medium text-slate-700">Education Level</label>
                  <select 
                    className="mt-1 w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    value={profile.education}
                    onChange={(e) => setProfile({...profile, education: e.target.value})}
                  >
                      <option value="">Select...</option>
                      <option value="High School">High School</option>
                      <option value="Bachelor">Bachelor</option>
                      <option value="Master">Master</option>
                      <option value="PhD">PhD</option>
                      <option value="Other">Other</option>
                  </select>
              </div>
          </div>
          <div className="flex justify-between mt-6">
            <Button variant="secondary" onClick={() => setStep(3)}>Back</Button>
            <Button 
                disabled={!profile.name || !profile.age || !profile.education || isLoading} 
                onClick={handleStart}
            >
                {isLoading ? 'Initializing...' : 'Start Experiment'}
            </Button>
        </div>
      </div>
  );

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Metacognitive Research Platform</h1>
          <p className="text-slate-500 mt-2">Experiment Configuration</p>
        </div>

        {step === 1 && renderStep1Images()}
        {step === 2 && renderStep2Module()}
        {step === 3 && renderStep3Group()}
        {step === 4 && renderStep4Profile()}
      </div>
    </div>
  );
};