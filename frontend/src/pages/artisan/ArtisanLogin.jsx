import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Store, ArrowLeft, Lock, Mail } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { authService } from "../../services/authService";
import { getApiErrorMessage } from "../../services/api";
import "./ArtisanLogin.css";

function ArtisanLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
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

    try {
      setLoading(true);
      const data = await authService.login({ email, password });

      if (!data.user) {
        throw new Error("Invalid login response from server.");
      }

      const role = data.user.role || data.user.accountType;
      if (role !== "artisan") {
        throw new Error(
          "This account is not registered as an artisan. Please use the Customer Login page."
        );
      }

      login(data.user, data.artisan || null);
      const requestedPath = location.state?.from?.pathname;
      const destination = requestedPath?.startsWith("/artisan")
        ? requestedPath
        : "/artisan/dashboard";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="artisan-login-page">
      <Link to="/" className="artisan-login-back">
        <ArrowLeft size={18} />
        Back to SWADESHI
      </Link>

      <div className="artisan-login-card">
        <div className="artisan-login-icon">
          <Store size={30} />
        </div>

        <span className="artisan-login-eyebrow">YOUR CRAFT. YOUR BUSINESS.</span>
        <h1>Welcome Back, Artisan</h1>
        <p className="artisan-login-description">
          Sign in to manage your studio, products, fulfillment, and earnings.
        </p>

        {error && (
          <div className="artisan-login-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="artisan-email">Email Address</label>
          <div className="artisan-input-wrap">
            <Mail size={18} />
            <input
              id="artisan-email"
              type="email"
              name="email"
              placeholder="Enter your registered email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="username"
              required
            />
          </div>

          <label htmlFor="artisan-password">Password</label>
          <div className="artisan-input-wrap">
            <Lock size={18} />
            <input
              id="artisan-password"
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
              className="artisan-password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="artisan-login-options">
            <Link to="/forgot-password">Forgot Password?</Link>
          </div>

          <button type="submit" className="artisan-login-submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In to Your Studio"}
          </button>
        </form>

        <div className="artisan-login-footer">
          New to SWADESHI? <Link to="/artisan/register">Register as an Artisan</Link>
        </div>

        <div className="artisan-customer-link">
          Are you a customer? <Link to="/login">Customer Login</Link>
        </div>
      </div>
    </div>
  );
}

export default ArtisanLogin;
