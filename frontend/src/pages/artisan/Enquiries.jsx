import { useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";

import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import { EmptyState } from "../../components/common/StateViews";
import { artisanService } from "../../services/artisanService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate } from "../../utils/formatters";

function ArtisanEnquiries() {
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyMap, setReplyMap] = useState({});

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const list = await artisanService.getEnquiries();
      setEnquiries(list || []);
    } catch {
      setEnquiries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const handleReply = async (id) => {
    const replyMessage = replyMap[id];
    if (!replyMessage?.trim()) return;
    try {
      await artisanService.replyEnquiry(id, { replyMessage: replyMessage.trim() });
      showToast("Reply sent to customer!");
      await loadEnquiries();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <ArtisanLayout
      title="Customer Enquiries"
      subtitle="Respond to custom craft requests and questions sent to your studio."
    >
      {loading ? (
        <Loader />
      ) : enquiries.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No enquiries yet"
          description="Customer questions from your public studio profile will appear here."
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => (
            <div key={enq._id} className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <strong className="text-base">{enq.subject}</strong>
                  <p className="text-xs text-[#73796F]">
                    From {enq.name} ({enq.email}) · {formatDate(enq.createdAt)}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-[#E8F0EB] text-[#164C3A]">
                  {enq.status}
                </span>
              </div>

              <p className="text-sm text-[#242A25] bg-[#F8F6F0] p-3.5 rounded-xl">{enq.message}</p>

              {enq.replyMessage ? (
                <div className="text-sm text-[#164C3A] bg-[#E8F0EB]/60 p-3.5 rounded-xl">
                  <strong>Your Reply:</strong> {enq.replyMessage}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={replyMap[enq._id] || ""}
                    onChange={(e) => setReplyMap({ ...replyMap, [enq._id]: e.target.value })}
                    placeholder="Write your reply..."
                    className="flex-1 rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleReply(enq._id)}
                    className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send size={14} /> Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </ArtisanLayout>
  );
}

export default ArtisanEnquiries;
