'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Trash2, Loader } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

interface Message {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
  confidence?: number
  sources?: string[]
  followUpSuggestions?: string[]
  metadata?: {
    conversation_context?: string
    topics_covered?: string[]
  }
}

interface AgentResponse {
  response: string
  confidence: number
  sources: string[]
  metadata: {
    conversation_context: string
    topics_covered: string[]
    follow_up_suggestions: string[]
  }
}

const SUGGESTED_QUESTIONS = [
  "What is Shreyas Kapale's professional background?",
  "What are Shreyas's key skills and expertise?",
  "Tell me about Shreyas's recent projects",
  "How can I contact Shreyas?",
  "What is Shreyas's education background?",
]

const AGENT_ID = '69007be1fef584c61b5cec91'

function TypingIndicator() {
  return (
    <div className="flex gap-1 items-center">
      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 animate-fade-in`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-lg ${
          isUser
            ? 'bg-blue-600 text-white rounded-br-none'
            : 'bg-gray-100 text-gray-900 rounded-bl-none'
        }`}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>
        <div className={`text-xs mt-2 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>

        {!isUser && message.confidence !== undefined && (
          <div className="mt-3 pt-2 border-t border-gray-200 text-xs text-gray-600">
            <div className="flex items-center gap-1 mb-1">
              <span className="font-semibold">Confidence:</span>
              <span>{(message.confidence * 100).toFixed(0)}%</span>
            </div>

            {message.sources && message.sources.length > 0 && (
              <div className="mb-2">
                <span className="font-semibold">Sources:</span>
                <div className="ml-2 text-gray-500">
                  {message.sources.map((source, i) => (
                    <div key={i}>{source}</div>
                  ))}
                </div>
              </div>
            )}

            {message.followUpSuggestions && message.followUpSuggestions.length > 0 && (
              <div>
                <div className="font-semibold mb-1">Follow-up questions:</div>
                <div className="space-y-1">
                  {message.followUpSuggestions.slice(0, 2).map((suggestion, i) => (
                    <div key={i} className="text-blue-600 hover:text-blue-700 cursor-pointer">
                      • {suggestion}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showWelcome, setShowWelcome] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const sendMessage = async (text: string) => {
    if (!text.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: text,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setShowWelcome(false)
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          agent_id: AGENT_ID,
          conversation_history: messages.map((m) => ({
            type: m.type,
            content: m.content,
          })),
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const agentResponse = data.response as AgentResponse
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: agentResponse.response,
          timestamp: new Date(),
          confidence: agentResponse.confidence,
          sources: agentResponse.sources,
          followUpSuggestions: agentResponse.metadata?.follow_up_suggestions,
          metadata: agentResponse.metadata,
        }
        setMessages((prev) => [...prev, assistantMessage])
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content:
            "I couldn't find information about that topic. Please try asking about Shreyas's background, skills, projects, education, or contact information.",
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: 'An error occurred while processing your request. Please try again.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestedQuestion = (question: string) => {
    sendMessage(question)
  }

  const clearChat = () => {
    setMessages([])
    setShowWelcome(true)
    setInput('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 lg:px-6 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Shreyas Kapale
            </h1>
            <p className="text-gray-600 text-sm mt-1">Personal Website Assistant</p>
          </div>
          {messages.length > 0 && (
            <Button
              onClick={clearChat}
              variant="outline"
              size="sm"
              className="flex items-center gap-2 border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              <Trash2 size={16} />
              <span className="hidden sm:inline">Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 overflow-hidden" ref={scrollRef}>
        <div className="max-w-4xl mx-auto w-full px-4 lg:px-6 py-8">
          {showWelcome ? (
            <div className="text-center py-12">
              <div className="mb-8">
                <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full mx-auto mb-6"></div>
                <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-3">
                  Welcome to Shreyas's Portfolio
                </h2>
                <p className="text-gray-600 text-lg max-w-md mx-auto">
                  Ask me anything about Shreyas's background, skills, projects, education, or how to get in touch.
                </p>
              </div>

              <div className="mt-10 mb-4">
                <p className="text-gray-600 text-sm font-semibold mb-4">Suggested questions:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto">
                  {SUGGESTED_QUESTIONS.map((question, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestedQuestion(question)}
                      className="p-3 bg-white border border-gray-200 rounded-lg text-left text-sm text-gray-700 hover:border-blue-500 hover:bg-blue-50 transition-colors duration-200"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {loading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-gray-100 rounded-lg rounded-bl-none px-4 py-3">
                    <TypingIndicator />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 px-4 lg:px-6 py-4 shadow-lg">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="flex gap-3">
            <Input
              type="text"
              placeholder="Ask about Shreyas's background, skills, projects..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className="flex-1 border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              {loading ? <Loader size={18} className="animate-spin" /> : <Send size={18} />}
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
