import React, { useState } from 'react';

export default function InputPanel({ 
  onGenerate, 
  onRefine, 
  isLoading, 
  activeDeck, 
  lastPrompt 
}) {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState('both');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState('Medium');
  const [refineText, setRefineText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    onGenerate({ prompt, mode, count, difficulty });
  };

  const handleRefineSubmit = (e) => {
    e.preventDefault();
    if (!refineText.trim() || isLoading) return;
    onRefine(refineText);
    setRefineText('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Primary Generation Card */}
      <div className="glass-card">
        <h2 style={{ marginBottom: '1.5rem', fontFamily: 'var(--font-display)' }}>
          {activeDeck ? 'Create New Study Set' : 'Generate Interactive Study Set'}
        </h2>
        
        <form onSubmit={handleSubmit} className="creation-layout">
          <div className="form-group">
            <label className="form-label" htmlFor="topic-input">
              Enter Notes, Text, or Topic
            </label>
            <textarea
              id="topic-input"
              className="text-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Paste notes, textbook chapters, or type a topic (e.g., 'React Hooks lifecycle, explained simply', 'Photosynthesis process', or paste your history notes)..."
              disabled={isLoading}
              required
            />
          </div>

          <div className="generation-options">
            <div className="options-row">
              <div className="form-group">
                <label className="form-label" htmlFor="mode-select">
                  Study Format
                </label>
                <select
                  id="mode-select"
                  className="select-input"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  disabled={isLoading}
                >
                  <option value="both">Both (Cards & Quiz)</option>
                  <option value="flashcards">Flashcards Only</option>
                  <option value="quiz">Quiz Only</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="count-select">
                  Item Count
                </label>
                <select
                  id="count-select"
                  className="select-input"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  disabled={isLoading}
                >
                  <option value={3}>3 Items</option>
                  <option value={5}>5 Items</option>
                  <option value={10}>10 Items</option>
                  <option value={15}>15 Items</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="difficulty-select">
                Target Difficulty
              </label>
              <select
                id="difficulty-select"
                className="select-input"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                disabled={isLoading}
              >
                <option value="Easy">Easy (Conceptual / Foundations)</option>
                <option value="Medium">Medium (Application & Recall)</option>
                <option value="Hard">Hard (Deep analysis / Edge cases)</option>
              </select>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ marginTop: 'auto', width: '100%', height: '3rem' }}
              disabled={isLoading || !prompt.trim()}
            >
              {isLoading ? '⏳ Synthesizing with AI...' : '⚡ Generate Study Deck'}
            </button>
          </div>
        </form>
      </div>

      {/* Refinement Loop Box (Active Deck Context) */}
      {activeDeck && (
        <div className="glass-card refinement-container">
          <h3 style={{ marginBottom: '0.5rem', fontSize: '1.2rem' }}>🎨 Refine This Deck</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Instruct the AI to modify these materials (e.g. "Add 3 more card questions about React 19", "Translate to French", "Make questions harder").
          </p>
          
          <form onSubmit={handleRefineSubmit} className="refinement-box">
            <input
              type="text"
              className="text-input"
              value={refineText}
              onChange={(e) => setRefineText(e.target.value)}
              placeholder="e.g., 'Translate terms to Spanish' or 'Explain questions in more detail'..."
              disabled={isLoading}
              required
            />
            <button 
              type="submit" 
              className="btn btn-secondary"
              disabled={isLoading || !refineText.trim()}
            >
              {isLoading ? 'Refining...' : 'Refine'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
