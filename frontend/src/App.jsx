
import { Routes, Route, Link } from "react-router-dom";

// Public pages
import Home from "./pages/public/Home";
import Discover from "./pages/public/Discover";
import ExploreIndia from "./pages/public/ExploreIndia";
import About from "./pages/public/About";
import MeetTheMaker from "./pages/public/MeetTheMaker";
import ProductDetails from "./pages/public/ProductDetails";
import ArtisanDetails from "./pages/public/ArtisanDetails";
import Contact from "./pages/public/Contact";
import Stories from "./pages/public/Stories";
import SwadeshiAI from "./pages/public/SwadeshiAI";
import VerifyProduct from "./pages/public/VerifyProduct";

// Authentication pages
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";

// Customer pages
import Cart from "./pages/user/Cart";
import Wishlist from "./pages/user/Wishlist";
import Checkout from "./pages/user/Checkout";
import Profile from "./pages/user/Profile";
import Orders from "./pages/user/Orders";
import Addresses from "./pages/user/Addresses";
import SavedArtisans from "./pages/user/SavedArtisans";
import Notifications from "./pages/user/Notifications";
import Settings from "./pages/user/Settings";

// Artisan public pages
import ArtisanLanding from "./pages/artisan/ArtisanLanding";
import ArtisanRegister from "./pages/artisan/ArtisanRegister";
import ArtisanLogin from "./pages/artisan/ArtisanLogin";

// Artisan dashboard pages
import ArtisanDashboard from "./pages/artisan/Dashboard";
import AddProduct from "./pages/artisan/AddProduct";
import MyProducts from "./pages/artisan/MyProducts";
import ArtisanOrders from "./pages/artisan/Orders";
import Earnings from "./pages/artisan/Earnings";
import ArtisanProfile from "./pages/artisan/Profile";
import Enquiries from "./pages/artisan/Enquiries";

// Admin pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminArtisans from "./pages/admin/Artisans";
import AdminProducts from "./pages/admin/Products";
import AdminOrders from "./pages/admin/Orders";
import AdminUsers from "./pages/admin/Users";
import AdminReports from "./pages/admin/Reports";
import AdminVerifications from "./pages/admin/Verifications";
import AdminContent from "./pages/admin/Content";

// Authentication protection
import ProtectedRoute from "./ProtectedRoute";

function NotFound() {
  return (
    <div
      style={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: "40px 20px",
      }}
    >
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/">Return to SWADESHI</Link>
    </div>
  );
}

function App() {
  return (
    <Routes>
      {/* Main website */}
      <Route path="/" element={<Home />} />

      {/* Public shopping and discovery */}
      <Route path="/discover" element={<Discover />} />
      <Route path="/explore-india" element={<ExploreIndia />} />
      <Route path="/about" element={<About />} />
      <Route path="/artisans" element={<MeetTheMaker />} />
      <Route path="/product/:id" element={<ProductDetails />} />
      <Route path="/artisan/:id" element={<ArtisanDetails />} />

      {/* Additional public pages */}
      <Route path="/contact" element={<Contact />} />
      <Route path="/stories" element={<Stories />} />
      <Route path="/swadeshi-ai" element={<SwadeshiAI />} />
      <Route path="/verify-product" element={<VerifyProduct />} />

      {/* Customer authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Customer shopping */}
      <Route
        path="/wishlist"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Wishlist />
          </ProtectedRoute>
        }
      />

      <Route
        path="/cart"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Cart />
          </ProtectedRoute>
        }
      />

      <Route
        path="/checkout"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Checkout />
          </ProtectedRoute>
        }
      />

      {/* Customer account */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/orders"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Orders />
          </ProtectedRoute>
        }
      />

      <Route
        path="/addresses"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Addresses />
          </ProtectedRoute>
        }
      />

      <Route
        path="/saved-artisans"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <SavedArtisans />
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Notifications />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute allowedRoles={["customer"]}>
            <Settings />
          </ProtectedRoute>
        }
      />

      {/* Artisan public pages */}
      <Route path="/artisan" element={<ArtisanLanding />} />
      <Route path="/become-artisan" element={<ArtisanLanding />} />
      <Route path="/artisan/register" element={<ArtisanRegister />} />
      <Route path="/artisan/login" element={<ArtisanLogin />} />

      {/* Artisan dashboard */}
      <Route
        path="/artisan/dashboard"
        element={
          <ProtectedRoute allowedRoles={["artisan"]}>
            <ArtisanDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/artisan/products"
        element={
          <ProtectedRoute allowedRoles={["artisan"]}>
            <MyProducts />
          </ProtectedRoute>
        }
      />

      <Route
  path="/artisan/products/add"
  element={
    <ProtectedRoute allowedRoles={["artisan"]}>
      <AddProduct />
    </ProtectedRoute>
  }
/>

<Route
  path="/artisan/products/new"
  element={
    <ProtectedRoute allowedRoles={["artisan"]}>
      <AddProduct />
    </ProtectedRoute>
  }
/>

      <Route
        path="/artisan/orders"
        element={
          <ProtectedRoute allowedRoles={["artisan"]}>
            <ArtisanOrders />
          </ProtectedRoute>
        }
      />

      <Route
        path="/artisan/earnings"
        element={
          <ProtectedRoute allowedRoles={["artisan"]}>
            <Earnings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/artisan/profile"
        element={
          <ProtectedRoute allowedRoles={["artisan"]}>
            <ArtisanProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/artisan/enquiries"
        element={
          <ProtectedRoute allowedRoles={["artisan"]}>
            <Enquiries />
          </ProtectedRoute>
        }
      />

      {/* Admin dashboard */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/artisans"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminArtisans />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/products"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminProducts />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/orders"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminOrders />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminUsers />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminReports />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/verifications"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminVerifications />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/content"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminContent />
          </ProtectedRoute>
        }
      />

      {/* Unknown routes */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
