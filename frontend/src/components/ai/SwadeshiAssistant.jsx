import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Send,
  User,
  Leaf,
  ShoppingBag,
  Palette,
  MapPin,
  ArrowUpRight,
  RotateCcw,
  Globe,
  Heart,
  Flower2,
} from "lucide-react";

import { aiService } from "../../services/aiService";
import { getApiErrorMessage } from "../../services/api";
import "./SwadeshiAssistant.css";

const suggestions = [
  {
    icon: ShoppingBag,
    title: "Discover Indian products",
    question: "Recommend handcrafted silk sarees or pottery",
  },
  {
    icon: Leaf,
    title: "Brass & metal crafts",
    question: "Show me traditional Dokra brass crafts from West Bengal",
  },
  {
    icon: Palette,
    title: "Explore traditional crafts",
    question: "Tell me about Jaipur Blue Pottery and folk paintings",
  },
  {
    icon: MapPin,
    title: "Explore by region",
    question: "What crafts are available from Tamil Nadu and Gujarat?",
  },
];

function SwadeshiAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);
  const messageIdRef = useRef(0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMessage = {
      id: ++messageIdRef.current,
      role: "user",
      text: trimmed,
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const response = await aiService.askAssistant(trimmed);
      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          role: "assistant",
          response,
        },
      ]);
    } catch (err) {
      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-err`,
          role: "assistant",
          response: {
            heading: "Unable to reach Swadeshi Assistant",
            text: getApiErrorMessage(err, "Please try again in a moment or browse our Discover marketplace."),
            items: [],
            footer: "You can explore all crafts directly on the Shop page.",
          },
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setInput("");
    setIsTyping(false);
  };

  return (
    <section className="swadeshi-ai-section" id="swadeshi-ai">
      <div className="ai-background-orb ai-orb-one" />
      <div className="ai-background-orb ai-orb-two" />
      <div className="ai-background-grid" />

      <div className="swadeshi-ai-container">
        <motion.div
          className="ai-section-heading"
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className="ai-eyebrow">YOUR PERSONAL SWADESHI GUIDE</span>
          <h2>
            Meet your
            <br />
            <span>Swadeshi Assistant.</span>
          </h2>
          <p>
            Search live crafts, discover regional specialties, and connect with verified Indian artisans.
          </p>
        </motion.div>

        <motion.div
          className="swadeshi-ai-window"
          initial={{ opacity: 0, y: 35, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="ai-chat-header">
            <div className="ai-header-brand">
              <div>
                <h3>Swadeshi Craft Guide</h3>
                <span className="ai-online-status">
                  <span className="ai-online-dot" />
                  Connected to live catalog
                </span>
              </div>
            </div>

            <div className="ai-header-actions">
              <span className="ai-powered-label">
                <Globe size={12} />
                INDIA FIRST
              </span>

              <button
                className="ai-clear-button"
                type="button"
                onClick={clearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          <div className="ai-chat-body">
            <AnimatePresence mode="wait">
              {messages.length === 0 ? (
                <motion.div
                  className="ai-welcome-screen"
                  key="welcome"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="ai-welcome-icon">
                    <div className="ai-welcome-ring ai-ring-one" />
                    <div className="ai-welcome-ring ai-ring-two" />
                    <div className="ai-welcome-center">
                      <Flower2 size={34} />
                    </div>
                  </div>

                  <span className="ai-welcome-label">NAMASTE! WELCOME TO SWADESHI</span>

                  <h3>
                    What would you
                    <br />
                    <span>love to discover?</span>
                  </h3>

                  <p>
                    Ask about Indian handicrafts, regional art forms, gift ideas, or marketplace guidance.
                  </p>

                  <div className="ai-suggestion-grid">
                    {suggestions.map((item, index) => {
                      const Icon = item.icon;
                      return (
                        <motion.button
                          type="button"
                          className="ai-suggestion-card"
                          key={item.title}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          whileHover={{ y: -5 }}
                          onClick={() => sendMessage(item.question)}
                        >
                          <span className="ai-suggestion-icon">
                            <Icon size={19} />
                          </span>
                          <span className="ai-suggestion-text">{item.title}</span>
                          <ArrowUpRight size={16} className="ai-suggestion-arrow" />
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="ai-welcome-footer">
                    <Leaf size={14} />
                    Discover local. Support Indian. Celebrate handmade.
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  className="ai-message-list"
                  key="conversation"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      className={`ai-message-row ${message.role}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="ai-message-avatar">
                        {message.role === "assistant" ? <Flower2 size={16} /> : <User size={16} />}
                      </div>

                      <div className="ai-message-content">
                        <span className="ai-message-author">
                          {message.role === "assistant" ? "SWADESHI ASSISTANT" : "YOU"}
                        </span>

                        {message.role === "user" ? (
                          <div className="ai-user-bubble">{message.text}</div>
                        ) : (
                          <div className="ai-bot-bubble">
                            <h4>{message.response.heading}</h4>
                            <p>{message.response.text}</p>

                            {Array.isArray(message.response.items) && message.response.items.length > 0 && (
                              <ul>
                                {message.response.items.map((item, idx) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
                            )}

                            {Array.isArray(message.response.products) && message.response.products.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-3">
                                {message.response.products.map((p) => (
                                  <Link
                                    key={p._id}
                                    to={`/product/${p.slug || p._id}`}
                                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#E8F0EB] text-[#164C3A] hover:bg-[#164C3A] hover:text-white transition-colors"
                                  >
                                    View {p.title} →
                                  </Link>
                                ))}
                              </div>
                            )}

                            {message.response.footer && (
                              <div className="ai-response-footer">
                                <Flower2 size={14} />
                                {message.response.footer}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}

                  {isTyping && (
                    <motion.div
                      className="ai-message-row assistant"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <div className="ai-message-avatar">
                        <Flower2 size={16} />
                      </div>
                      <div className="ai-typing-bubble">
                        <span />
                        <span />
                        <span />
                      </div>
                    </motion.div>
                  )}

                  <div ref={bottomRef} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="ai-chat-footer">
            {messages.length > 0 && (
              <div className="ai-chat-footer-note">
                <Flower2 size={12} />
                Continue exploring India&apos;s treasures
              </div>
            )}

            <form
              className="ai-input-area"
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage(input);
              }}
            >
              <input
                type="text"
                placeholder="Ask me about Indian products, crafts..."
                value={input}
                onChange={(event) => setInput(event.target.value)}
                aria-label="Ask the Swadeshi assistant"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </form>

            <p className="ai-disclaimer">
              <Leaf size={12} />
              Designed to celebrate Indian products and local craftsmanship.
            </p>
          </div>
        </motion.div>

        <motion.div
          className="ai-bottom-values"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <Heart size={17} />
            <span>Support Local Artisans</span>
          </div>
          <div>
            <Leaf size={17} />
            <span>Choose Conscious Living</span>
          </div>
          <div>
            <Globe size={17} />
            <span>Celebrate Indian Heritage</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default SwadeshiAssistant;
