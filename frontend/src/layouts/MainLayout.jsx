
import Navbar from "../components/navbar/Navbar";
import Footer from "../components/footer/Footer";

function MainLayout({ children }) {
  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--background)] text-[var(--text-primary)] overflow-x-hidden">
      <Navbar />

      <main className="flex-1 w-full min-w-0">
        {children}
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
