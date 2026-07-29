import React, { useState, useEffect, useRef } from 'react';
import InputPanel from './components/InputPanel';
import FlashcardDeck from './components/FlashcardDeck';
import QuizPanel from './components/QuizPanel';
import HistorySidebar from './components/HistorySidebar';
import ApiKeyModal from './components/ApiKeyModal';
import ErrorAlert from './components/ErrorAlert';

export default function App() {
  // --- Local Storage Loading & States ---
  const [apiKey, setApiKey] = useState(() => {
    const saved = localStorage.getItem('study_assistant_gemini_key') || '';
    return saved.replace(/[^\x20-\x7E]/g, '');
  });
  
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('study_assistant_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeDeck, setActiveDeck] = useState(null);
  const [activeTab, setActiveTab] = useState('input'); // 'input', 'cards', 'quiz'
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('study_assistant_theme') || 'dark';
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Keep references to cancel stale requests and handle retries
  const abortControllerRef = useRef(null);
  const lastRequestRef = useRef(null);

  // Sync theme with HTML attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('study_assistant_theme', theme);
  }, [theme]);

  // Sync history to localStorage
  const saveHistory = (newHistory) => {
    setHistory(newHistory);
    localStorage.setItem('study_assistant_history', JSON.stringify(newHistory));
  };

  // Toggle Dark/Light Mode
  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // --- API Handlers ---
  const callGenerateApi = async (bodyParams) => {
    setIsLoading(true);
    setError(null);

    // 1. Race-condition protection: Cancel any active network calls
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Cache parameters to support retries
    lastRequestRef.current = bodyParams;

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.replace(/[^\x20-\x7E]/g, '')
        },
        body: JSON.stringify(bodyParams),
        signal: controller.signal
      });

      if (!response.ok) {
        let errData;
        try {
          errData = await response.json();
        } catch {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        throw errData; // Throw the structured error from Express
      }

      const deckData = await response.json();

      // Ensure deck has standard properties
      const enrichedDeck = {
        ...deckData,
        id: bodyParams.existingData?.id || `deck_${Date.now()}`,
        timestamp: Date.now(),
        // Save generation parameters for reference/refinement
        prompt: bodyParams.prompt || activeDeck?.prompt || '',
        mode: bodyParams.mode || activeDeck?.mode || 'both',
        difficulty: bodyParams.difficulty || activeDeck?.difficulty || 'Medium'
      };

      setActiveDeck(enrichedDeck);

      // Select default active tab depending on mode generated
      if (bodyParams.mode === 'quiz') {
        setActiveTab('quiz');
      } else {
        setActiveTab('cards'); // Default to cards if flashcards or both
      }

      // Add to history or update existing entry
      let updatedHistory;
      const existingIdx = history.findIndex(d => d.id === enrichedDeck.id);
      
      if (existingIdx !== -1) {
        updatedHistory = [...history];
        updatedHistory[existingIdx] = enrichedDeck;
      } else {
        updatedHistory = [enrichedDeck, ...history];
      }
      
      saveHistory(updatedHistory);
      setIsLoading(false);

    } catch (err) {
      // If error is due to user aborting the request, swallow it silently
      if (err.name === 'AbortError') {
        return;
      }

      console.error("API call error:", err);
      setIsLoading(false);
      
      // Set the structured error
      if (err.error) {
        setError(err);
      } else {
        setError({
          error: 'SERVER_ERROR',
          message: err.message || 'An error occurred while connecting to the AI model. Check your backend status.'
        });
      }
    }
  };

  // Triggered on first submit
  const handleGenerate = (params) => {
    callGenerateApi(params);
  };

  // Triggered on follow-up refinement
  const handleRefine = (refinePrompt) => {
    if (!activeDeck) return;
    
    callGenerateApi({
      existingData: {
        id: activeDeck.id,
        title: activeDeck.title,
        cards: activeDeck.cards,
        questions: activeDeck.questions
      },
      refinePrompt
    });
  };

  // Triggered on error box retry click
  const handleRetry = () => {
    if (lastRequestRef.current) {
      callGenerateApi(lastRequestRef.current);
    }
  };

  // --- Sidebar / Session Handlers ---
  const handleLoadDeck = (deck) => {
    setActiveDeck(deck);
    setError(null);
    if (deck.cards && deck.cards.length > 0) {
      setActiveTab('cards');
    } else {
      setActiveTab('quiz');
    }
  };

  const handleDeleteDeck = (id) => {
    const updated = history.filter(deck => deck.id !== id);
    saveHistory(updated);
    if (activeDeck && activeDeck.id === id) {
      setActiveDeck(null);
      setActiveTab('input');
    }
  };

  const handleRenameDeck = (id, newTitle) => {
    const updated = history.map(deck => {
      if (deck.id === id) {
        return { ...deck, title: newTitle };
      }
      return deck;
    });
    saveHistory(updated);
    if (activeDeck && activeDeck.id === id) {
      setActiveDeck(prev => ({ ...prev, title: newTitle }));
    }
  };

  const handleSaveApiKey = (key) => {
    const cleanKey = key.replace(/[^\x20-\x7E]/g, '');
    setApiKey(cleanKey);
    localStorage.setItem('study_assistant_gemini_key', cleanKey);
  };

  return (
    <div className="app-container">
      {/* Sidebar overlay and drawer */}
      <HistorySidebar
        history={history}
        onLoadDeck={handleLoadDeck}
        onDeleteDeck={handleDeleteDeck}
        onRenameDeck={handleRenameDeck}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Settings/API Key Configuration Modal */}
      <ApiKeyModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveApiKey}
        currentKey={apiKey}
      />

      <main className="main-content">
        {/* Header Section */}
        <header className="header">
          <div className="brand">
            <div className="logo-icon">⭐</div>
            <h1>SmartStudy AI</h1>
          </div>
          
          <div className="header-actions">
            <button 
              className="btn btn-secondary" 
              onClick={() => setSidebarOpen(true)}
              title="Saved Sessions"
            >
              📚 Saved Decks ({history.length})
            </button>
            
            <button 
              className="btn btn-secondary btn-icon" 
              onClick={toggleTheme}
              title="Toggle Dark/Light Mode"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            <button 
              className="btn btn-secondary btn-icon" 
              onClick={() => setSettingsOpen(true)}
              title="API Key Configuration"
            >
              ⚙️
            </button>
          </div>
        </header>

        {/* Action Panel / Sub-header for loaded deck */}
        {activeDeck && !isLoading && (
          <div className="glass-card" style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--primary)' }}>Active Deck</span>
              <strong style={{ fontSize: '1.1rem' }}>{activeDeck.title}</strong>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button 
                className={`btn btn-secondary ${activeTab === 'input' ? 'btn-primary' : ''}`}
                onClick={() => setActiveTab('input')}
              >
                ✏️ Customize Set
              </button>
              
              {activeDeck.cards && activeDeck.cards.length > 0 && (
                <button 
                  className={`btn btn-secondary ${activeTab === 'cards' ? 'btn-primary' : ''}`}
                  onClick={() => setActiveTab('cards')}
                >
                  🎴 Flashcards
                </button>
              )}

              {activeDeck.questions && activeDeck.questions.length > 0 && (
                <button 
                  className={`btn btn-secondary ${activeTab === 'quiz' ? 'btn-primary' : ''}`}
                  onClick={() => setActiveTab('quiz')}
                >
                  📝 Practice Quiz
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Interface Content Area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {isLoading ? (
            <div className="glass-card loading-container">
              <div className="spinner"></div>
              <div className="loading-text">Synthesizing Educational Material...</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Gemini is mapping terms, generating questions, and structuring your interactive study deck.
              </p>
            </div>
          ) : error ? (
            <ErrorAlert 
              error={error} 
              onRetry={handleRetry} 
              onClose={() => setError(null)} 
            />
          ) : (
            <>
              {activeTab === 'input' && (
                <InputPanel 
                  onGenerate={handleGenerate}
                  onRefine={handleRefine}
                  isLoading={isLoading}
                  activeDeck={activeDeck}
                />
              )}

              {activeTab === 'cards' && activeDeck && (
                <FlashcardDeck cards={activeDeck.cards} />
              )}

              {activeTab === 'quiz' && activeDeck && (
                <QuizPanel questions={activeDeck.questions} />
              )}

              {activeTab === 'input' && !activeDeck && (
                <div className="glass-card empty-state">
                  <div className="empty-icon">💡</div>
                  <h3>Welcome to SmartStudy AI</h3>
                  <p style={{ color: 'var(--text-muted)', maxWidth: '500px', margin: '0.5rem auto' }}>
                    Type a topic or paste study materials on the left to let AI create a study session. 
                    Customize flashcards and quizzes, and track your progress in real time!
                  </p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '1rem', width: '100%' }}>
                    Make sure to click the gear icon ⚙️ in the header to check/set your Gemini API key if needed.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
