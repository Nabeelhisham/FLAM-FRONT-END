import React, { useState, useEffect } from 'react';

export default function QuizPanel({ questions }) {
  const [currentQuestionsList, setCurrentQuestionsList] = useState(questions);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  
  // Track incorrect questions for the "Re-test Wrong Answers" feature
  const [wrongQuestions, setWrongQuestions] = useState([]);

  // Reset quiz state when original questions prop changes
  useEffect(() => {
    setCurrentQuestionsList(questions);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setQuizFinished(false);
    setWrongQuestions([]);
  }, [questions]);

  if (!questions || questions.length === 0) {
    return (
      <div className="empty-state glass-card">
        <span className="empty-icon">📝</span>
        <h3>No Quiz Questions Available</h3>
        <p style={{ color: 'var(--text-muted)' }}>Generate a quiz using the input panel above.</p>
      </div>
    );
  }

  const handleOptionClick = (option) => {
    if (isAnswered) return;
    
    setSelectedOption(option);
    setIsAnswered(true);
    
    const activeQuestion = currentQuestionsList[currentIndex];
    const isCorrect = option === activeQuestion.correctAnswer;
    
    if (isCorrect) {
      setScore(prev => prev + 1);
    } else {
      setWrongQuestions(prev => [...prev, activeQuestion]);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < currentQuestionsList.length) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setQuizFinished(true);
    }
  };

  const restartQuizFull = () => {
    setCurrentQuestionsList(questions);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setQuizFinished(false);
    setWrongQuestions([]);
  };

  const restartQuizWrongOnly = () => {
    if (wrongQuestions.length === 0) return;
    
    setCurrentQuestionsList(wrongQuestions);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setQuizFinished(false);
    // Keep tracking wrong questions fresh for the next round
    setWrongQuestions([]);
  };

  const activeQuestion = currentQuestionsList[currentIndex];
  const percentage = Math.round((score / currentQuestionsList.length) * 100);

  // Render Finished Summary Dashboard
  if (quizFinished) {
    return (
      <div className="glass-card quiz-container" style={{ textAlign: 'center' }}>
        <div className="summary-dashboard" style={{ '--percent': percentage } }>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>Quiz Completed!</h2>
          
          <div className="score-radial">
            <div className="score-text">
              {score}<span> / {currentQuestionsList.length}</span>
            </div>
          </div>

          <div>
            <h3 style={{ color: percentage >= 80 ? 'var(--success)' : percentage >= 50 ? 'var(--warning)' : 'var(--error)' }}>
              {percentage === 100 && '🎉 Perfect Score! Excellent Work!'}
              {percentage >= 80 && percentage < 100 && '👏 Great job! You have a solid grasp!'}
              {percentage >= 50 && percentage < 80 && '👍 Good effort! Review your errors to improve.'}
              {percentage < 50 && '📚 Keep studying! Review the flashcards and try again.'}
            </h3>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Your accuracy is {percentage}%
            </p>
          </div>

          <div className="summary-stats">
            <div className="stat-box">
              <div className="stat-val" style={{ color: 'var(--success)' }}>{score}</div>
              <div className="stat-label">Correct Answers</div>
            </div>
            <div className="stat-box">
              <div className="stat-val" style={{ color: 'var(--error)' }}>
                {currentQuestionsList.length - score}
              </div>
              <div className="stat-label">Incorrect Answers</div>
            </div>
          </div>

          <div className="summary-actions">
            <button className="btn btn-secondary" onClick={restartQuizFull}>
              🔄 Retake Full Quiz
            </button>
            
            {wrongQuestions.length > 0 && (
              <button className="btn btn-primary" onClick={restartQuizWrongOnly}>
                🔥 Re-test Wrong Answers ({wrongQuestions.length})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card quiz-container">
      {/* Quiz Progress & Score Info */}
      <div className="quiz-header">
        <span className="deck-meta">
          Question {currentIndex + 1} of {currentQuestionsList.length}
        </span>
        <span className="quiz-score-live">
          Score: {score}
        </span>
      </div>

      {/* Main progress bar indicator */}
      <div className="progress-track" style={{ margin: '0' }}>
        <div 
          className="progress-bar-fill" 
          style={{ width: `${((currentIndex + 1) / currentQuestionsList.length) * 100}%` }} 
        />
      </div>

      {/* Question Text */}
      <div className="quiz-question-box">
        {activeQuestion.question}
      </div>

      {/* Answer Options List */}
      <div className="options-list">
        {activeQuestion.options.map((option, i) => {
          const isSelected = selectedOption === option;
          const isCorrectAnswer = option === activeQuestion.correctAnswer;
          
          let btnClass = "";
          if (isAnswered) {
            if (isCorrectAnswer) btnClass = "correct";
            else if (isSelected) btnClass = "incorrect";
          }

          return (
            <button
              key={i}
              className={`option-button ${btnClass}`}
              onClick={() => handleOptionClick(option)}
              disabled={isAnswered}
            >
              <span>{option}</span>
              <div className="option-marker">
                {String.fromCharCode(65 + i)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Explanation Box */}
      {isAnswered && (
        <div className="explanation-panel">
          <div className="explanation-title">
            {selectedOption === activeQuestion.correctAnswer ? '✅ Correct!' : '❌ Incorrect'}
          </div>
          <p style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>
            {activeQuestion.explanation}
          </p>
        </div>
      )}

      {/* Next Question Trigger */}
      {isAnswered && (
        <button 
          className="btn btn-primary" 
          style={{ width: '100%', marginTop: '1rem', height: '3rem' }}
          onClick={handleNext}
        >
          {currentIndex + 1 === currentQuestionsList.length ? 'Finish Quiz 🏁' : 'Next Question ➡️'}
        </button>
      )}
    </div>
  );
}
