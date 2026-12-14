import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, ShoppingBag, Leaf } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { authService } from "../../services/authService";
import { getApiErrorMessage } from "../../services/api";
import "./Signup.css";

const STRONG_PASS_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

function Signup() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleTermsChange = (e) => {
    const checked = e.target.checked;
    setFormData((prev) => ({ ...prev, agreeTerms: checked }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const termsAccepted = Boolean(formData.agreeTerms);

    if (formData.fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!STRONG_PASS_REGEX.test(formData.password)) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
      );
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!termsAccepted) {
      setError("Please accept the Terms and Conditions.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        accountType: "customer",
        agreeTerms: termsAccepted,
      });

      if (data.user) {
        login(data.user);
        navigate("/", { replace: true });
      } else {
        setSuccess("Account created successfully!");
        navigate("/login", {
          state: { registeredEmail: formData.email.trim().toLowerCase() },
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sw-signup-page">
      <div className="signup-container">
        <div className="signup-visual">
          <Link to="/" className="signup-brand">
            <span className="signup-brand-icon">S</span>
            <span>
              SWADESHI<span className="signup-brand-dot">.</span>
            </span>
          </Link>

          <div className="signup-visual-message">
            <span className="signup-tagline">PROUDLY INDIAN</span>
            <h1>Be a part of India&apos;s craft story.</h1>
            <p>
              Join a community that celebrates Indian craftsmanship,
              supports verified local artisans, and preserves living traditions.
            </p>

            <div className="signup-benefits">
              <div>
                <ShoppingBag size={19} />
                <span>Discover authentic Indian handicrafts</span>
              </div>
              <div>
                <Leaf size={19} />
                <span>Track orders and save favourite makers</span>
              </div>
              <div>
                <Leaf size={19} />
                <span>Support a sustainable Indian craft economy</span>
              </div>
            </div>
          </div>

          <div className="signup-bottom-text">Rooted in India. Made with love.</div>
        </div>

        <div className="signup-form-section">
          <div className="signup-form-wrapper">
            <div className="signup-heading">
              <span className="signup-welcome">JOIN THE COMMUNITY</span>
              <h2>Create your customer account</h2>
              <p>
                Want to sell handmade crafts?{" "}
                <Link to="/artisan/register" className="text-[#B85C38] font-semibold underline">
                  Register as an Artisan
                </Link>
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="signup-field">
                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  type="text"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="signup-field">
                <label htmlFor="signupEmail">Email Address</label>
                <input
                  id="signupEmail"
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="signup-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  placeholder="Enter your 10-digit phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                />
              </div>

              <div className="signup-field">
                <label htmlFor="signupPassword">Password</label>
                <div className="signup-password-wrapper">
                  <input
                    id="signupPassword"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Min 8 chars, upper, lower, number & symbol"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="signup-password-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="signup-field">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="signup-password-wrapper">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="signup-password-toggle"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="signup-terms">
                <input
                  id="agreeTerms"
                  type="checkbox"
                  name="agreeTerms"
                  checked={formData.agreeTerms}
                  onChange={handleTermsChange}
                  required
                />
                <label htmlFor="agreeTerms">
                  I agree to the <Link to="/about">Terms and Conditions</Link> and{" "}
                  <Link to="/about">Privacy Policy</Link>.
                </label>
              </div>

              {error && (
                <p className="signup-error" role="alert">
                  {error}
                </p>
              )}

              {success && (
                <p className="signup-success" role="status">
                  {success}
                </p>
              )}

              <button type="submit" className="signup-submit-btn" disabled={loading}>
                {loading ? "Creating Account..." : "Create Account"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="signup-divider">
              <span>ALREADY A MEMBER?</span>
            </div>

            <p className="signup-login-prompt">
              Already have an account? <Link to="/login">Sign In</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
