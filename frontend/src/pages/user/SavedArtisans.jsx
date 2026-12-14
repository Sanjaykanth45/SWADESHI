import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Store, ArrowRight } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import ArtisanCard from "../../components/artisan/ArtisanCard";
import Loader from "../../components/common/Loader";
import { EmptyState } from "../../components/common/StateViews";
import { userService } from "../../services/userService";

function SavedArtisans() {
  const [artisans, setArtisans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userService
      .getSavedArtisans()
      .then((list) => setArtisans(list || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <UserLayout
      title="Saved Artisans"
      subtitle="Verified Indian studios and makers you follow."
      breadcrumbs={[{ label: "Saved Artisans" }]}
    >
      {loading ? (
        <Loader label="Loading saved makers..." />
      ) : artisans.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No saved artisans yet"
          description="Explore our verified artisan directory and follow makers whose crafts inspire you."
          action={
            <Link
              to="/artisans"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
            >
              Meet Artisans <ArrowRight size={16} />
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {artisans.map((artisan) => (
            <ArtisanCard key={artisan._id} artisan={artisan} />
          ))}
        </div>
      )}
    </UserLayout>
  );
}

export default SavedArtisans;
