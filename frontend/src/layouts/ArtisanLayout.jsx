import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ClipboardList,
  IndianRupee,
  Store,
  MessageSquare,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const artisanNav = [
  { label: "Dashboard", to: "/artisan/dashboard", icon: LayoutDashboard },
  { label: "My Products", to: "/artisan/products", icon: Package },
  { label: "Add Product", to: "/artisan/products/new", icon: PlusCircle },
  { label: "Orders", to: "/artisan/orders", icon: ClipboardList },
  { label: "Earnings & Payouts", to: "/artisan/earnings", icon: IndianRupee },
  { label: "Studio & Verification", to: "/artisan/profile", icon: Store },
  { label: "Enquiries", to: "/artisan/enquiries", icon: MessageSquare },
];

function ArtisanLayout({ title, subtitle, actions = null, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, artisan, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/artisan/login");
  };

  return (
    <div className="min-h-screen bg-[#F8F6F0] text-[#242A25] flex">
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#164C3A] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-white/15 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#D9A441] text-[#164C3A] font-serif font-bold text-lg flex items-center justify-center">
              S
            </span>
            <div>
              <span className="font-serif text-lg font-bold">SWADESHI.</span>
              <p className="text-[10px] tracking-[0.2em] text-[#D9A441]">ARTISAN PORTAL</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/80 hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 py-4 border-b border-white/15">
          <p className="text-sm font-semibold truncate">
            {artisan?.businessName || user?.fullName || "Artisan Studio"}
          </p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/15 text-[#D9A441] capitalize">
            {(artisan?.verificationStatus || "pending").replace(/_/g, " ")}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {artisanNav.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-white text-[#164C3A]"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/15 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-white/80 hover:bg-white/10"
          >
            <ExternalLink size={17} />
            <span>View Marketplace</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#FFD2C4] hover:bg-white/10"
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E8E5DC] px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E8E5DC] text-[#164C3A]"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#242A25]">
                {title}
              </h1>
              {subtitle && <p className="text-sm text-[#73796F]">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

export default ArtisanLayout;
