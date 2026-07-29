import React, { useState } from 'react';

export default function HistorySidebar({ 
  history, 
  onLoadDeck, 
  onDeleteDeck, 
  onRenameDeck, 
  isOpen, 
  onClose 
}) {
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  const handleStartRename = (e, deck) => {
    e.stopPropagation(); // Prevent loading the deck when clicking rename
    setEditingId(deck.id);
    setEditTitle(deck.title);
  };

  const handleSaveRename = (e, id) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onRenameDeck(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleKeyDown = (e, id) => {
    if (e.key === 'Enter') {
      handleSaveRename(e, id);
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  return (
    <>
      {/* Overlay to dim background and capture clicks */}
      <div 
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`} 
        onClick={onClose} 
      />

      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            📚 Saved Sessions
          </h2>
          <button className="btn btn-secondary btn-icon" style={{ width: '2rem', height: '2rem' }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="history-list">
          {history.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '2rem', fontSize: '0.9rem' }}>
              No saved study sets yet. Generate a deck to see it here!
            </div>
          ) : (
            history.map((deck) => {
              const totalCards = deck.cards?.length || 0;
              const totalQuestions = deck.questions?.length || 0;
              const timestamp = deck.timestamp 
                ? new Date(deck.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                : 'Unknown date';

              const isEditing = editingId === deck.id;

              return (
                <div 
                  key={deck.id} 
                  className="history-item"
                  onClick={() => {
                    if (!isEditing) {
                      onLoadDeck(deck);
                      onClose();
                    }
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: 'flex', gap: '0.25rem', width: '100%', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        className="text-input"
                        style={{ padding: '0.4rem', fontSize: '0.9rem' }}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, deck.id)}
                        autoFocus
                      />
                      <button 
                        className="btn btn-primary" 
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}
                        onClick={(e) => handleSaveRename(e, deck.id)}
                      >
                        💾
                      </button>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem' }}
                        onClick={() => setEditingId(null)}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="history-item-details">
                        <div className="history-item-title" title={deck.title}>
                          {deck.title}
                        </div>
                        <div className="history-item-meta">
                          {totalCards > 0 ? `${totalCards} cards ` : ''}
                          {totalCards > 0 && totalQuestions > 0 ? '· ' : ''}
                          {totalQuestions > 0 ? `${totalQuestions} quiz questions` : ''}
                        </div>
                        <div className="history-item-meta" style={{ fontSize: '0.65rem', opacity: 0.8 }}>
                          {timestamp}
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '0.2rem' }}>
                        <button 
                          className="btn-delete-history" 
                          title="Rename Set"
                          onClick={(e) => handleStartRename(e, deck)}
                        >
                          ✏️
                        </button>
                        <button 
                          className="btn-delete-history" 
                          title="Delete Set"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteDeck(deck.id);
                          }}
                        >
                          🗑️
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
        
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
          Decks are stored in your local browser's storage cache.
        </div>
      </div>
    </>
  );
}
