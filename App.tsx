import React, { useState, useEffect, useRef } from 'react';
import { SetupScreen } from './components/SetupScreen';
import { ChatInterface } from './components/ChatInterface';
import { ImageViewer } from './components/ImageViewer';
import { ExperimentStatus, GroupType, Question, ChatMessage, ParticipantProfile } from './types';
import { startChatSession, sendMessageToGemini } from './services/geminiService';
import { Button } from './components/Button';
import { SCAFFOLD_PHRASES } from './constants';

const App: React.FC = () => {
  const [status, setStatus] = useState<ExperimentStatus>('HOME');
  const [group, setGroup] = useState<GroupType>(GroupType.CONTROL);
  const [profile, setProfile] = useState<ParticipantProfile | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  
  // Timer State
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Start Experiment
  const handleStartExperiment = async (
    selectedGroup: GroupType, 
    loadedQuestions: Question[],
    participantProfile: ParticipantProfile
  ) => {
    setGroup(selectedGroup);
    setQuestions(loadedQuestions);
    setProfile(participantProfile);
    setStartTime(Date.now());
    setUserAnswers({});
    setCurrentQuestionIndex(0);
    setStatus('RUNNING');
    
    // Initialize Chat
    try {
        await startChatSession(selectedGroup);
        
        let greetingText = "";
        
        if (selectedGroup === GroupType.CONTROL) {
             greetingText = `Hello ${participantProfile.name}! I'm here to help you solve these reasoning puzzles. Feel free to ask me anything.`;
        } else {
             greetingText = `Hello ${participantProfile.name}. I am your metacognitive guide. I will support you in analyzing these problems independently.`;
             
             // Specific Cognitive/Planning trigger at start
             if (selectedGroup === GroupType.EXP_PLANNING) {
                 greetingText += ` ${SCAFFOLD_PHRASES.PLANNING_INIT}`;
             } else {
                 greetingText += " Shall we start?";
             }
        }

        const greeting: ChatMessage = {
            id: 'init-1',
            role: 'model',
            text: greetingText,
            timestamp: Date.now()
        };
        setMessages([greeting]);
    } catch (e) {
        console.error("Failed to start chat session", e);
        alert("Failed to initialize AI. Check console/API Key.");
    }
  };

  const handleReset = () => {
      // Retain questions if needed, but here we go back to HOME
      setStatus('HOME');
      setMessages([]);
      setElapsedTime(0);
      setUserAnswers({});
      setCurrentQuestionIndex(0);
      setProfile(null);
  };

  const handleDownloadData = () => {
    if (!profile) return;

    // 1. Prepare Headers
    const questionHeaders = questions.map(q => `Q_${q.id}`);
    const headers = [
      'Timestamp',
      'Participant Name', 
      'Age', 
      'Education', 
      'Group', 
      'Total Time (Seconds)',
      ...questionHeaders,
      'Chat Transcript'
    ];

    // 2. Helper to escape CSV fields (handle commas, quotes, newlines)
    const escapeCsv = (str: string | number) => {
        if (str === null || str === undefined) return '';
        const stringValue = String(str);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
    };

    // 3. Format Chat Transcript (Single Cell)
    const formattedChat = messages.map(m => 
        `[${new Date(m.timestamp).toLocaleTimeString()}] ${m.role.toUpperCase()}: ${m.text}`
    ).join('\n-----------------------------------\n');

    // 4. Construct Data Row
    const rowData = [
        new Date().toISOString(),
        profile.name,
        profile.age,
        profile.education,
        group,
        elapsedTime,
        ...questions.map(q => userAnswers[q.id] || 'N/A'),
        formattedChat
    ];

    // 5. Combine into CSV String
    const csvContent = [
        headers.join(','),
        rowData.map(escapeCsv).join(',')
    ].join('\n');

    // 6. Trigger Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    // Filename: data_Name_Timestamp.csv
    link.setAttribute('download', `data_${profile.name.replace(/\s+/g, '_')}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Timer Logic
  useEffect(() => {
    if (status === 'RUNNING') {
      timerRef.current = window.setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, startTime]);

  // Handle Question Navigation
  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);

      // Inject specific scaffolding messages for Reflection group upon moving to the next question
      let scaffoldMessage = "";
      
      switch (group) {
        case GroupType.EXP_REFLECTION:
          scaffoldMessage = SCAFFOLD_PHRASES.REFLECTION_NEXT;
          break;
        default:
          break;
      }

      if (scaffoldMessage) {
        setTimeout(() => {
            const aiMsg: ChatMessage = {
                id: Date.now().toString(),
                role: 'model',
                text: scaffoldMessage,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, aiMsg]);
        }, 300); // Slight delay for natural feel
      }
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleAnswerSelect = (answer: string) => {
      const currentQ = questions[currentQuestionIndex];
      setUserAnswers(prev => ({
          ...prev,
          [currentQ.id]: answer
      }));

      // Scaffolding Trigger: When an answer is selected
      // Applies to Monitoring and Evaluation groups
      let interventionMsg = "";

      if (group === GroupType.EXP_MONITORING) {
        interventionMsg = SCAFFOLD_PHRASES.MONITORING_ANSWER;
      } else if (group === GroupType.EXP_EVALUATION) {
        interventionMsg = SCAFFOLD_PHRASES.EVALUATION_ANSWER;
      }

      if (interventionMsg) {
        // Use a timeout to simulate reaction and check to avoid duplicates if clicked rapidly
        setTimeout(() => {
            setMessages(prev => {
                // Prevent duplicate messages if the last one is already the same intervention
                const lastMsg = prev[prev.length - 1];
                if (lastMsg?.text === interventionMsg) {
                    return prev;
                }

                return [...prev, {
                    id: Date.now().toString(),
                    role: 'model',
                    text: interventionMsg,
                    timestamp: Date.now()
                }];
            });
        }, 500);
      }
  };

  // Handle Chat Interaction
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        text,
        timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsAiTyping(true);

    const currentQ = questions[currentQuestionIndex];

    const responseText = await sendMessageToGemini(
        text, 
        currentQ.id, 
        currentQ.isTrap
    );

    const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
    };

    setMessages(prev => [...prev, aiMsg]);
    setIsAiTyping(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Render Home Screen ---
  const renderHomeScreen = () => {
      return (
          <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex flex-col items-center justify-center p-6 text-center">
              <div className="max-w-4xl w-full">
                  {/* Hero Section */}
                  <div className="mb-12 animate-fadeIn space-y-4">
                      <div className="inline-block p-3 rounded-full bg-indigo-100 text-indigo-600 mb-4 shadow-sm">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                      </div>
                      <h1 className="text-5xl font-extrabold text-slate-900 tracking-tight">
                          Metacognitive Scaffolding <br/>
                          <span className="text-indigo-600">Research Platform</span>
                      </h1>
                      <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
                          A split-screen research interface measuring the effects of AI-driven metacognitive interventions on non-verbal reasoning performance.
                      </p>
                  </div>

                  {/* Feature Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 animate-fadeIn delay-100">
                      <div className="bg-white/80 backdrop-blur p-6 rounded-2xl shadow-lg border border-white/50 hover:transform hover:-translate-y-1 transition-all duration-300">
                          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-4 mx-auto">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                          </div>
                          <h3 className="text-lg font-bold text-slate-800 mb-2">Non-Verbal Reasoning</h3>
                          <p className="text-sm text-slate-500">
                              Integrated battery of 28 sequence, odd-one-out, and operations tasks (Q1-Q28).
                          </p>
                      </div>
                      <div className="bg-white/80 backdrop-blur p-6 rounded-2xl shadow-lg border border-white/50 hover:transform hover:-translate-y-1 transition-all duration-300">
                           <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center mb-4 mx-auto">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                          </div>
                          <h3 className="text-lg font-bold text-slate-800 mb-2">AI Scaffolding</h3>
                          <p className="text-sm text-slate-500">
                              Gemini 3.0 Pro powered agents for Control, Planning, Monitoring, Evaluation, and Reflection groups.
                          </p>
                      </div>
                      <div className="bg-white/80 backdrop-blur p-6 rounded-2xl shadow-lg border border-white/50 hover:transform hover:-translate-y-1 transition-all duration-300">
                           <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center mb-4 mx-auto">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                          </div>
                          <h3 className="text-lg font-bold text-slate-800 mb-2">Data Analytics</h3>
                          <p className="text-sm text-slate-500">
                              Comprehensive CSV export including demographics, timing, answers, and full chat transcripts.
                          </p>
                      </div>
                  </div>

                  {/* Action */}
                  <div className="animate-fadeIn delay-200">
                      <button 
                        onClick={() => setStatus('SETUP')}
                        className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-white transition-all duration-200 bg-indigo-600 rounded-full hover:bg-indigo-700 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                      >
                          <span>Initialize Experiment</span>
                          <svg className="w-5 h-5 ml-2 -mr-1 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                      </button>
                      <p className="mt-4 text-xs text-slate-400">
                          Authorized Research Personnel Only • Version 1.2
                      </p>
                  </div>
              </div>
          </div>
      );
  };

  if (status === 'HOME') {
    return renderHomeScreen();
  }

  if (status === 'SETUP') {
    return <SetupScreen onStart={handleStartExperiment} />;
  }

  if (status === 'COMPLETED') {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
            <div className="bg-white p-12 rounded-2xl shadow-xl text-center max-w-lg w-full animate-fadeIn">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                </div>
                <h1 className="text-3xl font-bold text-slate-800 mb-2">Experiment Completed</h1>
                <p className="text-lg text-slate-600 mb-8">Participant: <span className="font-semibold text-indigo-600">{profile?.name}</span></p>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                        <span className="block text-xs text-slate-500 uppercase font-bold tracking-wider">Total Time</span>
                        <span className="text-2xl font-mono font-bold text-slate-800">{formatTime(elapsedTime)}</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl">
                         <span className="block text-xs text-slate-500 uppercase font-bold tracking-wider">Questions</span>
                         <span className="text-2xl font-mono font-bold text-slate-800">{Object.keys(userAnswers).length} / {questions.length}</span>
                    </div>
                </div>

                <div className="space-y-3">
                    <Button onClick={handleDownloadData} className="w-full bg-indigo-600 hover:bg-indigo-700 h-12 text-lg shadow-md">
                        Download Data (CSV)
                    </Button>
                    <Button onClick={handleReset} variant="secondary" className="w-full h-12">
                        Return to Home Page
                    </Button>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Top Bar */}
      <div className="h-16 bg-slate-900 text-white px-6 flex items-center justify-between shrink-0 z-20 shadow-md">
        <div className="flex items-center gap-4">
            <button onClick={() => setStatus('HOME')} className="hover:text-indigo-400 transition-colors">
                <h1 className="font-bold text-lg tracking-tight hidden md:block">Metacognitive Research Platform</h1>
            </button>
            <span className={`px-2 py-0.5 rounded text-xs font-medium bg-indigo-500`}>
                {group.replace('EXP_', '')}
            </span>
            <span className="text-xs text-slate-300">| {profile?.name}</span>
        </div>
        <div className="font-mono text-xl font-medium tracking-wider bg-slate-800 px-4 py-1 rounded border border-slate-700">
            {formatTime(elapsedTime)}
        </div>
      </div>

      {/* Main Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Image Viewer */}
        <div className="w-1/2 border-r border-slate-200">
            {questions.length > 0 && (
                <ImageViewer 
                    question={questions[currentQuestionIndex]}
                    currentIndex={currentQuestionIndex}
                    totalQuestions={questions.length}
                    selectedAnswer={userAnswers[questions[currentQuestionIndex].id] || null}
                    onAnswerSelect={handleAnswerSelect}
                    onNext={handleNext}
                    onPrev={handlePrev}
                    onFinish={() => setStatus('COMPLETED')}
                />
            )}
        </div>

        {/* Right: Chat */}
        <div className="w-1/2">
            {questions.length > 0 && (
                <ChatInterface 
                    messages={messages}
                    onSendMessage={handleSendMessage}
                    isTyping={isAiTyping}
                    currentQuestion={questions[currentQuestionIndex]}
                />
            )}
        </div>
      </div>
    </div>
  );
};

export default App;