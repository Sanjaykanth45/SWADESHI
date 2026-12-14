// Controller for Swadeshi Assistant (live DB catalog lookup + optional external LLM + curated FAQ fallback).

const axios = require("axios");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Artisan = require("../models/Artisan");
const { sendSuccess, AppError } = require("../utils/apiResponse");

const isLlmConfigured = () => {
  const key = process.env.LLM_API_KEY;
  const url = process.env.LLM_API_URL;
  return Boolean(
    key &&
      url &&
      !key.includes("your_") &&
      !url.includes("example.com")
  );
};

// POST /api/v1/ai/assistant
exports.chatWithAssistant = async (req, res, next) => {
  try {
    const message = String(req.body?.message || "").trim();
    if (!message || message.length < 2) {
      return next(new AppError("Please enter a question or message.", 400));
    }

    const lower = message.toLowerCase();
    const keywords = lower
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !["the", "and", "for", "are", "from", "with", "tell", "about", "what", "show"].includes(w));

    const regexPattern = keywords.length > 0 ? keywords.slice(0, 5).join("|") : "";
    const regex = regexPattern ? new RegExp(regexPattern, "i") : null;

    const [matchingProducts, matchingArtisans, categories] = await Promise.all([
      regex
        ? Product.find({
            status: "approved",
            $or: [
              { title: regex },
              { description: regex },
              { craftingTechnique: regex },
              { originState: regex },
              { tags: regex },
            ],
          })
            .populate("artisan", "businessName state")
            .limit(4)
            .select("title slug pricePaise discountPricePaise originState craftingTechnique images")
        : Product.find({ status: "approved", isFeatured: true })
            .populate("artisan", "businessName state")
            .limit(4)
            .select("title slug pricePaise discountPricePaise originState craftingTechnique images"),
      regex
        ? Artisan.find({
            isActive: true,
            verificationStatus: "approved",
            $or: [{ businessName: regex }, { craftSpecialization: regex }, { state: regex }],
          })
            .limit(3)
            .select("businessName slug craftSpecialization state district")
        : Artisan.find({ isActive: true, verificationStatus: "approved", isFeatured: true })
            .limit(3)
            .select("businessName slug craftSpecialization state district"),
      Category.find({ isActive: true }).sort({ displayOrder: 1 }).limit(10).select("name slug"),
    ]);

    // Never fabricate private order information
    const isOrderQuery =
      lower.includes("my order") ||
      lower.includes("track") ||
      lower.includes("refund") ||
      lower.includes("return") ||
      lower.includes("cancel");

    if (isOrderQuery) {
      return sendSuccess(res, {
        message: "Assistant guidance generated.",
        data: {
          mode: "faq_order_guidance",
          heading: "Order, Shipping & Return Guidance",
          text: req.user
            ? "To view live tracking numbers, download invoices, cancel eligible orders, or request a return, open your Orders page directly from your account menu."
            : "Please sign in to view your real-time order status, tracking details, or return eligibility in My Orders.",
          items: [
            "Pending / Confirmed orders can be cancelled directly from My Orders.",
            "Delivered items are eligible for return requests via the Order Details page.",
            "Standard shipping across India is free above the marketplace threshold.",
          ],
          suggestedLinks: [{ label: "Go to My Orders", to: "/orders" }],
          products: [],
          artisans: [],
        },
      });
    }

    // Optional external AI API when key is configured on backend (key never exposed to client)
    if (isLlmConfigured()) {
      try {
        const catalogSummary = matchingProducts
          .map(
            (p) =>
              `- ${p.title} (₹${Math.round((p.discountPricePaise || p.pricePaise) / 100)}, ${p.originState}, by ${p.artisan?.businessName || "Swadeshi Artisan"})`
          )
          .join("\n");

        const llmRes = await axios.post(
          process.env.LLM_API_URL,
          {
            model: process.env.LLM_MODEL || "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  "You are Swadeshi Assistant, a helpful guide for an Indian handicrafts marketplace. Only recommend products and artisans from the provided live catalog context. Never invent order statuses or personal customer data.",
              },
              {
                role: "user",
                content: `Customer question: ${message}\n\nMatching live catalog items:\n${catalogSummary || "No exact product match; suggest general craft categories."}\nCategories: ${categories.map((c) => c.name).join(", ")}`,
              },
            ],
            max_tokens: 300,
          },
          {
            headers: {
              Authorization: `Bearer ${process.env.LLM_API_KEY}`,
              "Content-Type": "application/json",
            },
            timeout: 10000,
          }
        );

        const replyText = llmRes.data?.choices?.[0]?.message?.content;
        if (replyText) {
          return sendSuccess(res, {
            message: "AI assistant response generated.",
            data: {
              mode: "ai",
              heading: "Swadeshi Craft Guide",
              text: replyText,
              items: matchingProducts.map(
                (p) =>
                  `${p.title} · ₹${Math.round((p.discountPricePaise || p.pricePaise) / 100)} (${p.originState})`
              ),
              products: matchingProducts,
              artisans: matchingArtisans,
              categories,
            },
          });
        }
      } catch (llmError) {
        console.warn("LLM fallback triggered:", llmError.message);
      }
    }

    // Deterministic live-catalog + curated FAQ fallback
    let heading = "Discover Authentic Indian Crafts";
    let text =
      "Here are live creations and verified makers from our Swadeshi marketplace matching your query:";
    const items = [];

    if (matchingProducts.length > 0) {
      for (const p of matchingProducts) {
        items.push(
          `${p.title} — ₹${Math.round((p.discountPricePaise || p.pricePaise) / 100)} (${p.originState})`
        );
      }
    } else {
      heading = "Explore Our Curated Craft Categories";
      text =
        "We offer authentic handicrafts across India. Browse our active categories or filter by state on the Discover page:";
      for (const cat of categories.slice(0, 6)) {
        items.push(cat.name);
      }
    }

    if (matchingArtisans.length > 0) {
      for (const a of matchingArtisans) {
        items.push(`Artisan: ${a.businessName} — ${a.craftSpecialization} (${a.state})`);
      }
    }

    return sendSuccess(res, {
      message: "Assistant response generated.",
      data: {
        mode: "catalog_faq",
        heading,
        text,
        items,
        products: matchingProducts,
        artisans: matchingArtisans,
        categories,
        footer: "Explore full details and artisan stories in our Discover marketplace.",
      },
    });
  } catch (error) {
    return next(error);
  }
};
