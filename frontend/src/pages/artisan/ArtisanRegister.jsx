// Real multi-step Artisan Onboarding connected to POST /api/v1/auth/register & optional verification document upload.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Store,
  ArrowRight,
  ArrowLeft,
  Leaf,
  Package,
  ShieldCheck,
  CheckCircle2,
  Upload,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { authService } from "../../services/authService";
import { verificationService } from "../../services/verificationService";
import { getApiErrorMessage } from "../../services/api";
import { INDIAN_STATES } from "../../utils/formatters";
import "./ArtisanRegister.css";

const STRONG_PASS_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

function ArtisanRegister() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationDoc, setVerificationDoc] = useState(null);

  const [formData, setFormData] = useState({
    fullName: "",
    mobile: "",
    email: "",
    password: "",
    confirmPassword: "",
    businessName: "",
    category: "",
    address: "",
    district: "",
    state: "",
    pincode: "",
    experienceYears: "5",
    description: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const validateStepOne = () => {
    if (
      !formData.fullName.trim() ||
      !formData.mobile.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all the required account fields.");
      return false;
    }

    if (!/^[0-9]{10}$/.test(formData.mobile.trim())) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError("Please enter a valid email address.");
      return false;
    }

    if (!STRONG_PASS_REGEX.test(formData.password)) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
      );
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }

    return true;
  };

  const validateStepTwo = () => {
    if (
      !formData.businessName.trim() ||
      !formData.category ||
      !formData.address.trim() ||
      !formData.state ||
      !formData.pincode.trim()
    ) {
      setError("Please complete all required workshop and craft details.");
      return false;
    }

    if (!/^[1-9]\d{5}$/.test(formData.pincode.trim())) {
      setError("Please enter a valid 6-digit Indian PIN code.");
      return false;
    }

    return true;
  };

  const handleContinue = (e) => {
    e.preventDefault();
    if (validateStepOne()) {
      setStep(2);
      setError("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    setStep(1);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStepTwo()) return;

    setLoading(true);
    setError("");
    try {
      const data = await authService.register({
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.mobile.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        accountType: "artisan",
        agreeTerms: true,
        businessName: formData.businessName.trim(),
        craftSpecialization: formData.category,
        address: formData.address.trim(),
        district: formData.district.trim(),
        state: formData.state,
        pincode: formData.pincode.trim(),
        experienceYears: Number(formData.experienceYears) || 5,
        businessDescription: formData.description.trim(),
      });

      if (data.user) {
        login(data.user, data.artisan || null);
      }

      if (verificationDoc) {
        const fd = new FormData();
        fd.append("document", verificationDoc);
        fd.append("documentType", "artisan_id");
        await verificationService.uploadDocument(fd);
      }

      showToast("Welcome to Swadeshi! Your artisan account is registered and pending verification.");
      navigate("/artisan/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Artisan registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="artisan-register-page">
      <header className="seller-register-header">
        <Link to="/" className="seller-register-logo">
          <span className="seller-logo-icon">S</span>
          <span>
            SWADESHI<span className="seller-logo-dot">.</span>
          </span>
        </Link>

        <div className="seller-header-tagline">
          <Leaf size={19} />
          <span>Empowering Indian Artisans</span>
        </div>
      </header>

      <main className="seller-register-main">
        <section className="seller-form-section">
          <div className="seller-step">
            <div className={`seller-step-item ${step === 1 ? "active" : "completed"}`}>
              <span className="step-number">
                {step === 2 ? <CheckCircle2 size={18} /> : "01"}
              </span>
              <span className="step-label">ACCOUNT DETAILS</span>
            </div>

            <div className={`step-line ${step === 2 ? "step-line-active" : ""}`} />

            <div className={`seller-step-item ${step === 2 ? "active" : ""}`}>
              <span className="step-number">02</span>
              <span className="step-label">WORKSHOP & VERIFICATION</span>
            </div>
          </div>

          <div className="seller-form-heading">
            <span className="seller-eyebrow">JOIN THE SWADESHI SELLER COMMUNITY</span>
            <h1>
              {step === 1 ? (
                <>
                  Create your artisan account<span>.</span>
                </>
              ) : (
                <>
                  Tell us about your craft<span>.</span>
                </>
              )}
            </h1>
            <p>
              {step === 1
                ? "Enter your contact and security details to open your Swadeshi studio."
                : "Share your workshop location, craft specialization, and optional ID document for verification."}
            </p>
          </div>

          {step === 1 && (
            <form className="seller-register-form" onSubmit={handleContinue}>
              <div className="seller-input-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="seller-input-group">
                <label>Mobile Number *</label>
                <input
                  type="tel"
                  name="mobile"
                  placeholder="Enter your 10-digit mobile number"
                  maxLength={10}
                  value={formData.mobile}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="seller-input-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="seller-input-group">
                <label>Create Password *</label>
                <div className="seller-password-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Min 8 chars, upper, lower, number & symbol"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="seller-input-group">
                <label>Confirm Password *</label>
                <div className="seller-password-wrapper">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {error && <p className="seller-form-error">{error}</p>}

              <button type="submit" className="seller-register-submit">
                Continue to Workshop Details
                <ArrowRight size={19} />
              </button>
            </form>
          )}

          {step === 2 && (
            <form className="seller-register-form" onSubmit={handleSubmit}>
              <div className="seller-input-group">
                <label>Studio / Business Name *</label>
                <input
                  type="text"
                  name="businessName"
                  placeholder="Enter your studio or brand name"
                  value={formData.businessName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="seller-two-columns">
                <div className="seller-input-group">
                  <label>Craft Specialization *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select primary craft</option>
                    <option value="Pottery and Ceramics">Pottery and Ceramics</option>
                    <option value="Handloom and Textiles">Handloom and Textiles</option>
                    <option value="Wooden Handicrafts">Wooden Handicrafts</option>
                    <option value="Metal Crafts">Metal Crafts</option>
                    <option value="Jewelry">Jewelry</option>
                    <option value="Paintings">Paintings</option>
                    <option value="Home Decor">Home Decor</option>
                    <option value="Traditional Accessories">Traditional Accessories</option>
                    <option value="Bamboo and Cane Crafts">Bamboo and Cane Crafts</option>
                    <option value="Leather Crafts">Leather Crafts</option>
                  </select>
                </div>

                <div className="seller-input-group">
                  <label>Years of Experience</label>
                  <input
                    type="number"
                    name="experienceYears"
                    min="0"
                    max="90"
                    value={formData.experienceYears}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="seller-input-group">
                <label>Workshop Address *</label>
                <textarea
                  name="address"
                  placeholder="Enter your workshop or studio address"
                  value={formData.address}
                  onChange={handleChange}
                  rows={2}
                  required
                />
              </div>

              <div className="seller-two-columns">
                <div className="seller-input-group">
                  <label>District</label>
                  <input
                    type="text"
                    name="district"
                    placeholder="e.g. Jaipur, Kanchipuram"
                    value={formData.district}
                    onChange={handleChange}
                  />
                </div>

                <div className="seller-input-group">
                  <label>State *</label>
                  <select name="state" value={formData.state} onChange={handleChange} required>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((stateName) => (
                      <option key={stateName} value={stateName}>
                        {stateName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="seller-input-group">
                <label>PIN Code *</label>
                <input
                  type="text"
                  name="pincode"
                  placeholder="6-digit Indian PIN code"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="seller-input-group">
                <label>Tell us about your craft & story</label>
                <textarea
                  name="description"
                  placeholder="Describe your crafting technique, heritage, and materials..."
                  value={formData.description}
                  onChange={handleChange}
                  rows={3}
                />
              </div>

              <div className="seller-input-group">
                <label className="flex items-center gap-2">
                  <Upload size={15} /> Verification Document (Optional - Artisan ID / Craft Certificate, PDF or Image)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => setVerificationDoc(e.target.files?.[0] || null)}
                />
                <span className="text-xs text-[#73796F]">
                  Stored privately and accessible only to you and authorized Swadeshi verification admins.
                </span>
              </div>

              {error && <p className="seller-form-error">{error}</p>}

              <div className="seller-step-buttons">
                <button type="button" className="seller-back-btn" onClick={handleBack}>
                  <ArrowLeft size={18} />
                  Back
                </button>

                <button type="submit" className="seller-register-submit" disabled={loading}>
                  {loading ? "Registering..." : "Complete Artisan Registration"}
                  {!loading && <ArrowRight size={19} />}
                </button>
              </div>
            </form>
          )}

          <p className="seller-existing-account">
            Already registered? <Link to="/artisan/login">Seller Login</Link>
          </p>
        </section>

        <aside className="seller-register-aside">
          <div className="seller-welcome-card">
            <div className="seller-icon-circle">
              <Store size={25} />
            </div>
            <span className="seller-aside-label">YOUR CRAFT, OUR COMMUNITY</span>
            <h2>Your craft deserves a wider audience.</h2>
            <p>
              Bring your handmade creations to customers across India with transparent pricing, order management, and verified studio status.
            </p>
            <div className="seller-signature">— The SWADESHI Team</div>
          </div>

          <div className="seller-craft-image">
            <img
              src="https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=1000"
              alt="Traditional Indian handmade craft"
            />
            <div className="seller-image-overlay">
              <span>MADE IN INDIA</span>
              <h3>
                Made with skill.
                <br />
                Shared with the world.
              </h3>
            </div>
          </div>

          <div className="seller-benefit-list">
            <div>
              <ShieldCheck size={20} />
              <span>Private verification document protection</span>
            </div>
            <div>
              <Package size={20} />
              <span>Full product & fulfillment portal</span>
            </div>
            <div>
              <Leaf size={20} />
              <span>Transparent commission & payouts</span>
            </div>
          </div>
        </aside>
      </main>

      <footer className="seller-register-footer">
        © {new Date().getFullYear()} SWADESHI. Proudly supporting Indian artisans.
      </footer>
    </div>
  );
}

export default ArtisanRegister;
