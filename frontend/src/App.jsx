import React, { useState } from 'react';
import { Loader2, Sparkles, FileText, CheckCircle2, AlertCircle, Download } from 'lucide-react';
// NOTE: Ensure your project structure allows for this relative import.

export default function AIJiraAgent() {
  const [inputMode, setInputMode] = useState('jira');
  const [epicKey, setEpicKey] = useState('');
  const [manualInput, setManualInput] = useState('');
  // Credentials are no longer tracked in the frontend state
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setResults(null);

    // Frontend validation
    if (inputMode === 'jira' && !epicKey) {
      setError('Epic Key is required.');
      setLoading(false);
      return;
    }
    if (inputMode === 'manual' && !manualInput) {
      setError('Epic description is required for manual input.');
      setLoading(false);
      return;
    }

    // SIMPLIFIED PAYLOAD (Only sends the necessary input field)
    const payload = inputMode === 'jira' 
      ? { epic_key: epicKey } 
      : { manual_input: manualInput };

    try {
      const response = await fetch('http://localhost:8000/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      const data = JSON.parse(text); 

      if (!response.ok) {
        // Handle FastAPI HTTPException detail structure
        const detail = data.detail || 'Generation failed with an unknown error.';
        throw new Error(detail);
      }
      
      // CRITICAL CHECK: Validate the structure before setting results
      if (!data.user_stories || !Array.isArray(data.user_stories)) {
          throw new Error("AI returned data in an invalid format. Check backend logs.");
      }

      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-3xl font-light text-zinc-100 mb-2">AI Jira Agent</h1>
          <p className="text-sm text-zinc-500">Automated User Story & Test Case Generation (Gemini Powered)</p>
        </div>

        {/* Input Card */}
        <div className="bg-zinc-900 rounded-lg border border-zinc-800 p-6 mb-8">
          {/* Mode Selector */}
          <div className="flex gap-2 mb-6 border-b border-zinc-800 pb-4">
            <button
              onClick={() => setInputMode('jira')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                inputMode === 'jira'
                  ? 'text-zinc-100 border-b-2 border-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Jira Epic Key
            </button>
            <button
              onClick={() => setInputMode('manual')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                inputMode === 'manual'
                  ? 'text-zinc-100 border-b-2 border-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Manual Input
            </button>
          </div>

          {/* Jira Mode Inputs */}
          {inputMode === 'jira' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-2 uppercase tracking-wide">Epic Key</label>
                <input
                  type="text"
                  value={epicKey}
                  onChange={(e) => setEpicKey(e.target.value)}
                  placeholder="PROJ-123"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                />
              </div>
              <p className="text-xs text-zinc-500 mt-4">Jira connection details are securely configured on the server.</p>
            </div>
          )}

          {/* Manual Mode Input */}
          {inputMode === 'manual' && (
            <div>
              <label className="block text-xs text-zinc-400 mb-2 uppercase tracking-wide">Epic Description</label>
              <textarea
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Describe your epic here..."
                rows={6}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-zinc-600 resize-none"
              />
            </div>
          )}

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full mt-6 py-3 bg-zinc-100 text-zinc-950 text-sm font-medium rounded hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate
              </>
            )}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-950/50 border border-red-900 rounded-lg p-4 mb-8 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <p className="text-sm text-red-200">{error}</p>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="space-y-8">
            {/* Epic Summary */}
            <div className="bg-zinc-900 rounded-lg border border-zinc-800 p-6">
              <div className="flex items-center gap-2 text-zinc-400 text-sm">
                <FileText className="w-4 h-4" />
                <span className="uppercase tracking-wide">Epic</span>
              </div>
              <h2 className="text-xl text-zinc-100 mt-2">{results.epic_summary}</h2>
            </div>

            <div className="flex justify-between gap-3 mb-6 py-4 px-6 bg-zinc-900 rounded-lg border border-zinc-800">
              
              <div className='flex gap-2 items-center text-zinc-400'>
                <Download className='w-5 h-5'/>
                <h2>Export Options</h2>
              </div>
              
              <div className='flex gap-4'>
                <button
                    onClick={() => downloadFile('jira_stories_export.json', JSON.stringify(results.user_stories, null, 2), 'application/json')}
                    className="px-4 py-2 bg-zinc-800 text-zinc-100 text-xs rounded hover:bg-zinc-700 transition-colors"
                >
                    Export as JSON
                </button>
                <button
                    onClick={() => downloadFile('jira_stories_export.csv', convertToCSV(results.user_stories), 'text/csv;charset=utf-8;')}
                    className="px-4 py-2 bg-zinc-800 text-zinc-100 text-xs rounded hover:bg-zinc-700 transition-colors"
                >
                    Export as CSV
                </button>
              </div>

            </div>

            {/* User Stories */}
            <div className="bg-zinc-900 rounded-lg border border-zinc-800 overflow-hidden">
              <div className="p-6 border-b border-zinc-800">
                <div className="flex items-center gap-2 text-zinc-400 text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="uppercase tracking-wide">User Stories</span>
                </div>
                <p className="text-zinc-500 text-xs">{results.user_stories.length} stories generated</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-zinc-950">
                    <tr>
                      <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">ID</th>
                      <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Title</th>
                      <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Description</th>
                      <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Acceptance Criteria</th>
                      <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.user_stories.map((story, idx) => (
                      <tr key={idx} className="border-t border-zinc-800 hover:bg-zinc-950 transition-colors">
                        <td className="py-4 px-4 text-zinc-500 font-mono text-xs">US-{idx + 1}</td>
                        <td className="py-4 px-4 text-zinc-100 text-sm">{story.title}</td>
                        <td className="py-4 px-4 text-zinc-400 text-xs max-w-xs">{story.description}</td>
                        <td className="py-4 px-4 text-zinc-400 text-xs max-w-md whitespace-pre-wrap">{story.acceptance_criteria}</td>
                        <td className="py-4 px-4">
                          <span className="inline-block bg-zinc-800 text-zinc-300 px-2 py-1 rounded text-xs font-medium">
                            {story.story_points}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Test Cases */}
            <div className="bg-zinc-900 rounded-lg border border-zinc-800 overflow-hidden">
              <div className="p-6 border-b border-zinc-800">
                <div className="flex items-center gap-2 text-zinc-400 text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="uppercase tracking-wide">Test Cases</span>
                </div>
                <p className="text-zinc-500 text-xs">Generated for each user story</p>
              </div>
              {/* Loop through each User Story */}
              {results.user_stories.map((story, storyIdx) => (
                <div key={storyIdx} className="border-b border-zinc-800 last:border-b-0">
                  <div className="bg-zinc-950 px-6 py-3">
                    <span className="text-xs text-zinc-500 uppercase tracking-wide">
                      User Story {storyIdx + 1}: {story.title}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-zinc-900/50">
                        <tr>
                          <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Test ID</th>
                          <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Preconditions</th>
                          <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Test Steps</th>
                          <th className="text-left py-3 px-4 text-xs text-zinc-500 font-medium uppercase tracking-wide">Expected Results</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Loop through test cases within the current story */}
                        {story.test_cases.map((testCase, tcIdx) => (
                          <tr key={tcIdx} className="border-t border-zinc-800 hover:bg-zinc-950 transition-colors">
                            <td className="py-4 px-4 text-zinc-500 font-mono text-xs">{testCase.test_case_id}</td>
                            <td className="py-4 px-4 text-zinc-400 text-xs max-w-xs">{testCase.preconditions}</td>
                            <td className="py-4 px-4 text-zinc-400 text-xs max-w-md whitespace-pre-wrap">{testCase.test_steps}</td>
                            <td className="py-4 px-4 text-zinc-400 text-xs max-w-xs">{testCase.expected_results}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- CSV/JSON Export Utility Functions ---

// Helper function to convert JSON array to CSV string
const convertToCSV = (arr) => {
    if (!arr || arr.length === 0) return '';
    
    // Get headers from the first object, including nested test case fields
    const headers = [];
    const complexHeaders = ['test_case_id', 'preconditions', 'test_steps', 'expected_results'];

    // Get flat story headers
    Object.keys(arr[0]).forEach(key => {
        if (key !== 'test_cases') {
            headers.push(key);
        }
    });

    // Add test case headers (assuming 2 TCs max for a simpler structure)
    headers.push('TC1_Preconditions', 'TC1_Steps', 'TC1_Results');
    headers.push('TC2_Preconditions', 'TC2_Steps', 'TC2_Results');


    const csvContent = arr.map(row => {
        const rowData = [];
        
        // Add story data
        headers.slice(0, headers.length - 6).forEach(key => {
            rowData.push(`"${String(row[key]).replace(/"/g, '""').replace(/\n/g, ' | ')}"`);
        });

        // Add test case data (flattened)
        const tcs = row.test_cases || [];
        for (let i = 0; i < 2; i++) {
            const tc = tcs[i] || {};
            rowData.push(`"${String(tc.preconditions || '').replace(/"/g, '""')}"`);
            rowData.push(`"${String(tc.test_steps || '').replace(/"/g, '""').replace(/\n/g, ' | ')}"`);
            rowData.push(`"${String(tc.expected_results || '').replace(/"/g, '""')}"`);
        }
        
        return rowData.join(',');
    });

    // Final header row
    const headerRow = headers.slice(0, headers.length - 6).join(',') + 
                      ',TC1_Preconditions,TC1_Steps,TC1_Results,TC2_Preconditions,TC2_Steps,TC2_Results';

    return [headerRow].concat(csvContent).join('\n');
};

// Function to trigger the download
const downloadFile = (filename, content, type) => {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};