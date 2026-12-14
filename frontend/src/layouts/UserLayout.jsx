
import { Link, useLocation } from "react-router-dom";
import {
  UserRound,
  Package,
  MapPin,
  Heart,
  Store,
  Bell,
  Settings,
  LayoutDashboard,
  ChevronRight,
} from "lucide-react";

import MainLayout from "./MainLayout";
import PageHeader from "../components/common/PageHeader";

const userNavItems = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard },
  { label: "Profile", to: "/profile", icon: UserRound },
  { label: "Orders", to: "/orders", icon: Package },
  { label: "Addresses", to: "/addresses", icon: MapPin },
  { label: "Wishlist", to: "/wishlist", icon: Heart },
  { label: "Saved Artisans", to: "/saved-artisans", icon: Store },
  { label: "Notifications", to: "/notifications", icon: Bell },
  { label: "Settings", to: "/settings", icon: Settings },
];

function UserLayout({ title, subtitle, breadcrumbs = [], children }) {
  const location = useLocation();

  return (
    <MainLayout>
      <div className="min-h-screen w-full bg-[#F8F6F0]">
        {/* Page heading - PageHeader owns its own container */}
        <PageHeader
          eyebrow="YOUR SWADESHI ACCOUNT"
          title={title}
          subtitle={subtitle}
          breadcrumbs={breadcrumbs}
        />

        {/* Shared centered account container */}
        <div
          className="grid grid-cols-1 gap-6 pb-16 pt-8 lg:grid-cols-12 lg:gap-8"
          style={{
            width: "calc(100% - 48px)",
            maxWidth: "1440px",
            marginInline: "auto",
          }}
        >
          {/* Account sidebar */}
          <aside className="lg:col-span-3">
            <div className="overflow-hidden rounded-2xl border border-[#E8E5DC] bg-white shadow-sm">
              <div className="border-b border-[#E8E5DC] px-5 py-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B85C38]">
                  Account Menu
                </p>
                <h2 className="mt-1 font-serif text-xl font-semibold text-[#164C3A]">
                  My Account
                </h2>
              </div>

              <nav
                aria-label="Account navigation"
                className="flex gap-2 overflow-x-auto p-3 lg:flex-col"
              >
                {userNavItems.map((item) => {
                  const Icon = item.icon;

                  const active =
                    location.pathname === item.to ||
                    (item.to !== "/dashboard" &&
                      location.pathname.startsWith(`${item.to}/`));

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      aria-current={active ? "page" : undefined}
                      className={`group flex shrink-0 items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 lg:w-full ${
                        active
                          ? "bg-[#164C3A] text-white shadow-sm"
                          : "text-[#4B554D] hover:bg-[#F3F5EF] hover:text-[#164C3A]"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                        {item.label}
                      </span>

                      {active && (
                        <ChevronRight
                          size={16}
                          className="hidden lg:block"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="mt-5 hidden rounded-2xl bg-[#164C3A] p-5 text-white lg:block">
              <p className="font-serif text-lg font-semibold">
                Celebrate Indian Craft
              </p>
              <p className="mt-2 text-sm leading-6 text-white/75">
                Every purchase helps support traditional artisans and their
                craft communities.
              </p>
              <Link
                to="/discover"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#E6BD69] hover:text-white"
              >
                Explore Crafts <ChevronRight size={16} />
              </Link>
            </div>
          </aside>

          {/* Account page content */}
          <section className="min-w-0 lg:col-span-9">
            {children}
          </section>
        </div>
      </div>
    </MainLayout>
  );
}

export default UserLayout;
