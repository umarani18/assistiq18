"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import "./dashboard.css";

export default function Dashboard() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [currentChat, setCurrentChat] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userId, setUserId] = useState(null);
  const [username, setUsername] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const textareaRef = useRef(null);
  const chatEndRef = useRef(null);
  const router = useRouter();

  // Initialize user and load history
  useEffect(() => {
    // Check for existing session user
    const sessionUser = sessionStorage.getItem('currentUser');
    
    if (sessionUser) {
      // User already logged in this session
      const userData = JSON.parse(sessionUser);
      setUserId(userData.id);
      setUsername(userData.name);
      setIsLoggedIn(true);
      loadUserData(userData.id);
    } else {
      // No active session, redirect to login
      router.push('/login');
      return;
    }

    // Load dark mode preference (global, not user-specific)
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    setDarkMode(savedDarkMode);
  }, [router]);

  const loadUserData = (userId) => {
    // Load history for this specific user
    const savedHistory = localStorage.getItem(`history_${userId}`);
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Error loading history:", e);
        setHistory([]);
      }
    } else {
      setHistory([]);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('currentUser');
    setUserId(null);
    setUsername("");
    setIsLoggedIn(false);
    setHistory([]);
    setCurrentChat([]);
    setCurrentChatId(null);
    setResponse(null);
    router.push('/login');
  };

  // Save history when it changes
  useEffect(() => {
    if (userId) {
      if (history.length > 0) {
        localStorage.setItem(`history_${userId}`, JSON.stringify(history));
      } else {
        // If history is empty, still save to clear old data
        localStorage.removeItem(`history_${userId}`);
      }
    }
  }, [history, userId]);

  // Save current chat to history whenever it changes (if there are messages)
  useEffect(() => {
    if (userId && currentChat.length > 0 && currentChatId) {
      // Update the history with current chat messages
      setHistory(prev => {
        const existingIndex = prev.findIndex(h => h.id === currentChatId);
        const updatedChatItem = {
          id: currentChatId,
          title: currentChat[0]?.content || 'New Chat',
          messages: currentChat,
          timestamp: new Date().toISOString()
        };
        
        if (existingIndex >= 0) {
          // Update existing chat
          const newHistory = [...prev];
          newHistory[existingIndex] = updatedChatItem;
          return newHistory;
        } else {
          // Add new chat
          return [updatedChatItem, ...prev];
        }
      });
    }
  }, [currentChat, currentChatId, userId]);

  // Save dark mode preference
  useEffect(() => {
    localStorage.setItem('darkMode', darkMode);
    if (darkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [darkMode]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat]);

  const sendQuery = async () => {
    if (!query.trim()) return;

    const userQuery = query.trim();
    setQuery("");
    setLoading(true);
    setError(null);

    // If this is a new chat (no current chat ID), create one
    if (!currentChatId) {
      setCurrentChatId(Date.now());
    }

    // Add user message to current chat
    const userMessage = { type: 'user', content: userQuery };
    setCurrentChat(prev => [...prev, userMessage]);

    try {
      const res = await fetch("https://umarani18-assistiq.hf.space/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: userQuery }),
      });

      if (!res.ok) {
        throw new Error("Backend returned an error");
      }

      const data = await res.json();
      
      // Add assistant message to current chat
      const assistantMessage = { 
        type: 'assistant', 
        content: data.answer,
        sources: data.sources 
      };
      setCurrentChat(prev => [...prev, assistantMessage]);
      setResponse(data);
      
      textareaRef.current?.focus();
    } catch (err) {
      setError("Unable to reach backend. Please ensure the server is running.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      sendQuery();
    }
  };

  const clearChat = () => {
    setResponse(null);
    setCurrentChat([]);
    setCurrentChatId(null);
    setQuery("");
    setError(null);
  };

  const loadHistoryItem = (item) => {
    setCurrentChat(item.messages || []);
    setCurrentChatId(item.id);
    setResponse(null);
    setError(null);
  };

  const deleteHistoryItem = (id) => {
    setHistory(prev => prev.filter(item => item.id !== id));
    // If deleting the current chat, clear it
    if (currentChatId === id) {
      setCurrentChat([]);
      setCurrentChatId(null);
      setResponse(null);
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(prev => !prev);
  };

  return (
    <div className={`dashboard-wrapper ${darkMode ? 'dark-mode' : ''}`}>
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
            ☰
          </button>
          <div className="header-title">
            <div className="logo-section">
              <div className="logo-icon">🧠</div>
              <div>
                <h1>AssistIQ</h1>
                <p>Intelligent Knowledge Assistant</p>
              </div>
            </div>
          </div>
          <div className="header-actions">
            {isLoggedIn && username && (
              <div className="user-info">
                <span className="username-display">👤 {username}</span>
                <button className="logout-btn" onClick={handleLogout} title="Logout">
                  🚪
                </button>
              </div>
            )}
            <button className="theme-toggle" onClick={toggleDarkMode} title={darkMode ? 'Light Mode' : 'Dark Mode'}>
              {darkMode ? '☀️' : '🌙'}
            </button>
            {(currentChat.length > 0) && (
              <button className="clear-btn" onClick={clearChat}>
                <span>✕</span> New Chat
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="dashboard-container">
        {/* Left Sidebar - History */}
        <aside className={`history-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <div className="sidebar-header">
            <h2>Chat History</h2>
            {userId && username && (
              <span className="user-id-badge" title={`Logged in as ${username}`}>
                👤 {username}
              </span>
            )}
          </div>
          <div className="history-list">
            {history.length === 0 ? (
              <div className="no-history">
                <p>No chat history yet</p>
              </div>
            ) : (
              history.map((item) => (
                <div 
                  key={item.id} 
                  className={`history-item ${currentChatId === item.id ? 'active' : ''}`}
                  onClick={() => loadHistoryItem(item)}
                >
                  <div className="history-content">
                    <p className="history-query">{item.title}</p>
                    <span className="history-time">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <button 
                    className="delete-history-btn" 
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteHistoryItem(item.id);
                    }}
                  >
                    🗑️
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Content - Chat */}
        <main className="main-content">
          <div className="chat-container">
            {/* Error Message */}
            {error && (
              <div className="alert alert-error">
                <span className="alert-icon">⚠</span>
                <div className="alert-content">
                  <p className="alert-title">Error</p>
                  <p className="alert-message">{error}</p>
                </div>
              </div>
            )}

            {/* Chat Messages */}
            {currentChat.length === 0 && !loading ? (
              <div className="empty-state-main">
                <div className="empty-icon">🤖</div>
                <h2>How can I help you?</h2>
                <p>Ask any question and I'll search through the knowledge base to find answers</p>
              </div>
            ) : (
              <div className="messages-container">
                {currentChat.map((message, index) => (
                  <div key={index} className={`message ${message.type}`}>
                    <div className="message-avatar">
                      {message.type === 'user' ? '👤' : '🤖'}
                    </div>
                    <div className="message-content">
                      <p>{message.content}</p>
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="message assistant">
                    <div className="message-avatar">🤖</div>
                    <div className="message-content">
                      <div className="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="input-area">
            <div className="input-wrapper">
              <textarea
                ref={textareaRef}
                className="query-input"
                placeholder="Ask me anything... (Ctrl+Enter to send)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={handleKeyPress}
              />
              <button
                className="send-btn"
                onClick={sendQuery}
                disabled={loading || !query.trim()}
                title="Ctrl+Enter to send"
              >
                <span>↑</span>
              </button>
            </div>
            <p className="input-hint">Press Ctrl+Enter to send your message</p>
          </div>
        </main>

        {/* Right Sidebar - Similarity Scores */}
        {response && response.sources && response.sources.length > 0 && (
          <aside className="similarity-sidebar">
            <div className="sidebar-header">
              <h2>Similarity Scores</h2>
              <span className="source-count">{response.sources.length} sources</span>
            </div>
            <div className="similarity-list">
              {response.sources.map((src, index) => (
                <div key={index} className="similarity-item">
                  <div className="similarity-info">
                    <h4>{src.title}</h4>
                  </div>
                  <div className="similarity-score">
                    <div className="score-bar-container">
                      <div 
                        className={`score-bar score-${src.score > 0.8 ? 'high' : src.score > 0.6 ? 'medium' : 'low'}`}
                        style={{ width: `${src.score * 100}%` }}
                      ></div>
                    </div>
                    <span className="score-percentage">{Math.round(src.score * 100)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
