import React from 'react'
import { useState } from 'react'

function RepoAnalyzer() {

    const [repoUrl, setRepoUrl] = useState('');

    const loadRepoData = async ( repoUrl ) => {
        try{
            const response = await fetch(`http://127.0.0.1:8000/github/analyze`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                      repo_url: repoUrl,
                    }),
                }
            );

            const data = await response.json();
            
            console.log('Repository data:', data);

        } catch (error) {
            console.error('Error loading repository data:', error);
        }
    };


    return (
        <div className="min-h-screen bg-black text-white flex justify-center flex-col items-center overflow-hidden">

            <h2 className='text-2xl font-extrabold mb-4'>Repo Analyzer</h2>
            <input 
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="Enter GitHub repository URL"
                className="bg-zinc-800 text-white placeholder:text-zinc-500 border border-green-500/20 focus:outline-none rounded-full px-10 py-2 w-[50%] focus:ring-2 focus:ring-green-500" 
            />

            <button
                onClick={() => loadRepoData(repoUrl)}
                className="mt-4 bg-green-500 text-black font-bold py-2 px-6 rounded-full hover:bg-green-600 transition"
            >
                Load Data
            </button>


        
        </div>
    )
}

export default RepoAnalyzer
