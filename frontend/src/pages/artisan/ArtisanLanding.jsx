
import { Link } from "react-router-dom";

import {
  Package,
  IndianRupee,
  ArrowRight,
  Leaf,
  Truck,
  Headset,
  Wallet,
  Smartphone,
  Calculator,
  Users,
  Sparkles,
} from "lucide-react";

import "./ArtisanLanding.css";

const benefits = [
  {
    icon: Truck,
    title: "Sell Across India",
    description: "Take your handmade creations to customers throughout India.",
  },
  {
    icon: Users,
    title: "Reach More Customers",
    description: "Showcase your products to people who value Indian crafts.",
  },
  {
    icon: Package,
    title: "Easy Store Management",
    description: "Manage your products and orders from one place.",
  },
  {
    icon: IndianRupee,
    title: "Grow Your Earnings",
    description: "Build your business with your unique creations.",
  },
  {
    icon: Calculator,
    title: "Simple Pricing",
    description: "Keep track of product prices and your earnings.",
  },
  {
    icon: Headset,
    title: "Seller Support",
    description: "Get help whenever you need assistance with your store.",
  },
  {
    icon: Wallet,
    title: "Regular Payments",
    description: "Keep track of your sales and payment information.",
  },
  {
    icon: Smartphone,
    title: "Business on the Go",
    description: "Access your seller account from your devices.",
  },
];

function ArtisanLanding() {
  return (
    <div className="artisan-page">
      <nav className="artisan-navbar">
        <Link to="/" className="artisan-logo">
          <span className="artisan-logo-icon">S</span>
          <span>SWADESHI<span className="artisan-logo-dot">.</span></span>
        </Link>

        <span className="seller-header-tagline">
          <Leaf size={16} />
          Empowering Indian Artisans
        </span>
      </nav>

      <main>
        <section className="artisan-hero">
          <div className="artisan-hero-content">
            <span className="artisan-label">
              <Leaf size={15} /> EMPOWERING INDIAN ARTISANS
            </span>

            <h1>
              Your Craft.
              <br />
              Your Business.
              <br />
              <span>Your SWADESHI Journey.</span>
            </h1>

            <p>
              Take your handmade creations to customers across India.
              Join SWADESHI and turn your passion into a growing business.
            </p>

            <div className="artisan-hero-buttons">
              <Link to="/artisan/register" className="artisan-start-btn">
                Start Selling <ArrowRight size={19} />
              </Link>

              <Link to="/login" className="artisan-login-btn">
                Seller Login
              </Link>
            </div>

            <div className="artisan-hero-note">
              <Sparkles size={16} />
              Made in India. Made for the world.
            </div>
          </div>

          <div className="artisan-hero-image">
            <img
              src="https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=1200"
              alt="Traditional Indian pottery and handmade crafts"
            />
            <div className="artisan-image-caption">
              <Leaf size={18} />
              <span>Every craft has a story.</span>
            </div>
          </div>
        </section>

        <section className="artisan-benefits">
          <div className="artisan-section-heading">
            <span>GROW WITH SWADESHI</span>
            <h2>Why Sell on SWADESHI?</h2>
            <p>
              Everything you need to grow your craft and reach more customers.
            </p>
          </div>

          <div className="artisan-benefit-grid">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <article
                  className="artisan-benefit-card"
                  key={benefit.title}
                  style={{ "--card-delay": `${index * 70}ms` }}
                >
                  <div className="artisan-benefit-icon">
                    <Icon size={27} />
                  </div>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </article>
              );
            })}
          </div>

          <div className="artisan-bottom-cta">
            <div>
              <span>YOUR JOURNEY STARTS HERE</span>
              <h2>Ready to showcase your craft?</h2>
              <p>Bring your creations to the world with SWADESHI.</p>
            </div>

            <Link to="/artisan/register">
              Start Selling Now <ArrowRight size={19} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="artisan-footer">
        © {new Date().getFullYear()} SWADESHI. Supporting Indian Artisans.
      </footer>
    </div>
  );
}

export default ArtisanLanding;
