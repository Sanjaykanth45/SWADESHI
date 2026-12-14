// Forgot & Reset Password recovery page connected to /api/v1/auth/forgot-password & /reset-password.

import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Mail, ArrowRight, KeyRound } from "lucide-react";
import { authService } from "../../services/authService";
import { getApiErrorMessage } from "../../services/api";
import "./ForgotPassword.css";

function ForgotPassword() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [mode, setMode] = useState(initialToken ? "reset" : "request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setMessage(res.message);
      if (res.data?.resetTokenPreview) {
        setToken(res.data.resetTokenPreview);
        setMode("reset");
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        token: token.trim(),
        newPassword,
        confirmPassword,
      });
      setMessage(res.message);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sw-forgot-page">
      <div className="forgot-container">
        <div className="forgot-visual">
          <Link to="/" className="forgot-brand">
            <span className="forgot-brand-icon">S</span>
            <span>
              SWADESHI<span>.</span>
            </span>
          </Link>

          <div className="forgot-visual-content">
            <span>PROUDLY INDIAN</span>
            <h1>Regain access to your account.</h1>
            <p>
              Enter your registered email address to receive a password reset token,
              then choose a strong new password.
            </p>
          </div>

          <p className="forgot-quote">Rooted in India. Made with love.</p>
        </div>

        <div className="forgot-form-section">
          <div className="forgot-form-wrapper">
            <div className="forgot-icon">
              {mode === "request" ? <Mail size={30} /> : <KeyRound size={30} />}
            </div>

            <span className="forgot-eyebrow">ACCOUNT RECOVERY</span>
            <h2>
              {mode === "request" ? "Forgot your password?" : "Set a new password"}
            </h2>
            <p className="forgot-description">
              {mode === "request"
                ? "Enter your registered email address and we'll send password reset instructions."
                : "Enter your reset token and choose a new password (min 8 chars with uppercase, lowercase, number, and symbol)."}
            </p>

            {mode === "request" ? (
              <form onSubmit={handleRequestReset}>
                <div className="forgot-field">
                  <label htmlFor="forgotEmail">Email Address</label>
                  <input
                    id="forgotEmail"
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="forgot-submit-btn" disabled={loading}>
                  {loading ? "Sending..." : "Send Reset Instructions"} <ArrowRight size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setMode("reset")}
                  className="mt-3 text-xs font-semibold text-[#164C3A] underline"
                >
                  Already have a reset token?
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3">
                <div className="forgot-field">
                  <label htmlFor="resetToken">Reset Token</label>
                  <input
                    id="resetToken"
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste reset token"
                    required
                  />
                </div>
                <div className="forgot-field">
                  <label htmlFor="newPass">New Password</label>
                  <input
                    id="newPass"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    required
                  />
                </div>
                <div className="forgot-field">
                  <label htmlFor="confirmNewPass">Confirm New Password</label>
                  <input
                    id="confirmNewPass"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </div>
                <button type="submit" className="forgot-submit-btn" disabled={loading}>
                  {loading ? "Updating..." : "Reset Password"} <ArrowRight size={18} />
                </button>
              </form>
            )}

            {error && (
              <p className="text-sm text-[#B85C38] font-medium mt-3" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="forgot-success mt-3" role="status">
                {message}
              </p>
            )}

            <Link to="/login" className="back-to-login">
              <ArrowLeft size={17} />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
