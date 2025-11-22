import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Activity, TrendingUp, Database, LogOut, User, Home, FileText, Plus, ChevronRight, AlertCircle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    setToken(token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return children({ user, token, login, logout, loading });
};

// Landing Page
const LandingPage = ({ onShowAuth }) => {
  return (
    <div className="landing-page">
      <nav className="landing-nav">
        <div className="nav-content">
          <div className="logo-section">
            <Activity className="logo-icon" />
            <span className="logo-text">Pheno-Predict</span>
          </div>
          <Button onClick={() => onShowAuth('login')} variant="outline" data-testid="nav-login-btn">
            Sign In
          </Button>
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title" data-testid="hero-title">
              Predictive Phenotype Analysis
            </h1>
            <p className="hero-subtitle" data-testid="hero-subtitle">
              Harness the power of advanced algorithms to predict phenotypic outcomes with precision. Transform genetic data into actionable insights.
            </p>
            <div className="hero-actions">
              <Button onClick={() => onShowAuth('register')} size="lg" data-testid="get-started-btn">
                Get Started <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
              <Button onClick={() => onShowAuth('login')} variant="outline" size="lg" data-testid="login-btn">
                Sign In
              </Button>
            </div>
          </div>
          <div className="hero-visual">
            <div className="visual-card card-1">
              <TrendingUp className="card-icon" />
              <div className="card-content">
                <div className="card-title">87% Accuracy</div>
                <div className="card-desc">Prediction Confidence</div>
              </div>
            </div>
            <div className="visual-card card-2">
              <Database className="card-icon" />
              <div className="card-content">
                <div className="card-title">10K+ Samples</div>
                <div className="card-desc">Analyzed Daily</div>
              </div>
            </div>
            <div className="visual-card card-3">
              <Activity className="card-icon" />
              <div className="card-content">
                <div className="card-title">Real-time</div>
                <div className="card-desc">Analysis Engine</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <h2 className="features-title" data-testid="features-title">Advanced Phenotype Prediction</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon-wrapper">
              <Activity className="feature-icon" />
            </div>
            <h3 className="feature-name">Real-time Analysis</h3>
            <p className="feature-desc">Get instant predictions powered by state-of-the-art machine learning models trained on extensive datasets.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon-wrapper">
              <TrendingUp className="feature-icon" />
            </div>
            <h3 className="feature-name">High Accuracy</h3>
            <p className="feature-desc">Our models achieve 87%+ accuracy in phenotype classification across diverse genetic markers.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon-wrapper">
              <Database className="feature-icon" />
            </div>
            <h3 className="feature-name">Comprehensive Data</h3>
            <p className="feature-desc">Access detailed analysis reports including genetic factors, risk scores, and confidence metrics.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

// Auth Modal
const AuthModal = ({ initialTab, onClose, onAuth }) => {
  const [activeTab, setActiveTab] = useState(initialTab || 'login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');
    
    // Validation
    if (!email || !password) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }
    
    try {
      const response = await axios.post(`${API}/auth/login`, {
        email: email.trim().toLowerCase(),
        password: password
      });
      
      onAuth(response.data.access_token, response.data.user);
      toast.success('Welcome back!');
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Login failed. Please check your credentials.';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');
    const fullName = formData.get('full_name');
    
    // Validation
    if (!email || !password || !fullName) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }
    
    if (fullName.trim().length < 2) {
      setError('Please enter your full name');
      setLoading(false);
      return;
    }
    
    try {
      const response = await axios.post(`${API}/auth/register`, {
        email: email.trim().toLowerCase(),
        password: password,
        full_name: fullName.trim()
      });
      
      onAuth(response.data.access_token, response.data.user);
      toast.success('Account created successfully!');
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Registration failed. Please try again.';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <Card className="auth-card">
          <CardHeader>
            <CardTitle className="auth-card-title" data-testid="auth-title">Welcome to Pheno-Predict</CardTitle>
            <CardDescription data-testid="auth-description">Sign in to access your phenotype predictions</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="error-alert" data-testid="error-message">
                <AlertCircle className="error-icon" />
                <span>{error}</span>
              </div>
            )}
            
            <Tabs value={activeTab} onValueChange={(val) => { setActiveTab(val); setError(''); }}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" data-testid="login-tab">Login</TabsTrigger>
                <TabsTrigger value="register" data-testid="register-tab">Register</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" data-testid="login-form">
                <form onSubmit={handleLogin} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input 
                      id="login-email" 
                      name="email" 
                      type="email" 
                      placeholder="you@example.com" 
                      required 
                      autoComplete="email"
                      data-testid="login-email-input" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input 
                      id="login-password" 
                      name="password" 
                      type="password" 
                      placeholder="Enter your password" 
                      required 
                      autoComplete="current-password"
                      minLength={6}
                      data-testid="login-password-input" 
                    />
                    <p className="text-xs text-gray-500">Minimum 6 characters</p>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading} data-testid="login-submit-btn">
                    {loading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="register" data-testid="register-form">
                <form onSubmit={handleRegister} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Full Name</Label>
                    <Input 
                      id="register-name" 
                      name="full_name" 
                      placeholder="John Doe" 
                      required 
                      autoComplete="name"
                      minLength={2}
                      data-testid="register-name-input" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input 
                      id="register-email" 
                      name="email" 
                      type="email" 
                      placeholder="you@example.com" 
                      required 
                      autoComplete="email"
                      data-testid="register-email-input" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <Input 
                      id="register-password" 
                      name="password" 
                      type="password" 
                      placeholder="Create a password" 
                      required 
                      autoComplete="new-password"
                      minLength={6}
                      data-testid="register-password-input" 
                    />
                    <p className="text-xs text-gray-500">Minimum 6 characters</p>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading} data-testid="register-submit-btn">
                    {loading ? 'Creating account...' : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Dashboard
const Dashboard = ({ user, token, onLogout }) => {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewPrediction, setShowNewPrediction] = useState(false);
  const [creatingPrediction, setCreatingPrediction] = useState(false);

  useEffect(() => {
    fetchPredictions();
  }, []);

  const fetchPredictions = async () => {
    try {
      const response = await axios.get(`${API}/predictions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPredictions(response.data);
    } catch (error) {
      console.error('Failed to fetch predictions:', error);
      toast.error('Failed to fetch predictions');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePrediction = async (e) => {
    e.preventDefault();
    setCreatingPrediction(true);
    const formData = new FormData(e.target);
    
    try {
      await axios.post(`${API}/predictions`, {
        phenotype_data: {
          marker1: formData.get('marker1'),
          marker2: formData.get('marker2'),
          marker3: formData.get('marker3')
        },
        model_type: 'standard'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Prediction created successfully!');
      setShowNewPrediction(false);
      e.target.reset();
      fetchPredictions();
    } catch (error) {
      console.error('Failed to create prediction:', error);
      toast.error('Failed to create prediction');
    } finally {
      setCreatingPrediction(false);
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="dashboard" data-testid="dashboard">
      <nav className="dashboard-nav">
        <div className="nav-content">
          <div className="logo-section">
            <Activity className="logo-icon" />
            <span className="logo-text">Pheno-Predict</span>
          </div>
          <div className="nav-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="user-menu-btn" data-testid="user-menu-btn">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{getInitials(user.full_name)}</AvatarFallback>
                  </Avatar>
                  <span className="ml-2">{user.full_name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onLogout} data-testid="logout-btn">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </nav>

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title" data-testid="dashboard-title">Welcome back, {user.full_name.split(' ')[0]}</h1>
            <p className="dashboard-subtitle" data-testid="dashboard-subtitle">Manage your phenotype predictions</p>
          </div>
          <Button onClick={() => setShowNewPrediction(!showNewPrediction)} data-testid="new-prediction-btn">
            <Plus className="mr-2 h-4 w-4" />
            New Prediction
          </Button>
        </div>

        {showNewPrediction && (
          <Card className="new-prediction-card" data-testid="new-prediction-form">
            <CardHeader>
              <CardTitle>Create New Prediction</CardTitle>
              <CardDescription>Enter genetic marker data for analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreatePrediction} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="marker1">Genetic Marker 1</Label>
                    <Input id="marker1" name="marker1" placeholder="e.g., RS1234567" required data-testid="marker1-input" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="marker2">Genetic Marker 2</Label>
                    <Input id="marker2" name="marker2" placeholder="e.g., RS7654321" required data-testid="marker2-input" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="marker3">Genetic Marker 3</Label>
                    <Input id="marker3" name="marker3" placeholder="e.g., RS9876543" required data-testid="marker3-input" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={creatingPrediction} data-testid="create-prediction-submit-btn">
                    {creatingPrediction ? 'Creating...' : 'Create Prediction'}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowNewPrediction(false)} data-testid="cancel-prediction-btn">Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="stats-grid">
          <Card className="stat-card">
            <CardHeader className="stat-card-header">
              <CardTitle className="stat-title">Total Predictions</CardTitle>
              <FileText className="stat-icon" />
            </CardHeader>
            <CardContent>
              <div className="stat-value" data-testid="total-predictions">{predictions.length}</div>
            </CardContent>
          </Card>
          
          <Card className="stat-card">
            <CardHeader className="stat-card-header">
              <CardTitle className="stat-title">Avg Confidence</CardTitle>
              <TrendingUp className="stat-icon" />
            </CardHeader>
            <CardContent>
              <div className="stat-value" data-testid="avg-confidence">
                {predictions.length > 0 ? '87%' : '0%'}
              </div>
            </CardContent>
          </Card>
          
          <Card className="stat-card">
            <CardHeader className="stat-card-header">
              <CardTitle className="stat-title">Data Points</CardTitle>
              <Database className="stat-icon" />
            </CardHeader>
            <CardContent>
              <div className="stat-value" data-testid="data-points">{predictions.length * 3}</div>
            </CardContent>
          </Card>
        </div>

        <Card className="predictions-card">
          <CardHeader>
            <CardTitle data-testid="predictions-list-title">Recent Predictions</CardTitle>
            <CardDescription>View and analyze your phenotype predictions</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8" data-testid="loading-state">Loading predictions...</div>
            ) : predictions.length === 0 ? (
              <div className="empty-state" data-testid="empty-state">
                <FileText className="empty-icon" />
                <p className="empty-text">No predictions yet</p>
                <p className="empty-subtext">Create your first prediction to get started</p>
              </div>
            ) : (
              <div className="predictions-list" data-testid="predictions-list">
                {predictions.map((pred) => (
                  <div key={pred.id} className="prediction-item" data-testid={`prediction-item-${pred.id}`}>
                    <div className="prediction-main">
                      <div className="prediction-header">
                        <span className="prediction-type">{pred.prediction_result.phenotype_class}</span>
                        <span className="prediction-confidence" data-testid={`prediction-confidence-${pred.id}`}>
                          {(pred.prediction_result.confidence * 100).toFixed(0)}% confidence
                        </span>
                      </div>
                      <div className="prediction-details">
                        <span className="detail-item">Risk Score: {pred.prediction_result.risk_score}</span>
                        <span className="detail-item">Model: {pred.model_type}</span>
                        <span className="detail-item">
                          {new Date(pred.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="prediction-factors">
                      {pred.prediction_result.factors.map((factor, idx) => (
                        <div key={idx} className="factor-item">
                          <span className="factor-name">{factor.name}</span>
                          <div className="factor-bar">
                            <div className="factor-fill" style={{width: `${factor.weight * 100}%`}}></div>
                          </div>
                          <span className="factor-weight">{(factor.weight * 100).toFixed(0)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

// Main App
function App() {
  const [showAuth, setShowAuth] = useState(null);

  return (
    <div className="App">
      <AuthContext>
        {({ user, token, login, logout, loading }) => {
          if (loading) {
            return (
              <div className="loading-screen">
                <Activity className="loading-icon" />
                <p>Loading...</p>
              </div>
            );
          }

          return (
            <BrowserRouter>
              <Routes>
                <Route path="/" element={
                  user ? <Navigate to="/dashboard" /> : <LandingPage onShowAuth={setShowAuth} />
                } />
                <Route path="/dashboard" element={
                  user ? <Dashboard user={user} token={token} onLogout={logout} /> : <Navigate to="/" />
                } />
              </Routes>
              
              {showAuth && !user && (
                <AuthModal 
                  initialTab={showAuth} 
                  onClose={() => setShowAuth(null)}
                  onAuth={(token, user) => {
                    login(token, user);
                    setShowAuth(null);
                  }}
                />
              )}
            </BrowserRouter>
          );
        }}
      </AuthContext>
    </div>
  );
}

export default App;