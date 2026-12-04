import { useEffect, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL ||
  'https://biographies-restoration-lenses-exciting.trycloudflare.com';

function createMessage(message, sender) {
  return {
    message,
    sender,
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
  };
}

function ChatInput({ chatMessages, setChatMessages, setIsTyping }) {
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  async function sendMessage(event) {
    event?.preventDefault();
    const userMessage = inputText.trim();
    if (!userMessage || isSending) return;

    setChatMessages((messages) => [...messages, createMessage(userMessage, 'user')]);
    setInputText('');
    setIsSending(true);
    setIsTyping(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, history: chatMessages }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || 'Gagal menghubungi chatbot.');
      }

      setChatMessages((messages) => [...messages, createMessage(data.response, 'robot')]);
    } catch (error) {
      console.error('Chatbot Error:', error);
      setChatMessages((messages) => [
        ...messages,
        createMessage(`Maaf, chatbot sedang mengalami gangguan: ${error.message}`, 'robot'),
      ]);
    } finally {
      setIsSending(false);
      setIsTyping(false);
    }
  }

  return (
    <form className="chat-input-container" onSubmit={sendMessage}>
      <input
        aria-label="Pesan untuk NORXY"
        placeholder="Kirim pesan ke NORXY"
        onChange={(event) => setInputText(event.target.value)}
        value={inputText}
        className="chat-input"
      />
      <button className="send-button" type="submit" disabled={isSending || !inputText.trim()}>
        Kirim
      </button>
    </form>
  );
}

function TypingIndicator() {
  return (
    <div className="typing-indicator" aria-label="NORXY sedang mengetik">
      <img src={`${import.meta.env.BASE_URL}Robot.png`} className="typing-profile" alt="NORXY" />
      <div className="typing-bubble" aria-hidden="true">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-label">Mengetik...</span>
      </div>
    </div>
  );
}

function ChatMessage({ message, sender }) {
  const isRobot = sender === 'robot';
  return (
    <div className={isRobot ? 'chat-message-robot' : 'chat-message-user'}>
      {isRobot && (
        <img src={`${import.meta.env.BASE_URL}Robot.png`} className="chat-message-profile" alt="NORXY" />
      )}
      <div className="chat-message-text">{message}</div>
      {!isRobot && (
        <img src={`${import.meta.env.BASE_URL}user.png`} className="chat-message-profile" alt="Pengguna" />
      )}
    </div>
  );
}

function ChatMessages({ chatMessages, isTyping }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [chatMessages, isTyping]);

  return (
    <div className="chat-messages-container" ref={containerRef} aria-live="polite">
      {chatMessages.map((chatMessage) => (
          <ChatMessage
            key={chatMessage.id}
            message={chatMessage.message}
            sender={chatMessage.sender}
          />
      ))}
      {isTyping && <TypingIndicator />}
    </div>
  );
}

export default function App() {
  const [chatMessages, setChatMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  return (
    <main className="app-container">
      <ChatMessages chatMessages={chatMessages} isTyping={isTyping} />
      <ChatInput
        chatMessages={chatMessages}
        setChatMessages={setChatMessages}
        setIsTyping={setIsTyping}
      />
    </main>
  );
}
