import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MessageSquare, Send, X } from 'lucide-react';

const API_BASE = 'http://localhost:5000';

export default function Chatbot({ weatherContext }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([{ text: "Hi! I'm your Weather AI. Ask me about the current conditions!", isBot: true }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if(isOpen) scrollToBottom();
  }, [messages, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    const userMsg = input.trim();
    setMessages(prev => [...prev, { text: userMsg, isBot: false }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/api/chat`, {
        message: userMsg,
        weather_context: weatherContext || {}
      });
      setMessages(prev => [...prev, { text: res.data.response, isBot: true }]);
    } catch (err) {
      setMessages(prev => [...prev, { text: "Sorry, I couldn't connect right now. 🌧️", isBot: true }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed', bottom: '30px', right: '30px',
          width: '60px', height: '60px', borderRadius: '50%',
          background: 'var(--accent-1)', color: '#fff',
          display: isOpen ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(56, 189, 248, 0.4)', border: 'none', cursor: 'pointer', zIndex: 1000
        }}
      >
        <MessageSquare size={28} />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div style={{
          position: 'fixed', bottom: '30px', right: '30px',
          width: '350px', height: '500px',
          background: 'rgba(15, 23, 42, 0.95)', border: '1px solid var(--glass-border)',
          borderRadius: '20px', display: 'flex', flexDirection: 'column',
          boxShadow: '0 10px 40px rgba(0,0,0,0.5)', zIndex: 1001, backdropFilter: 'blur(20px)'
        }}>
          {/* Header */}
          <div style={{ padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(56,189,248,0.1)', borderRadius: '20px 20px 0 0' }}>
            <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)' }}>
              <MessageSquare size={18} color="var(--accent-1)"/> Weather AI
            </h4>
            <button onClick={() => setIsOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }} className="scroll-hide">
            {messages.map((msg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: msg.isBot ? 'flex-start' : 'flex-end' }}>
                <div style={{
                  maxWidth: '80%', padding: '10px 15px', borderRadius: '15px',
                  background: msg.isBot ? 'rgba(255,255,255,0.05)' : 'var(--accent-1)',
                  color: '#fff', fontSize: '0.95rem', lineHeight: '1.4',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }}>
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>Thinking...</div>}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} style={{ padding: '15px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', gap: '10px' }}>
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about the weather..."
              style={{
                flex: 1, padding: '10px 15px', borderRadius: '10px',
                background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff', outline: 'none'
              }}
            />
            <button type="submit" disabled={!input.trim() || loading} style={{
              background: 'var(--accent-1)', color: '#fff', border: 'none',
              borderRadius: '10px', width: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: (!input.trim() || loading) ? 'not-allowed' : 'pointer', opacity: (!input.trim() || loading) ? 0.5 : 1
            }}>
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
