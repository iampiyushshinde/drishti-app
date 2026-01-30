import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Lock } from "lucide-react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PasswordGate({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    // Check if already authenticated AND has email stored
    const auth = localStorage.getItem("drishti_access");
    const storedEmail = localStorage.getItem("drishti_user_email");
    
    // Must have both access granted AND a valid email
    if (auth === "granted" && storedEmail && storedEmail.includes("@")) {
      setIsAuthenticated(true);
    } else {
      // Clear any partial auth state
      localStorage.removeItem("drishti_access");
      localStorage.removeItem("drishti_user_email");
    }
    setLoading(false);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    if (!email) {
      setError("Please enter your email");
      return;
    }
    
    try {
      await axios.post(`${API}/verify-password`, { email, password });
      localStorage.setItem("drishti_access", "granted");
      localStorage.setItem("drishti_user_email", email);
      setIsAuthenticated(true);
    } catch (err) {
      setError("Invalid password");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    return children;
  }

  return (
    <div className="min-h-screen bg-[#030303] flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>
            Drishti
          </h1>
          <p className="text-zinc-500 text-sm">Sign in to access dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 bg-white/5 border-white/10 text-white placeholder:text-zinc-600"
            autoFocus
          />
          
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          
          {error && (
            <p className="text-red-400 text-sm text-center">{error}</p>
          )}

          <Button 
            type="submit"
            className="w-full h-12 rounded-lg bg-white text-black font-medium hover:bg-zinc-200"
          >
            Sign In
          </Button>
        </form>

        <p className="text-center mt-6 text-zinc-600 text-xs">
          Don&apos;t have access? <a href="/" className="text-blue-400 hover:underline">Request access</a>
        </p>
      </div>
    </div>
  );
}
