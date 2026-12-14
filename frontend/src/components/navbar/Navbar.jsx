
import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Heart,
  ShoppingBag,
  Menu,
  X,
  UserRound,
  Package,
  MapPin,
  Headset,
  Settings,
  LogOut,
  ChevronDown,
  Store,
  CircleUserRound,
  LayoutDashboard,
  Bell,
  Plus,
  IndianRupee,
  Users,
  ShieldCheck,
  BarChart3,
  FileText,
} from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import { useWishlist } from "../../hooks/useWishlist";
import { userService } from "../../services/userService";
import "./Navbar.css";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const accountRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const { user, isLoggedIn, role, logout } = useAuth();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();

  const currentRole = String(role || user?.role || "").toLowerCase();

  useEffect(() => {
    setAccountOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;

    if (!isLoggedIn || currentRole !== "customer") {
      setUnreadCount(0);
      return;
    }

    userService
      .getNotifications()
      .then((res) => {
        if (active) setUnreadCount(res?.unreadCount || 0);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isLoggedIn, currentRole, location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const navLinks = [
    { name: "Home", to: "/" },
    { name: "Shop", to: "/discover" },
    { name: "Explore India", to: "/explore-india" },
    { name: "Artisans", to: "/artisans" },
    { name: "Our Story", to: "/about" },
  ];

  // Customer-only menu
  const customerLinks = [
    { name: "My Profile", href: "/profile", icon: UserRound },
    { name: "My Orders", href: "/orders", icon: Package },
    { name: "My Addresses", href: "/addresses", icon: MapPin },
    { name: "Saved Artisans", href: "/saved-artisans", icon: Store },
    { name: "Wishlist", href: "/wishlist", icon: Heart },
    { name: "My Cart", href: "/cart", icon: ShoppingBag },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  // Artisan-only menu
  const artisanLinks = [
    { name: "Artisan Dashboard", href: "/artisan/dashboard", icon: LayoutDashboard },
    { name: "My Products", href: "/artisan/products", icon: Package },
    { name: "Add Product", href: "/artisan/products/add", icon: Plus },
    { name: "Orders", href: "/artisan/orders", icon: ShoppingBag },
    { name: "Earnings", href: "/artisan/earnings", icon: IndianRupee },
    { name: "Artisan Profile", href: "/artisan/profile", icon: UserRound },
  ];

  // Admin-only menu
  const adminLinks = [
    { name: "Admin Panel", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Manage Artisans", href: "/admin/artisans", icon: Store },
    { name: "Manage Products", href: "/admin/products", icon: Package },
    { name: "Manage Orders", href: "/admin/orders", icon: ShoppingBag },
    { name: "Manage Users", href: "/admin/users", icon: Users },
    { name: "Verifications", href: "/admin/verifications", icon: ShieldCheck },
    { name: "Reports", href: "/admin/reports", icon: BarChart3 },
    { name: "Content Management", href: "/admin/content", icon: FileText },
  ];

  const roleLinks =
    currentRole === "admin"
      ? adminLinks
      : currentRole === "artisan"
        ? artisanLinks
        : currentRole === "customer"
          ? customerLinks
          : [];

  const handleAccountNavigation = (path) => {
    setAccountOpen(false);
    setMenuOpen(false);

    if (!isLoggedIn) {
      navigate("/login", { state: { from: path } });
      return;
    }

    navigate(path);
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const query = formData.get("query");

    if (typeof query === "string" && query.trim()) {
      navigate(`/discover?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
    }
  };

  const userName = user?.fullName || "";

  return (
    <header className="swadeshi-header">
      <nav className="new-navbar">
        <Link to="/" className="new-brand">
          <div className="brand-icon">S</div>
          <div className="brand-details">
            <span className="brand-name">
              SWADESHI<span>.</span>
            </span>
            <span className="brand-tagline">PROUDLY INDIAN</span>
          </div>
        </Link>

        <div className="new-nav-links">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.to}
              className={`new-nav-link ${
                location.pathname === link.to ? "active" : ""
              }`}
            >
              {link.name}
            </Link>
          ))}
        </div>

        <div className="new-nav-actions">
          <button
            type="button"
            className="nav-icon-btn"
            aria-label="Search"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setAccountOpen(false);
            }}
          >
            <Search size={19} />
          </button>

          {isLoggedIn && currentRole === "customer" && (
            <>
              <Link
                to="/notifications"
                className="nav-icon-btn relative"
                aria-label="Notifications"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#B85C38] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/wishlist"
                className="nav-icon-btn relative"
                aria-label="Wishlist"
              >
                <Heart size={19} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#B85C38] text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="nav-icon-btn relative"
                aria-label="Cart"
              >
                <ShoppingBag size={19} />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#164C3A] text-white text-[10px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          )}

          <div className="account-menu-wrapper" ref={accountRef}>
            <button
              type="button"
              className={`nav-account-btn ${
                accountOpen ? "account-active" : ""
              }`}
              onClick={() => {
                setAccountOpen((prev) => !prev);
                setSearchOpen(false);
              }}
              aria-expanded={accountOpen}
            >
              <CircleUserRound size={19} />
              <span>
                {isLoggedIn ? userName || "My Account" : "Sign In"}
              </span>
              <ChevronDown
                size={15}
                className={accountOpen ? "chevron-rotated" : ""}
              />
            </button>

            {accountOpen && (
              <div className="account-dropdown">
                <div className="account-dropdown-heading">
                  {isLoggedIn ? (
                    <>
                      <strong>
                        Welcome{userName ? `, ${userName}` : " Back"}!
                      </strong>
                      <p className="capitalize">
                        {currentRole || "User"} Account
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="account-welcome-row">
                        <strong>New to SWADESHI?</strong>
                        <Link
                          to="/signup"
                          className="account-signup-link"
                          onClick={() => setAccountOpen(false)}
                        >
                          Sign Up
                        </Link>
                      </div>
                      <p>Sign in to manage your shopping.</p>
                      <Link
                        to="/login"
                        className="account-primary-link"
                        onClick={() => setAccountOpen(false)}
                      >
                        Sign In
                      </Link>
                    </>
                  )}
                </div>

                {isLoggedIn && (
                  <>
                    <div className="account-dropdown-links">
                      {roleLinks.map((item) => {
                        const Icon = item.icon;

                        return (
                          <button
                            type="button"
                            key={item.href}
                            className="account-dropdown-item"
                            onClick={() =>
                              handleAccountNavigation(item.href)
                            }
                          >
                            <Icon size={18} />
                            <span>{item.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {currentRole === "customer" && (
                      <>
                        <div className="account-dropdown-divider" />
                        <Link
                          to="/artisan"
                          className="account-dropdown-item artisan-link"
                          onClick={() => setAccountOpen(false)}
                        >
                          <Store size={18} />
                          <span>Become an Artisan</span>
                        </Link>
                      </>
                    )}

                    <div className="account-dropdown-divider" />

                    <button
                      type="button"
                      className="account-dropdown-item logout-link"
                      onClick={handleLogout}
                    >
                      <LogOut size={18} />
                      <span>Logout</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => {
            setMenuOpen((prev) => !prev);
            setAccountOpen(false);
          }}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>
      </nav>

      {searchOpen && (
        <form className="navbar-search-panel" onSubmit={handleSearch}>
          <Search size={20} className="search-panel-icon" />
          <input
            name="query"
            type="search"
            placeholder="Search Indian handicrafts, textiles, pottery, or artisans..."
            autoFocus
          />
          <button type="submit">Search</button>
        </form>
      )}

      {menuOpen && (
        <div className="mobile-nav-panel">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.to}
              onClick={() => setMenuOpen(false)}
            >
              {link.name}
            </Link>
          ))}

          <div className="mobile-account-section">
            <strong>
              {isLoggedIn ? userName || "My Account" : "My Account"}
            </strong>

            {!isLoggedIn && (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)}>
                  Sign In
                </Link>
                <Link to="/signup" onClick={() => setMenuOpen(false)}>
                  Create Account
                </Link>
              </>
            )}

            {isLoggedIn &&
              roleLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => handleAccountNavigation(item.href)}
                  >
                    <Icon size={17} />
                    {item.name}
                  </button>
                );
              })}

            {isLoggedIn && currentRole === "customer" && (
              <Link to="/artisan" onClick={() => setMenuOpen(false)}>
                <Store size={17} /> Become an Artisan
              </Link>
            )}

            {isLoggedIn && (
              <button type="button" onClick={handleLogout}>
                <LogOut size={17} /> Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
