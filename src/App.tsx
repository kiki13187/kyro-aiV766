import { useState, useRef, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { 
  Send, 
  Bot, 
  User, 
  Settings, 
  Cpu, 
  Terminal, 
  ChevronRight, 
  Sparkles,
  Zap,
  Code2,
  Plus,
  Box,
  Lock,
  LogOut,
  Server,
  Command,
  Copy,
  Check,
  ShieldCheck,
  Activity
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface UserData {
  id: number;
  username: string;
}

interface VPSStep {
  id: number;
  cmd: string;
  desc: string;
}

interface VPSData {
  title: string;
  steps: VPSStep[];
  scripts: Record<string, string>;
}

type View = "chat" | "vps";

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("kyro_token"));
  const [activeView, setActiveView] = useState<View>("chat");
  
  // Auth Form State
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Chat State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // VPS State
  const [vpsData, setVpsData] = useState<VPSData | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      // Decode user from token or fetch profile if needed
      // Simple decode for now (username is in payload)
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUser({ id: payload.id, username: payload.username });
        setMessages([
          {
            id: "system-1",
            role: "assistant",
            content: `**Uplink established.** Welcome back, \`${payload.username}\`. Kyro Code Specialist is ready for synchronization.`,
            timestamp: new Date(),
          }
        ]);
      } catch (e) {
        handleLogout();
      }
    }
  }, [token]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleLogout = () => {
    localStorage.removeItem("kyro_token");
    setToken(null);
    setUser(null);
    setActiveView("chat");
  };

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Authentication failed");

      if (authMode === "login") {
        localStorage.setItem("kyro_token", data.token);
        setToken(data.token);
      } else {
        setAuthMode("login");
        setAuthError("Registration successful. Please login.");
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !token) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) throw new Error("Failed to fetch response");

      const data = await response.json();
      const aiContent = data.choices[0]?.message?.content || "Connection error. Please retry.";

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: aiContent,
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "System alert: External communication node failure. Please verify your authentication or Mistral API key.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchVPSData = async () => {
    if (!token) return;
    try {
      const resp = await fetch("/api/vps/setup", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await resp.json();
      setVpsData(data);
    } catch (err) {
      console.error("VPS Data Fetch Error:", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(text);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-kyro-bg flex items-center justify-center p-6 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-kyro-accent/5 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-kyro-accent/5 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: "2s" }} />
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-kyro-surface border border-kyro-border p-8 rounded-2xl shadow-2xl relative z-10"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-kyro-accent flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(0,255,156,0.3)]">
              <Cpu className="text-kyro-bg w-8 h-8" />
            </div>
            <h1 className="font-display font-bold text-3xl tracking-tight text-white uppercase italic">
              KYRO<span className="text-kyro-accent">.SECURE</span>
            </h1>
            <p className="text-kyro-text-muted text-xs uppercase tracking-widest mt-2 font-mono">End-to-End Encrypted Terminal</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-kyro-text-muted tracking-wider px-1">Operator ID</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-kyro-text-muted w-4 h-4" />
                <input 
                  type="text" 
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="USERNAME"
                  className="w-full bg-black/30 border border-kyro-border rounded-xl py-3 pl-10 pr-4 text-sm focus:border-kyro-accent transition-all focus:ring-1 focus:ring-kyro-accent/20 outline-none placeholder:text-white/10"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-kyro-text-muted tracking-wider px-1">Access Protocol</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-kyro-text-muted w-4 h-4" />
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/30 border border-kyro-border rounded-xl py-3 pl-10 pr-4 text-sm focus:border-kyro-accent transition-all focus:ring-1 focus:ring-kyro-accent/20 outline-none placeholder:text-white/10"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={authLoading}
              className="w-full py-4 bg-kyro-accent text-kyro-bg font-bold rounded-xl hover:bg-kyro-accent/90 active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(0,255,156,0.15)] mt-4 disabled:opacity-50 uppercase tracking-widest italic"
            >
              {authLoading ? "Synchronizing..." : (authMode === "login" ? "Execute Login" : "Initialize Account")}
            </button>
          </form>

          {authError && (
            <p className="text-red-400 text-[10px] text-center mt-4 font-mono font-bold uppercase tracking-wider bg-red-400/10 py-2 rounded border border-red-400/20">
              [Error] {authError}
            </p>
          )}

          <div className="mt-8 pt-6 border-t border-kyro-border flex flex-col items-center gap-4">
            <button 
              onClick={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setAuthError("");
              }}
              className="text-kyro-text-muted text-[10px] hover:text-kyro-accent transition-colors uppercase tracking-[0.2em] font-bold"
            >
              {authMode === "login" ? "// Create New Operator Node" : "// Switch To Login Protocol"}
            </button>
            <div className="flex gap-2 items-center opacity-30 grayscale">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[8px] uppercase font-mono tracking-widest">Biometric bypass disabled</span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-kyro-bg text-white font-sans selection:bg-kyro-accent/30 overflow-hidden">
      {/* Sidebar - Technical Rail */}
      <aside className="w-16 md:w-64 border-r border-kyro-border flex flex-col items-center py-6 gap-8 bg-kyro-surface/50 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3 px-4">
          <div className="w-10 h-10 rounded-xl bg-kyro-accent flex items-center justify-center shadow-[0_0_20px_rgba(0,255,156,0.2)]">
            <Cpu className="text-kyro-bg w-6 h-6" />
          </div>
          <span className="hidden md:block font-display font-bold text-xl tracking-tight italic">
            KYRO<span className="text-kyro-accent">.AI</span>
          </span>
        </div>

        <nav className="flex-1 w-full px-3 flex flex-col gap-2">
          <button 
            onClick={() => setActiveView("chat")}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full group ${
              activeView === "chat" ? "bg-white/5 text-kyro-accent border border-white/10" : "text-kyro-text-muted hover:text-white hover:bg-white/5"
            }`}
          >
            <Terminal className="w-5 h-5 shrink-0" />
            <span className="hidden md:block text-sm font-medium">Chat Terminal</span>
          </button>
          
          <button 
            onClick={() => {
              setActiveView("vps");
              fetchVPSData();
            }}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full group ${
              activeView === "vps" ? "bg-white/5 text-kyro-accent border border-white/10" : "text-kyro-text-muted hover:text-white hover:bg-white/5"
            }`}
          >
            <Server className="w-5 h-5 shrink-0" />
            <span className="hidden md:block text-sm font-medium">VPS Dashboard</span>
          </button>
          
          <div className="mt-8 mb-2 px-3 hidden md:block">
            <span className="text-[10px] uppercase tracking-widest text-kyro-text-muted font-bold">Code Sandbox</span>
          </div>
          
          <button className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 text-kyro-text-muted hover:text-white transition-all w-full group">
            <Code2 className="w-5 h-5 shrink-0 group-hover:text-kyro-accent" />
            <span className="hidden md:block text-sm truncate">Main Kernel</span>
          </button>
          <button className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 text-kyro-text-muted hover:text-white transition-all w-full group">
            <Box className="w-5 h-5 shrink-0 group-hover:text-kyro-accent" />
            <span className="hidden md:block text-sm truncate">Module Sandbox</span>
          </button>
        </nav>

        <div className="px-3 w-full flex flex-col gap-2">
          <div className="hidden md:flex items-center gap-2 p-3 bg-black/30 rounded-lg border border-kyro-border">
            <div className="w-2 h-2 rounded-full bg-kyro-accent" />
            <span className="text-[10px] uppercase font-mono tracking-wider truncate">{user?.username}</span>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 p-3 rounded-lg hover:bg-red-500/10 text-kyro-text-muted hover:text-red-400 transition-all w-full"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="hidden md:block text-sm">Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative min-w-0">
        {activeView === "chat" ? (
          <>
            {/* Chat Header */}
            <header className="h-16 border-b border-kyro-border flex items-center justify-between px-6 bg-kyro-bg/80 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-kyro-accent animate-pulse shadow-[0_0_8px_var(--color-kyro-accent)]" />
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-kyro-text-muted">Kyro Uplink Mode: Mistral-Tiny // Secure</span>
              </div>
              <div className="flex gap-4">
                <div className="hidden sm:flex items-center gap-4 text-[10px] uppercase tracking-widest text-kyro-text-muted">
                  <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> 23ms latency</span>
                  <span className="flex items-center gap-1"><Sparkles className="w-3 h-3" /> Ultra Optimized</span>
                </div>
              </div>
            </header>

            {/* Chat Messages */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 scroll-smooth custom-scrollbar"
            >
              <div className="max-w-4xl mx-auto space-y-8 pb-12">
                <AnimatePresence initial={false}>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-4 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                    >
                      <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                        message.role === "assistant" 
                          ? "bg-kyro-accent/10 border border-kyro-accent/30 text-kyro-accent" 
                          : "bg-white/10 border border-white/20 text-white"
                      }`}>
                        {message.role === "assistant" ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                      </div>
                      <div className={`flex flex-col gap-1 max-w-[85%] ${message.role === "user" ? "items-end" : ""}`}>
                        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                          message.role === "assistant"
                            ? "bg-kyro-surface border border-kyro-border text-white/90 shadow-lg markdown-body"
                            : "bg-kyro-accent text-kyro-bg font-bold italic"
                        }`}>
                          {message.role === "assistant" ? (
                            <ReactMarkdown>{message.content}</ReactMarkdown>
                          ) : (
                            message.content
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-kyro-text-muted lowercase px-1 opacity-50">
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                {isLoading && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex gap-4"
                  >
                    <div className="w-8 h-8 rounded-lg bg-kyro-accent/10 border border-kyro-accent/30 text-kyro-accent flex items-center justify-center">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div className="flex gap-1.5 items-center px-4 py-3 bg-kyro-surface border border-kyro-border rounded-2xl">
                      <div className="w-1.5 h-1.5 bg-kyro-accent rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-1.5 h-1.5 bg-kyro-accent rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-1.5 h-1.5 bg-kyro-accent rounded-full animate-bounce" />
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Chat Input */}
            <div className="p-6 border-t border-kyro-border bg-gradient-to-t from-kyro-bg to-transparent">
              <div className="max-w-4xl mx-auto">
                <form 
                  onSubmit={handleSubmit}
                  className="relative group"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Enter command for system synchronization..."
                    className="w-full bg-kyro-surface border border-kyro-border rounded-xl py-4 pl-4 pr-14 text-sm focus:outline-none focus:border-kyro-accent transition-all placeholder:text-kyro-text-muted focus:ring-1 focus:ring-kyro-accent/20"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="absolute right-2 top-2 bottom-2 w-10 bg-kyro-accent text-kyro-bg rounded-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 shadow-[0_0_15px_rgba(0,255,156,0.2)]"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <div className="mt-3 flex items-center justify-center gap-4">
                  <p className="text-[10px] text-kyro-text-muted font-mono uppercase tracking-widest text-center">
                    Transmit link secure // ID: {user?.id} // Node: Global-Mistral
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col p-8 overflow-y-auto custom-scrollbar">
            <div className="max-w-5xl mx-auto w-full space-y-12">
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-kyro-accent">
                    <Server className="w-5 h-5" />
                    <span className="text-[10px] uppercase font-bold tracking-widest font-mono">Infrastructure Management</span>
                  </div>
                  <h2 className="text-4xl font-display font-bold italic tracking-tight">VPS.<span className="text-kyro-accent">SETUP</span></h2>
                  <p className="text-kyro-text-muted text-sm max-w-xl">Automated optimization protocols for Ubuntu environments. Secure, hardened, and performance-tuned.</p>
                </div>
                <div className="flex gap-4">
                  <div className="p-4 bg-kyro-surface border border-kyro-border rounded-xl flex items-center gap-4">
                    <Activity className="w-8 h-8 text-kyro-accent" />
                    <div>
                      <div className="text-[8px] uppercase tracking-widest text-kyro-text-muted">Global Status</div>
                      <div className="text-sm font-bold uppercase italic">Operational</div>
                    </div>
                  </div>
                </div>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Steps Section */}
                <div className="lg:col-span-2 space-y-6">
                  <h3 className="text-xs uppercase tracking-widest font-bold text-white/50 px-1 flex items-center gap-2">
                    <Terminal className="w-4 h-4" /> Sequential Command Pipeline
                  </h3>
                  {vpsData?.steps.map((step) => (
                    <motion.div 
                      key={step.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-kyro-surface border border-kyro-border rounded-xl p-6 group hover:border-kyro-accent/50 transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex gap-4">
                          <span className="w-8 h-8 rounded-lg bg-kyro-accent/10 border border-kyro-accent/30 text-kyro-accent flex items-center justify-center font-mono font-bold text-xs shrink-0">
                            {step.id < 10 ? `0${step.id}` : step.id}
                          </span>
                          <div className="space-y-3">
                            <p className="text-sm text-white/90 font-medium">{step.desc}</p>
                            <div className="relative group/cmd w-full">
                              <code className="block bg-black/40 p-4 pr-12 rounded-lg font-mono text-xs text-kyro-accent border border-white/5 overflow-x-auto whitespace-nowrap">
                                {step.cmd}
                              </code>
                              <button 
                                onClick={() => copyToClipboard(step.cmd)}
                                className="absolute right-2 top-2 bottom-2 w-8 flex items-center justify-center text-kyro-text-muted hover:text-white bg-black/20 rounded backdrop-blur-sm transition-all"
                              >
                                {copiedCmd === step.cmd ? <Check className="w-4 h-4 text-kyro-accent" /> : <Copy className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Right Rail - Quick Scripts */}
                <div className="space-y-8">
                  <div className="bg-kyro-accent/5 border border-kyro-accent/20 rounded-2xl p-6 space-y-6">
                    <h3 className="text-xs uppercase tracking-widest font-bold text-kyro-accent flex items-center gap-2 italic">
                      <Zap className="w-4 h-4" /> Instant Protocols
                    </h3>
                    
                    <div className="space-y-4">
                      {Object.entries(vpsData?.scripts || {}).map(([name, script]) => (
                        <div key={name} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">Protocol: {name}</span>
                            <button 
                              onClick={() => copyToClipboard(script)}
                              className="text-[8px] uppercase tracking-widest font-bold text-kyro-accent hover:underline"
                            >
                              Copy all
                            </button>
                          </div>
                          <div className="p-3 bg-black/40 rounded-lg border border-white/5 font-mono text-[10px] text-white/60 leading-relaxed overflow-hidden text-ellipsis">
                            {script}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-kyro-surface border border-dashed border-kyro-border rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <Command className="w-5 h-5 text-kyro-text-muted" />
                      <span className="text-xs font-bold uppercase tracking-widest italic">Kyro CLI</span>
                    </div>
                    <p className="text-[10px] text-kyro-text-muted leading-relaxed mb-4">
                      Deploy these commands sequentially for an optimized, production-ready Ubuntu VPS environment. PM2 and Docker integration included by default.
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-kyro-accent uppercase font-mono font-bold tracking-wider">
                      <ShieldCheck className="w-4 h-4" /> Hardened Kernel v2.0
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}


