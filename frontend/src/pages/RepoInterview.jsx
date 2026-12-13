import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Lightbulb, CheckCircle2, ChevronLeft, ChevronRight, Code2, Network, FileCode2 } from 'lucide-react';

export default function RepoInterview() {
  const { id: repoId } = useParams(); // Using Path Parameter
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // States for toggles
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    if (repoId) {
      loadInterviewData();
    }
  }, [repoId]);

  const loadInterviewData = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('repo_analyses')
        .select('*')
        .eq('id', repoId)
        .single();

      if (error) throw error;

      let allQuestions = [];
      
      // Robust check for array or object fallback
      const analyzedFiles = Array.isArray(data.analysis_data) 
        ? data.analysis_data 
        : (data.analysis_data?.repository_deep_analysis || []);
      
      analyzedFiles.forEach((file) => {
        if (file.interview_questions) {
          file.interview_questions.forEach((qObj) => {
            // Check if it's the old string format or the new object format
            const isObject = typeof qObj === 'object' && qObj !== null;
            
            allQuestions.push({
              question: isObject ? qObj.question : qObj,
              simulatedAnswer: isObject ? qObj.ideal_answer : 'Answer generation not available for older analysis.',
              detailedExplanation: file.detailed_explanation || file.file_recap_for_hint || 'No details provided.',
              relatedFiles: file.related_files_and_connections || 'N/A',
              dataFlow: file.data_flow || 'N/A',
              filePath: file.file_path,
            });
          });
        }
      });

      // Shuffle array to randomize questions and pick top 50
      allQuestions = allQuestions.sort(() => 0.5 - Math.random()).slice(0, 50);
      
      if (allQuestions.length === 0) {
        toast.error("No questions generated for this repo.");
      } else {
        setQuestions(allQuestions);
      }
    } catch (err) {
      toast.error('Failed to load interview data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(curr => curr + 1);
      resetToggles();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(curr => curr - 1);
      resetToggles();
    }
  };

  const resetToggles = () => {
    setShowHint(false);
    setShowAnswer(false);
  };

  const handleShowAnswer = () => {
    setShowAnswer(true); // Instant reveal, no artificial delays
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center font-mono">
        <div className="text-[#00ff99] flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#00ff99] border-t-transparent rounded-full animate-spin"></div>
          <span className="animate-pulse">Loading Interview Arena...</span>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center font-mono p-4 text-center">
        <h2 className="text-2xl text-red-400 mb-4">No questions found!</h2>
        <p className="text-gray-400 mb-6">We couldn't extract any questions from this repository analysis.</p>
        <button onClick={() => navigate('/repoanalyzer')} className="text-[#00ff99] hover:underline border border-[#00ff99]/30 px-6 py-2 rounded-lg">
          ← Return to Vault
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="relative min-h-screen bg-[#050505] text-white flex items-start justify-center p-3 pt-16 font-sans sm:p-6 sm:pt-20 lg:items-center lg:p-8">
      
      {/* Background Grid */}
      <div 
        className="fixed inset-0 z-0 opacity-[0.15] pointer-events-none" 
        style={{
          backgroundImage: 'linear-gradient(to right, #2a322d 1px, transparent 1px), linear-gradient(to bottom, #2a322d 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}
      ></div>

      {/* Top Left Exit Button */}
      <button 
        onClick={() => navigate('/repoanalyzer')}
        className="absolute top-4 left-4 z-20 flex items-center gap-2 text-gray-500 hover:text-white transition-colors font-mono text-xs sm:top-6 sm:left-6 sm:text-sm group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
        Exit Interview
      </button>

      {/* Main Container */}
      <div className="relative z-10 flex min-h-[calc(100dvh-5.5rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#1f2937] bg-[#0a0a0a]/90 shadow-[0_0_50px_rgba(0,255,153,0.03)] backdrop-blur-xl md:min-h-[min(85dvh,850px)] md:flex-row md:rounded-3xl">
        
        {/* Left Content Area (Question & Data) */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-between overflow-y-auto p-4 sm:p-6 md:p-8 xl:p-12 hide-scrollbar">
          <div>
            {/* Header Tags */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00ff99]/20 bg-[#00ff99]/10 text-[#00ff99] text-xs font-mono font-semibold">
                Question {currentIndex + 1} / {questions.length}
              </span>
              <span className="inline-flex items-center gap-2 text-gray-400 text-xs font-mono bg-[#111518] px-3 py-1.5 rounded-lg border border-[#1f2937]">
                <FileCode2 size={14} className="text-[#00ff99]" />
                {currentQ.filePath}
              </span>
            </div>
            
            {/* The Question */}
            <h2 className="text-2xl md:text-4xl font-extrabold leading-tight mb-10 tracking-tight text-gray-100">
              {currentQ.question}
            </h2>

            {/* Dynamic Reveal Area (Hint / Answer) */}
            <div className="space-y-6">
              
              {/* Hint Section */}
              {showHint && (
                <div className="p-6 md:p-8 bg-blue-950/20 border border-blue-500/30 rounded-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <h3 className="text-blue-400 font-semibold flex items-center gap-2 mb-6 uppercase tracking-widest text-xs">
                    <Lightbulb size={16} /> Architectural Context
                  </h3>
                  
                  <div className="space-y-6">
                    <div>
                      <span className="text-blue-300/70 font-mono text-xs uppercase tracking-wider block mb-2">Module Responsibility</span>
                      <p className="text-gray-300 leading-relaxed text-sm">{currentQ.detailedExplanation}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-blue-500/10">
                      <div>
                        <span className="flex items-center gap-2 text-blue-300/70 font-mono text-xs uppercase tracking-wider mb-2">
                          <Network size={14} /> Data Flow
                        </span>
                        <p className="text-gray-400 text-sm">{currentQ.dataFlow}</p>
                      </div>
                      <div>
                        <span className="flex items-center gap-2 text-blue-300/70 font-mono text-xs uppercase tracking-wider mb-2">
                          <Code2 size={14} /> Dependencies
                        </span>
                        <p className="text-gray-400 text-sm">{currentQ.relatedFiles}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Answer Section */}
              {showAnswer && (
                <div className="p-6 md:p-8 bg-[#00ff99]/5 border border-[#00ff99]/20 rounded-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <h3 className="text-[#00ff99] font-semibold flex items-center gap-2 mb-4 uppercase tracking-widest text-xs">
                    <CheckCircle2 size={16} /> Ideal Architecture Approach
                  </h3>
                  <div className="prose prose-invert max-w-none">
                    <p className="text-gray-300 leading-relaxed text-sm md:text-base whitespace-pre-line">
                      {currentQ.simulatedAnswer}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Navigation */}
          <div className="flex justify-between items-center pt-8 border-t border-[#1f2937] mt-12">
            <button 
              onClick={handlePrev} 
              disabled={currentIndex === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-mono text-sm text-gray-400 hover:text-white hover:bg-[#1f2937] disabled:opacity-30 transition-all"
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button 
              onClick={handleNext}
              disabled={currentIndex === questions.length - 1}
              className="flex items-center gap-2 bg-[#00ff99] text-black px-6 py-2.5 rounded-xl font-bold hover:bg-[#00cc7a] disabled:opacity-30 hover:scale-[1.02] active:scale-95 transition-all shadow-[0_0_20px_rgba(0,255,153,0.2)]"
            >
              Next Question <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Right Side Control Panel */}
        <div className="w-full md:w-72 bg-[#0d1114] border-l border-[#1f2937] p-6 flex flex-col gap-4 shrink-0">
          <h3 className="text-gray-500 text-xs font-mono font-bold uppercase tracking-widest mb-4">Interviewer Tools</h3>
          
          <button 
            onClick={() => setShowHint(!showHint)}
            className={`flex flex-col items-start p-5 rounded-2xl transition-all border ${
              showHint 
                ? 'bg-blue-900/20 border-blue-500/50 text-blue-400' 
                : 'bg-[#111518] border-[#1f2937] text-gray-400 hover:border-blue-500/30 hover:text-blue-400'
            }`}
          >
            <Lightbulb size={24} className="mb-3" />
            <span className="font-semibold text-sm">Request Hint</span>
            <span className="text-xs mt-1 opacity-70">View data flow & logic</span>
          </button>

          <button 
            onClick={handleShowAnswer}
            disabled={showAnswer}
            className={`flex flex-col items-start p-5 rounded-2xl transition-all border ${
              showAnswer 
                ? 'bg-[#00ff99]/10 border-[#00ff99]/50 text-[#00ff99]' 
                : 'bg-[#111518] border-[#1f2937] text-gray-400 hover:border-[#00ff99]/30 hover:text-[#00ff99]'
            }`}
          >
            <CheckCircle2 size={24} className="mb-3" />
            <span className="font-semibold text-sm">Show Ideal Answer</span>
            <span className="text-xs mt-1 opacity-70">Reveal AI's solution</span>
          </button>
        </div>
        
      </div>
      
      {/* Global Style for hiding scrollbars but keeping functionality */}
      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
