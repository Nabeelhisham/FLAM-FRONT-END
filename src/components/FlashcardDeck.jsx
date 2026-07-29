import React, { useState, useEffect } from 'react';

export default function FlashcardDeck({ cards }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [filterMode, setFilterMode] = useState('all'); // 'all' or 'review'
  
  // Track status of each card: 'unseen', 'mastered', 'review'
  const [cardStatus, setCardStatus] = useState({});

  // Reset indices and state when cards change
  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
    
    // Initialize status for any cards that don't have one
    const initialStatus = {};
    cards.forEach(card => {
      initialStatus[card.id] = 'unseen';
    });
    setCardStatus(initialStatus);
  }, [cards]);

  // Keyboard navigation hook
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept if user is typing in an input
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
        return;
      }

      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, isFlipped, filterMode, cards, cardStatus]);

  if (!cards || cards.length === 0) {
    return (
      <div className="empty-state glass-card">
        <span className="empty-icon">🎴</span>
        <h3>No Flashcards Available</h3>
        <p style={{ color: 'var(--text-muted)' }}>Generate cards using the input panel above.</p>
      </div>
    );
  }

  // Filter cards based on user preference
  const displayedCards = cards.filter(card => {
    if (filterMode === 'review') {
      return cardStatus[card.id] === 'review';
    }
    return true; // 'all'
  });

  const handleNext = () => {
    if (displayedCards.length <= 1) return;
    setIsFlipped(false);
    // Add brief timeout to allow card to flip back before changing content
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % displayedCards.length);
    }, 200);
  };

  const handlePrev = () => {
    if (displayedCards.length <= 1) return;
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + displayedCards.length) % displayedCards.length);
    }, 200);
  };

  const markStatus = (status) => {
    if (displayedCards.length === 0) return;
    const currentCard = displayedCards[currentIndex];
    
    setCardStatus(prev => ({
      ...prev,
      [currentCard.id]: status
    }));

    // Auto-advance to next card on marking, for smooth user experience
    if (displayedCards.length > 1) {
      setTimeout(() => {
        handleNext();
      }, 300);
    }
  };

  const resetAllStatuses = () => {
    const reset = {};
    cards.forEach(card => {
      reset[card.id] = 'unseen';
    });
    setCardStatus(reset);
    setCurrentIndex(0);
    setIsFlipped(false);
    setFilterMode('all');
  };

  // Safe checks if index is out of bounds (e.g., after switching filters)
  const activeIndex = currentIndex >= displayedCards.length ? 0 : currentIndex;
  const activeCard = displayedCards[activeIndex];

  // Calculations for progress bar
  const masteredCount = cards.filter(c => cardStatus[c.id] === 'mastered').length;
  const reviewCount = cards.filter(c => cardStatus[c.id] === 'review').length;
  const remainingCount = cards.length - masteredCount - reviewCount;
  const masteredPercent = Math.round((masteredCount / cards.length) * 100);

  return (
    <div className="glass-card card-arena">
      <div className="study-header" style={{ width: '100%' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <h3 className="deck-title">Flashcard Deck</h3>
          <span className="deck-meta">
            {masteredCount} Mastered · {reviewCount} Needs Review · {remainingCount} Remaining
          </span>
        </div>

        <div className="view-tabs">
          <button 
            className={`tab-btn ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => { setFilterMode('all'); setCurrentIndex(0); setIsFlipped(false); }}
          >
            All ({cards.length})
          </button>
          <button 
            className={`tab-btn ${filterMode === 'review' ? 'active' : ''}`}
            onClick={() => { setFilterMode('review'); setCurrentIndex(0); setIsFlipped(false); }}
            disabled={reviewCount === 0}
          >
            Review ({reviewCount})
          </button>
        </div>
      </div>

      {/* Main progress tracking bar */}
      <div style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span>Deck Mastery</span>
          <span>{masteredPercent}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-bar-fill" style={{ width: `${masteredPercent}%` }} />
        </div>
      </div>

      {displayedCards.length === 0 ? (
        <div className="empty-state" style={{ minHeight: '200px' }}>
          <span className="empty-icon">🎉</span>
          <h3>All caught up!</h3>
          <p style={{ color: 'var(--text-muted)' }}>No cards marked for review in this filter.</p>
          <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={resetAllStatuses}>
            Reset Study Deck
          </button>
        </div>
      ) : (
        <>
          {/* Flashcard container */}
          <div 
            className={`flashcard-wrapper ${isFlipped ? 'flipped' : ''}`}
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <div className="flashcard-inner">
              {/* Front Face */}
              <div className="card-face card-front">
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', position: 'absolute', top: '1.25rem', padding: '0 1.5rem' }}>
                  <span className="card-side-label">Front</span>
                  {cardStatus[activeCard.id] === 'mastered' && <span className="mastered-badge">Mastered</span>}
                  {cardStatus[activeCard.id] === 'review' && <span className="review-badge">Review</span>}
                </div>
                <div className="card-content">{activeCard.front}</div>
                <span className="card-tip">Tap to reveal answer · Use 📱 swipe or arrow keys</span>
              </div>
              
              {/* Back Face */}
              <div className="card-face card-back">
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', position: 'absolute', top: '1.25rem', padding: '0 1.5rem' }}>
                  <span className="card-side-label" style={{ backgroundColor: 'hsla(190, 90%, 50%, 0.15)', color: 'var(--secondary)' }}>Back</span>
                  {cardStatus[activeCard.id] === 'mastered' && <span className="mastered-badge">Mastered</span>}
                  {cardStatus[activeCard.id] === 'review' && <span className="review-badge">Review</span>}
                </div>
                <div className="card-content">{activeCard.back}</div>
                <span className="card-tip">Tap to flip back</span>
              </div>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="card-nav">
            <button 
              className="btn btn-secondary btn-icon" 
              onClick={(e) => { e.stopPropagation(); handlePrev(); }}
              disabled={displayedCards.length <= 1}
            >
              ⬅️
            </button>
            <span className="progress-counter">
              {activeIndex + 1} / {displayedCards.length}
            </span>
            <button 
              className="btn btn-secondary btn-icon" 
              onClick={(e) => { e.stopPropagation(); handleNext(); }}
              disabled={displayedCards.length <= 1}
            >
              ➡️
            </button>
          </div>

          {/* Master / Review buttons */}
          <div className="deck-controls">
            <button 
              className="btn btn-danger"
              style={{ flex: 1 }}
              onClick={(e) => { e.stopPropagation(); markStatus('review'); }}
            >
              ❌ Needs Review
            </button>
            <button 
              className="btn btn-success"
              style={{ flex: 1 }}
              onClick={(e) => { e.stopPropagation(); markStatus('mastered'); }}
            >
              ✅ Mastered
            </button>
          </div>
          
          <button 
            className="btn btn-secondary" 
            style={{ fontSize: '0.8rem', padding: '0.4rem 1rem' }}
            onClick={resetAllStatuses}
          >
            Clear Mastery Progress
          </button>
        </>
      )}
    </div>
  );
}
