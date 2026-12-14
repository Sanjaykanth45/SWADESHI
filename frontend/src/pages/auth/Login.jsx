import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Leaf, ArrowRight } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { authService } from "../../services/authService";
import { getApiErrorMessage } from "../../services/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [formData, setFormData] = useState({
    email: location.state?.registeredEmail || "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.login({ email, password, rememberMe });
      if (!data.user) {
        throw new Error("The server did not return valid session user data.");
      }

      const loggedInUser = login(data.user, data.artisan || null);
      const requestedPath = location.state?.from?.pathname || location.state?.from;

      let destination = "/";
      if (requestedPath && typeof requestedPath === "string") {
        destination = requestedPath;
      } else if (loggedInUser.role === "artisan") {
        destination = "/artisan/dashboard";
      } else if (loggedInUser.role === "admin") {
        destination = "/admin/dashboard";
      }

      navigate(destination, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sw-login-page">
      <div className="login-container">
        <div className="login-visual">
          <div className="login-visual-content">
            <Link to="/" className="login-brand">
              <span className="login-brand-icon">S</span>
              <span>
                SWADESHI<span className="brand-dot">.</span>
              </span>
            </Link>

            <div className="login-message">
              <span className="login-tagline">PROUDLY INDIAN</span>
              <h1>Every purchase tells an Indian story.</h1>
              <p>
                Discover authentic Indian handicrafts, support verified local
                artisans, and bring timeless heritage home.
              </p>
            </div>

            <div className="login-quote">
              <Leaf size={20} />
              <span>Rooted in India. Made with love.</span>
            </div>
          </div>
        </div>

        <div className="login-form-section">
          <div className="login-form-wrapper">
            <div className="login-heading">
              <span className="login-welcome">WELCOME BACK</span>
              <h2>Sign in to your account</h2>
              <p>Continue your journey with SWADESHI.</p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="login-field">
                <label htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="login-field">
                <label htmlFor="password">Password</label>
                <div className="password-input-wrapper">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="login-options">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>

                <Link to="/forgot-password" className="forgot-link">
                  Forgot Password?
                </Link>
              </div>

              {error && (
                <p className="login-error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="login-submit-btn" disabled={loading}>
                {loading ? "Signing In..." : "Sign In"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="login-divider">
              <span>NEW TO SWADESHI?</span>
            </div>

            <p className="signup-prompt">
              Don&apos;t have an account? <Link to="/signup">Create Account</Link>
            </p>
            <p className="signup-prompt">
              Selling handicrafts? <Link to="/artisan/login">Artisan Seller Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
