import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabaseClient'; // Apna sahi path check kar lena
import RepoInterview from './RepoInterview.jsx'; // Apna sahi path check kar lena

async function consumeRepoAnalysisStream(response, onEvent) {
  if (!response.body) throw new Error('The server did not open the analysis stream.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatch = (eventText) => {
    const dataText = eventText
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n');
    if (!dataText) return;
    let event;
    try {
      event = JSON.parse(dataText);
    } catch {
      throw new Error('The server sent an invalid analysis update. Please retry.');
    }
    onEvent(event);
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      buffer = buffer.replace(/\r\n/g, '\n');
      let separator;
      while ((separator = buffer.indexOf('\n\n')) !== -1) {
        dispatch(buffer.slice(0, separator));
        buffer = buffer.slice(separator + 2);
      }
      if (done) {
        if (buffer.trim()) dispatch(buffer);
        break;
      }
    }
  } catch (error) {
    try { await reader.cancel(); } catch {}
    throw error;
  } finally {
    reader.releaseLock();
  }
}

const RepoAnalyzer = () => {
  const [repoUrl, setRepoUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState([]);
  const [savedRepos, setSavedRepos] = useState([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(true);
  
  const terminalEndRef = useRef(null);
  const navigate = useNavigate();

  // Auto-scroll terminal
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLogs]);

  // Page load hote hi repos fetch karo
  useEffect(() => {
    fetchSavedRepos();
  }, []);

  const fetchSavedRepos = async () => {
    setIsLoadingRepos(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return; // User not logged in, skip fetching

      const { data, error } = await supabase
        .from('repo_analyses')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSavedRepos(data || []);
    } catch (error) {
      console.error("Failed to load repositories:", error);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { error } = await supabase.from('repo_analyses').delete().eq('id', id);
      if (error) throw error;
      toast.success("Repository deleted successfully.");
      setSavedRepos(prev => prev.filter(repo => repo.id !== id));
    } catch (error) {
      toast.error("Failed to delete repository.");
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();

    if (!repoUrl.trim()) {
      toast.error('Bhai, pehle repository ka link toh daalo!');
      return;
    }

    setIsAnalyzing(true);
    setTerminalLogs([]); 
    
    const loadingToastId = toast.loading('Initializing environment and cloning repo...');

    try {
      const { data: { session }, error: authError } = await supabase.auth.getSession();
      
      if (authError || !session || !session.user) {
        toast.error('Authentication Error: Please login first!', { id: loadingToastId });
        setIsAnalyzing(false);
        return;
      }
      const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      const response = await fetch(`${API}/github/analyze/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({ 
          repo_url: repoUrl,
          user_id: session.user.id
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.detail || `Repository analysis failed (${response.status}).`);
      }

      let completed = false;
      await consumeRepoAnalysisStream(response, (data) => {
        const message = data.message || data.error || 'Repository analysis update';
        if (data.type === 'progress') {
          setTerminalLogs((previous) => [...previous, message]);
        } else if (data.type === 'error') {
          throw new Error(message);
        } else if (data.type === 'complete') {
          completed = true;
          setTerminalLogs((previous) => [...previous, `[Success] ${message}`]);
          if (data.data?.partial) {
            toast(message, { id: loadingToastId, icon: '⚠️' });
          } else {
            toast.success(message, { id: loadingToastId });
          }
          fetchSavedRepos();
          setRepoUrl('');
        }
      });
      if (!completed) throw new Error('The analysis stream ended before the repository was saved. Please retry.');
    } catch (error) {
      toast.error(error.message || 'Repository analysis failed.', { id: loadingToastId });
      setTerminalLogs((previous) => [...previous, `[Error] ${error.message || 'Repository analysis failed.'}`]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Helper function to extract "owner/repo" from GitHub URL
  const getRepoPath = (url) => {
    try {
      return url.replace('https://github.com/', '').replace(/\/$/, '');
    } catch {
      return url;
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] relative overflow-hidden text-white font-sans selection:bg-[#00ff99] selection:text-black pb-20">
      
      {/* Background Grid */}
      <div 
        className="fixed inset-0 z-0 opacity-[0.15] pointer-events-none" 
        style={{
          backgroundImage: 'linear-gradient(to right, #2a322d 1px, transparent 1px), linear-gradient(to bottom, #2a322d 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}
      ></div>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-8 pt-10 sm:p-8 sm:pt-12">
        
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#00ff99]/20 bg-[#00ff99]/5 text-[#00ff99] text-xs font-mono mb-8 backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00ff99] animate-pulse"></span>
          AI-powered codebase analysis
        </div>

        <h1 className="mb-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Repo <span className="text-[#00ff99]">Practice</span>
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl mb-12">
          Connect your GitHub repository and practice project-based interview questions generated by AI. Master your own architecture.
        </p>

        {/* --- TERMINAL ANALYZER SECTION --- */}
        <div className="bg-[#0a0a0a] border border-[#1f2937] rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(0,255,153,0.03)] backdrop-blur-xl mb-16">
          <div className="flex items-center px-4 py-3 bg-[#0d1114] border-b border-[#1f2937]">
            <div className="flex space-x-2">
              <div className="w-3 h-3 rounded-full bg-[#ff5f56]"></div>
              <div className="w-3 h-3 rounded-full bg-[#ffbd2e]"></div>
              <div className="w-3 h-3 rounded-full bg-[#27c93f]"></div>
            </div>
            <div className="ml-4 text-xs text-gray-500 font-mono flex-1 text-center pr-12">
              bash - intervu --mode=repo
            </div>
          </div>

          <div className="p-6">
            <form onSubmit={handleAnalyze} className="group relative mb-8 flex flex-col gap-3 sm:block">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-[#00ff99] font-mono font-bold text-lg">{'>_'}</span>
              </div>
              <input
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/repository"
                className="w-full min-w-0 rounded-xl border border-[#1f2937] bg-[#111518] py-3 pl-12 pr-3 font-mono text-sm text-gray-200 transition-all duration-300 focus:border-[#00ff99]/50 focus:outline-none focus:ring-1 focus:ring-[#00ff99]/50 sm:py-4 sm:pr-40"
                disabled={isAnalyzing}
              />
              <div className="flex justify-end sm:absolute sm:inset-y-1 sm:right-1 sm:items-center">
                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="flex items-center gap-2 rounded-lg border border-[#00ff99]/30 bg-transparent px-4 py-2.5 font-mono text-sm text-[#00ff99] transition-all duration-200 hover:bg-[#00ff99]/10 disabled:opacity-50 sm:px-6"
                >
                  {isAnalyzing ? (
                    <><span className="animate-spin text-lg">⏳</span> Running...</>
                  ) : (
                    'Analyze Repo'
                  )}
                </button>
              </div>
            </form>

            {(terminalLogs.length > 0 || isAnalyzing) && (
              <div className="bg-[#050505] border border-[#1f2937] rounded-xl p-5 h-64 overflow-y-auto font-mono text-sm relative">
                {terminalLogs.map((log, index) => (
                  <div 
                    key={index} 
                    className={`mb-1.5 tracking-tight ${
                      log.includes('[Error]') || log.includes('[Fatal') ? 'text-red-400' : 
                      log.includes('[Success]') || log.includes('Database') ? 'text-[#00ff99] font-semibold' : 
                      'text-gray-400'
                    }`}
                  >
                    <span className="text-gray-600 mr-3 opacity-50">$</span>
                    {log}
                  </div>
                ))}
                
                {isAnalyzing && (
                  <div className="flex items-center text-[#00ff99] mt-4 opacity-80">
                    <span className="text-gray-600 mr-3 opacity-50">$</span>
                    <div className="animate-spin origin-center mr-2">⏳</div>
                    <span className="animate-pulse">Processing...</span>
                  </div>
                )}
                <div ref={terminalEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* --- GITHUB VIBE VAULT SECTION --- */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <svg height="24" aria-hidden="true" viewBox="0 0 16 16" version="1.1" width="24" className="fill-white">
              <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"></path>
            </svg>
            <h2 className="text-2xl font-bold">Analyzed Codebases</h2>
            <span className="bg-[#1f2937] text-gray-300 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {savedRepos.length} / 5
            </span>
          </div>

          {isLoadingRepos ? (
            <div className="text-[#00ff99] flex items-center gap-2 font-mono">
              <span className="animate-spin text-xl">⏳</span> Fetching from database...
            </div>
          ) : savedRepos.length === 0 ? (
            <div className="border border-dashed border-[#1f2937] rounded-xl p-10 text-center bg-[#050505]/50">
              <p className="text-gray-500 font-mono">No repositories analyzed yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedRepos.map((repo) => (
                <div 
                  key={repo.id} 
                  className="bg-[#0d1117] border border-[#30363d] rounded-xl p-5 hover:border-[#8b949e] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2 text-[#00ff99] font-mono text-sm">
                        <svg className="fill-current w-4 h-4" viewBox="0 0 16 16" version="1.1" aria-hidden="true">
                          <path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1v7.5h-2.75a.25.25 0 0 0-.25.25v2.25h2.25v-10Zm-8.25 9h-1.5A1.5 1.5 0 0 0 1 11.5v-9A1.5 1.5 0 0 1 2.5 1h8.75a.25.25 0 0 1 .25.25v1.25h-8a.75.75 0 0 0-.75.75v8.25Z"></path>
                        </svg>
                        Analyzed
                      </div>
                      <button 
                        onClick={() => handleDelete(repo.id)} 
                        className="text-gray-500 hover:text-red-400 transition-colors"
                        title="Delete Repository"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 16 16"><path d="M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75ZM4.496 6.675l.66 6.6a.25.25 0 0 0 .249.225h5.19a.25.25 0 0 0 .249-.225l.66-6.6a.75.75 0 0 1 1.492.149l-.66 6.6A1.748 1.748 0 0 1 10.595 15h-5.19a1.75 1.75 0 0 1-1.741-1.575l-.66-6.6a.75.75 0 1 1 1.492-.15ZM6.5 1.75V3h3V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25Z"></path></svg>
                      </button>
                    </div>
                    
                    <h3 className="text-[#58a6ff] text-lg font-semibold hover:underline cursor-pointer mb-2 truncate" title={repo.repo_url}>
                      {getRepoPath(repo.repo_url)}
                    </h3>
                    
                    <p className="text-gray-400 text-sm mb-6 flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-[#00ff99] inline-block shadow-[0_0_8px_#00ff99]"></span>
                      AI Model Ready • {new Date(repo.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <button 
                    onClick={() => navigate(`/repo-interview/${repo.id}`)}
                    className="w-full bg-[#238636] hover:bg-[#2ea043] text-white border border-[rgba(240,246,252,0.1)] py-2 rounded-md font-semibold text-sm transition-colors shadow-sm"
                  >
                    Practice Interview
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default RepoAnalyzer;
