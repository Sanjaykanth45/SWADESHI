// Development-only database seed script for Swadeshi Marketplace.
// NEVER run in production. Guarded by NODE_ENV check.

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Address = require("../models/Address");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Review = require("../models/Review");
const Coupon = require("../models/Coupon");
const Banner = require("../models/Banner");
const Verification = require("../models/Verification");

const DEMO_PASSWORD = process.env.DEV_SEED_PASSWORD || "Swadeshi@2026";

const categoriesSeed = [
  {
    name: "Handloom and Textiles",
    slug: "handloom-and-textiles",
    subtitle: "WOVEN STORIES OF INDIA",
    description: "Handwoven silk sarees, cotton weaves, Bandhani, and heritage textiles.",
    image: { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900", storage: "external" },
    displayOrder: 1,
    isFeatured: true,
  },
  {
    name: "Pottery and Ceramics",
    slug: "pottery-and-ceramics",
    subtitle: "SHAPED FROM EARTH",
    description: "Jaipur Blue Pottery, terracotta planters, and traditional clayware.",
    image: { url: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=900", storage: "external" },
    displayOrder: 2,
    isFeatured: true,
  },
  {
    name: "Metal Crafts",
    slug: "metal-crafts",
    subtitle: "HERITAGE CASTING",
    description: "Swamimalai bronze, Moradabad brassware, and Dhokra tribal metal art.",
    image: { url: "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=900", storage: "external" },
    displayOrder: 3,
    isFeatured: true,
  },
  {
    name: "Paintings",
    slug: "paintings",
    subtitle: "FOLK & CLASSICAL ART",
    description: "Madhubani, Tanjore, Pattachitra, and Kalamkari hand-painted works.",
    image: { url: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=900", storage: "external" },
    displayOrder: 4,
    isFeatured: true,
  },
  {
    name: "Home Decor",
    slug: "home-decor",
    subtitle: "BRING HERITAGE HOME",
    description: "Handcrafted lamps, wall hangings, and timeless Indian decor pieces.",
    image: { url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=900", storage: "external" },
    displayOrder: 5,
    isFeatured: true,
  },
  {
    name: "Wooden Handicrafts",
    slug: "wooden-handicrafts",
    subtitle: "CARVED BY MASTER HANDS",
    description: "Channapatna lacquerware, Saharanpur woodwork, and rosewood carvings.",
    image: { url: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=900", storage: "external" },
    displayOrder: 6,
    isFeatured: false,
  },
  {
    name: "Jewelry",
    slug: "jewelry",
    subtitle: "ARTISANAL ADORNMENTS",
    description: "Tribal silver, terracotta jewelry, and Kundan-inspired craft pieces.",
    image: { url: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=900", storage: "external" },
    displayOrder: 7,
    isFeatured: false,
  },
  {
    name: "Traditional Accessories",
    slug: "traditional-accessories",
    subtitle: "EVERYDAY CRAFT",
    description: "Embroidered potli bags, handloom stoles, and artisanal clutches.",
    image: { url: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=900", storage: "external" },
    displayOrder: 8,
    isFeatured: false,
  },
  {
    name: "Bamboo and Cane Crafts",
    slug: "bamboo-and-cane-crafts",
    subtitle: "SUSTAINABLE WEAVES",
    description: "Eco-friendly baskets, mats, and woven lighting from North-East & Kerala.",
    image: { url: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=900", storage: "external" },
    displayOrder: 9,
    isFeatured: false,
  },
  {
    name: "Leather Crafts",
    slug: "leather-crafts",
    subtitle: "HERITAGE CRAFTED",
    description: "Kolhapuri handcrafted footwear and embossed Shantiniketan leather goods.",
    image: { url: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=900", storage: "external" },
    displayOrder: 10,
    isFeatured: false,
  },
];

const runSeed = async () => {
  if (process.env.NODE_ENV === "production") {
    console.error("REFUSING TO SEED: NODE_ENV is set to production.");
    process.exit(1);
  }

  await connectDB(process.env.MONGO_URI);
  console.log("Connected to MongoDB for development seeding...");

  // Upsert Categories
  const categoryMap = new Map();
  for (const catData of categoriesSeed) {
    const cat = await Category.findOneAndUpdate(
      { slug: catData.slug },
      { $setOnInsert: catData },
      { new: true, upsert: true }
    );
    categoryMap.set(cat.slug, cat);
  }

  // Upsert Demo Accounts (Customer, Artisans, Admin)
  const ensureUser = async ({ fullName, email, phone, accountType }) => {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        fullName,
        email,
        phone,
        password: DEMO_PASSWORD,
        accountType,
        isEmailVerified: true,
      });
    }
    return user;
  };

  const adminUser = await ensureUser({
    fullName: "Arjun Verma (Demo Admin)",
    email: "admin@swadeshi.demo",
    phone: "9810000001",
    accountType: "admin",
  });

  const customerUser = await ensureUser({
    fullName: "Ananya Iyer (Demo Customer)",
    email: "customer@swadeshi.demo",
    phone: "9840000002",
    accountType: "customer",
  });

  const artisanSeeds = [
    {
      user: {
        fullName: "Lakshmi Devi",
        email: "lakshmi.artisan@swadeshi.demo",
        phone: "9842000011",
        accountType: "artisan",
      },
      artisan: {
        businessName: "Kanchi Silk Looms [Demo]",
        slug: "kanchi-silk-looms-demo",
        tagline: "Pure mulberry silk woven on traditional pit looms",
        bio: "Three-generation Kanchipuram weaving studio crafting heirloom silk sarees.",
        story: "Every thread we weave carries 28 years of temple-town heritage and natural zari artistry.",
        craftSpecialization: "Kanchipuram Silk Weaving",
        state: "Tamil Nadu",
        district: "Kanchipuram",
        address: "18 Pillaiyar Koil Street, Kanchipuram",
        pincode: "631501",
        experienceYears: 28,
        verificationStatus: "approved",
        isFeatured: true,
        profileImage: { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600", storage: "external" },
        coverImage: { url: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=1200", storage: "external" },
      },
    },
    {
      user: {
        fullName: "Ramesh Prajapati",
        email: "ramesh.artisan@swadeshi.demo",
        phone: "9829000022",
        accountType: "artisan",
      },
      artisan: {
        businessName: "Jaipur Blue Art Studio [Demo]",
        slug: "jaipur-blue-art-studio-demo",
        tagline: "Hand-painted quartz Blue Pottery from Jaipur",
        bio: "Traditional zero-clay quartz pottery glazed with natural cobalt and copper oxides.",
        story: "We shape quartz dough by hand and fire each vase in traditional wood-fired kilns.",
        craftSpecialization: "Jaipur Blue Pottery",
        state: "Rajasthan",
        district: "Jaipur",
        address: "42 Amer Road, Jaipur",
        pincode: "302002",
        experienceYears: 19,
        verificationStatus: "approved",
        isFeatured: true,
        profileImage: { url: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600", storage: "external" },
        coverImage: { url: "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?w=1200", storage: "external" },
      },
    },
    {
      user: {
        fullName: "Meera Patel",
        email: "meera.artisan@swadeshi.demo",
        phone: "9825000033",
        accountType: "artisan",
      },
      artisan: {
        businessName: "Kutch Mirror & Bandhani [Demo]",
        slug: "kutch-mirror-bandhani-demo",
        tagline: "Hand-tied Bandhani and Kutchi Abhla embroidery",
        bio: "Women-led artisan collective in Bhuj preserving intricate mirror work and Bandhani.",
        story: "Over 40 village women craft each shawl using natural indigo, madder, and hand-stitched mirrors.",
        craftSpecialization: "Bandhani & Kutchi Embroidery",
        state: "Gujarat",
        district: "Kutch",
        address: "12 Bhujodi Craft Village, Bhuj",
        pincode: "370020",
        experienceYears: 15,
        verificationStatus: "approved",
        isFeatured: true,
        profileImage: { url: "https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=600", storage: "external" },
        coverImage: { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=1200", storage: "external" },
      },
    },
    {
      user: {
        fullName: "Subhashish Das",
        email: "subhashish.artisan@swadeshi.demo",
        phone: "9830000044",
        accountType: "artisan",
      },
      artisan: {
        businessName: "Bankura Dokra & Terracotta [Demo]",
        slug: "bankura-dokra-terracotta-demo",
        tagline: "Lost-wax tribal bronze & Bankura terracotta",
        bio: "4,000-year-old lost-wax Dokra metal casting passed down through generations in Bengal.",
        story: "Each Dokra piece is cast in a single clay mould, making every sculpture one of a kind.",
        craftSpecialization: "Dokra Metal Craft",
        state: "West Bengal",
        district: "Bankura",
        address: "Bikna Craft Cluster, Bankura",
        pincode: "722101",
        experienceYears: 24,
        verificationStatus: "approved",
        isFeatured: true,
        profileImage: { url: "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600", storage: "external" },
        coverImage: { url: "https://images.unsplash.com/photo-1605721911519-3dfeb3be25e7?w=1200", storage: "external" },
      },
    },
    {
      user: {
        fullName: "Nandini Nair",
        email: "nandini.artisan@swadeshi.demo",
        phone: "9847000055",
        accountType: "artisan",
      },
      artisan: {
        businessName: "Malabar Coir & Cane Atelier [Demo]",
        slug: "malabar-coir-cane-atelier-demo",
        tagline: "Handwoven Kerala cane lamps & mural art",
        bio: "Sustainable natural-fiber home decor and traditional Kerala mural inspired accessories.",
        story: "Working with locally harvested bamboo, cane, and coir to build zero-waste home treasures.",
        craftSpecialization: "Bamboo & Cane Craft",
        state: "Kerala",
        district: "Thrissur",
        address: "7 Heritage Lane, Thrissur",
        pincode: "680001",
        experienceYears: 12,
        verificationStatus: "pending",
        isFeatured: false,
        profileImage: { url: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=600", storage: "external" },
      },
    },
  ];

  const artisanProfiles = [];
  for (const entry of artisanSeeds) {
    const u = await ensureUser(entry.user);
    let art = await Artisan.findOne({ user: u._id });
    if (!art) {
      art = await Artisan.create({
        ...entry.artisan,
        user: u._id,
        verifiedAt: entry.artisan.verificationStatus === "approved" ? new Date() : null,
        verifiedBy: entry.artisan.verificationStatus === "approved" ? adminUser._id : null,
      });
      await Verification.create({
        artisan: art._id,
        user: u._id,
        status: entry.artisan.verificationStatus,
        adminNotes:
          entry.artisan.verificationStatus === "approved"
            ? "Demo artisan verified for development showcase."
            : "Pending verification review (demo).",
        history: [{ status: entry.artisan.verificationStatus, notes: "Demo seed record." }],
      });
    }
    artisanProfiles.push({ user: u, artisan: art });
  }

  // Upsert Demo Products
  const productsSeed = [
    {
      title: "Kanchipuram Pure Zari Silk Saree [Demo]",
      slug: "kanchipuram-pure-zari-silk-saree-demo",
      artisanIdx: 0,
      categorySlug: "handloom-and-textiles",
      pricePaise: 549000,
      discountPricePaise: 489000,
      stock: 14,
      shortDescription: "Handwoven mulberry silk saree with temple border zari work.",
      description:
        "Woven on traditional pit looms in Kanchipuram using pure mulberry silk and tested zari threads. Includes an unstitched matching silk blouse piece.",
      materials: ["100% Mulberry Silk", "Zari Thread"],
      dimensions: "6.2 meters (including 0.8m blouse)",
      craftingTechnique: "Three-shuttle Korvai Handloom Weaving",
      originState: "Tamil Nadu",
      originDistrict: "Kanchipuram",
      careInstructions: "Dry clean only. Store wrapped in breathable muslin cloth.",
      manufacturingTimeDays: 5,
      badge: "BESTSELLER",
      tags: ["silk", "saree", "kanchipuram", "handloom", "tamil nadu"],
      isFeatured: true,
      isTrending: true,
      images: [
        { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900", storage: "external", alt: "Kanchipuram Silk Saree" },
      ],
      variants: [
        { sku: "KAN-MRN-01", name: "Color", option: "Temple Maroon & Gold", pricePaise: 489000, stock: 8 },
        { sku: "KAN-GRN-02", name: "Color", option: "Emerald Green & Gold", pricePaise: 519000, stock: 6 },
      ],
    },
    {
      title: "Jaipur Hand-Painted Blue Pottery Vase [Demo]",
      slug: "jaipur-blue-pottery-vase-demo",
      artisanIdx: 1,
      categorySlug: "pottery-and-ceramics",
      pricePaise: 159900,
      discountPricePaise: 125000,
      stock: 22,
      shortDescription: "Signature cobalt & turquoise floral motifs on hand-moulded quartz pottery.",
      description:
        "Authentic Jaipur Blue Pottery crafted without clay using powdered quartz stone, fuller's earth, and natural mineral pigments.",
      materials: ["Quartz Stone Powder", "Natural Cobalt Glaze"],
      dimensions: "26 cm height × 14 cm diameter",
      craftingTechnique: "Low-fired Glazed Quartz Pottery",
      originState: "Rajasthan",
      originDistrict: "Jaipur",
      careInstructions: "Wipe gently with a soft damp cloth. Not microwave safe.",
      manufacturingTimeDays: 3,
      badge: "GI HERITAGE",
      tags: ["blue pottery", "vase", "jaipur", "rajasthan", "decor"],
      isFeatured: true,
      isTrending: true,
      images: [
        { url: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=900", storage: "external", alt: "Jaipur Blue Pottery Vase" },
      ],
    },
    {
      title: "Bankura Dokra Brass Diya Pair [Demo]",
      slug: "bankura-dokra-brass-diya-pair-demo",
      artisanIdx: 3,
      categorySlug: "metal-crafts",
      pricePaise: 149000,
      discountPricePaise: 119000,
      stock: 18,
      shortDescription: "Lost-wax tribal Dokra brass oil lamps sculpted in West Bengal.",
      description:
        "Handcast using the ancient lost-wax (cire perdue) technique in Bankura, featuring coiled brass wire detailing and warm antique patina.",
      materials: ["Recycled Brass", "Natural Beeswax Mould"],
      dimensions: "12 cm × 9 cm each",
      craftingTechnique: "Lost-Wax Dokra Metal Casting",
      originState: "West Bengal",
      originDistrict: "Bankura",
      careInstructions: "Clean with dry soft cloth or mild tamarind paste for shine.",
      manufacturingTimeDays: 4,
      badge: "ARTISAN MADE",
      tags: ["dokra", "brass", "diya", "west bengal", "metal craft"],
      isFeatured: true,
      isTrending: true,
      images: [
        { url: "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=900", storage: "external", alt: "Dokra Brass Diya" },
      ],
    },
    {
      title: "Kutch Hand-Tied Bandhani Modal Dupatta [Demo]",
      slug: "kutch-bandhani-modal-dupatta-demo",
      artisanIdx: 2,
      categorySlug: "handloom-and-textiles",
      pricePaise: 245000,
      discountPricePaise: 199000,
      stock: 16,
      shortDescription: "Thousands of hand-tied Bandhani knots with mirror border accents.",
      description:
        "Soft modal silk dupatta hand-tied by artisans in Bhujodi and dyed in rich natural madder crimson and indigo tones.",
      materials: ["Modal Silk", "Natural Vegetable Dyes", "Glass Mirrors"],
      dimensions: "2.4 meters × 0.9 meters",
      craftingTechnique: "Hand-tied Bandhani Tie-Dye & Abhla Embroidery",
      originState: "Gujarat",
      originDistrict: "Kutch",
      careInstructions: "Dry clean recommended for first two washes.",
      manufacturingTimeDays: 4,
      badge: "HAND-TIED",
      tags: ["bandhani", "gujarat", "kutch", "dupatta"],
      isFeatured: true,
      isTrending: false,
      images: [
        { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900", storage: "external", alt: "Kutch Bandhani Dupatta" },
      ],
    },
    {
      title: "Hand-Painted Folk Heritage Canvas [Demo]",
      slug: "hand-painted-folk-heritage-canvas-demo",
      artisanIdx: 1,
      categorySlug: "paintings",
      pricePaise: 280000,
      discountPricePaise: 225000,
      stock: 9,
      shortDescription: "Intricate natural-pigment Indian miniature & folk wall art.",
      description:
        "Painted on handmade cotton paper using stone pigments and fine squirrel-hair brushes depicting traditional courtyard motifs.",
      materials: ["Handmade Cotton Paper", "Natural Mineral Pigments"],
      dimensions: "40 cm × 30 cm (unframed)",
      craftingTechnique: "Fine Brush Miniature & Folk Painting",
      originState: "Rajasthan",
      originDistrict: "Jaipur",
      careInstructions: "Frame behind UV-protective glass away from direct sunlight.",
      manufacturingTimeDays: 5,
      badge: "LIMITED EDITION",
      tags: ["painting", "folk art", "wall decor", "rajasthan"],
      isFeatured: true,
      isTrending: true,
      images: [
        { url: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=900", storage: "external", alt: "Indian Folk Painting" },
      ],
    },
    {
      title: "Handcrafted Tribal Silver Jhumka Earrings [Demo]",
      slug: "tribal-silver-jhumka-earrings-demo",
      artisanIdx: 2,
      categorySlug: "jewelry",
      pricePaise: 185000,
      discountPricePaise: 155000,
      stock: 25,
      shortDescription: "Oxidized silver-tone filigree jhumkas inspired by Kutchi heirlooms.",
      description:
        "Lightweight artisanal filigree jhumka earrings finished with oxidized patina and tiny ghungroo drops.",
      materials: ["92.5 Silver Alloy", "Handcrafted Filigree"],
      dimensions: "4.5 cm drop length",
      craftingTechnique: "Hand-soldered Filigree",
      originState: "Gujarat",
      originDistrict: "Kutch",
      careInstructions: "Store in an airtight pouch away from moisture and perfume.",
      manufacturingTimeDays: 2,
      badge: "HANDCRAFTED",
      tags: ["jewelry", "jhumka", "silver", "gujarat"],
      isFeatured: false,
      isTrending: true,
      images: [
        { url: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=900", storage: "external", alt: "Silver Jhumka Earrings" },
      ],
    },
    {
      title: "Terracotta Hand-Carved Table Planter [Demo]",
      slug: "terracotta-hand-carved-table-planter-demo",
      artisanIdx: 3,
      categorySlug: "home-decor",
      pricePaise: 95000,
      discountPricePaise: 79000,
      stock: 30,
      shortDescription: "Breathable Bankura red-clay planter with carved geometric frieze.",
      description:
        "Wheel-thrown terracotta planter crafted by Bankura potters, ideal for indoor ferns and succulents.",
      materials: ["Natural Riverbed Clay"],
      dimensions: "18 cm height × 16 cm diameter",
      craftingTechnique: "Wheel-Thrown & Hand-Carved Terracotta",
      originState: "West Bengal",
      originDistrict: "Bankura",
      careInstructions: "Rinse with water; avoid harsh chemical cleaners.",
      manufacturingTimeDays: 3,
      badge: "ECO FRIENDLY",
      tags: ["terracotta", "planter", "home decor", "west bengal"],
      isFeatured: true,
      isTrending: false,
      images: [
        { url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=900", storage: "external", alt: "Terracotta Planter" },
      ],
    },
    {
      title: "Carved Rosewood Elephant Keepsake [Demo]",
      slug: "carved-rosewood-elephant-keepsake-demo",
      artisanIdx: 0,
      categorySlug: "wooden-handicrafts",
      pricePaise: 215000,
      discountPricePaise: null,
      stock: 11,
      shortDescription: "Hand-chiselled South Indian wooden sculpture finished with natural beeswax.",
      description:
        "Carved from sustainably sourced seasoned wood by master woodcarvers in Tamil Nadu.",
      materials: ["Seasoned Hardwood", "Natural Beeswax Polish"],
      dimensions: "18 cm × 12 cm × 15 cm",
      craftingTechnique: "Traditional Hand-Chiselled Wood Carving",
      originState: "Tamil Nadu",
      originDistrict: "Kanchipuram",
      careInstructions: "Dust with dry microfiber cloth.",
      manufacturingTimeDays: 4,
      badge: "HERITAGE",
      tags: ["wood", "carving", "tamil nadu", "decor"],
      isFeatured: false,
      isTrending: true,
      images: [
        { url: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=900", storage: "external", alt: "Carved Wooden Craft" },
      ],
    },
  ];

  const createdProducts = [];
  for (const pData of productsSeed) {
    const ownerArtisan = artisanProfiles[pData.artisanIdx];
    const cat = categoryMap.get(pData.categorySlug);
    let prod = await Product.findOne({ slug: pData.slug });
    if (!prod) {
      prod = await Product.create({
        artisan: ownerArtisan.artisan._id,
        createdBy: ownerArtisan.user._id,
        category: cat._id,
        title: pData.title,
        slug: pData.slug,
        shortDescription: pData.shortDescription,
        description: pData.description,
        pricePaise: pData.pricePaise,
        discountPricePaise: pData.discountPricePaise,
        stock: pData.stock,
        images: pData.images,
        variants: pData.variants || [],
        materials: pData.materials,
        dimensions: pData.dimensions,
        craftingTechnique: pData.craftingTechnique,
        originState: pData.originState,
        originDistrict: pData.originDistrict,
        careInstructions: pData.careInstructions,
        manufacturingTimeDays: pData.manufacturingTimeDays,
        badge: pData.badge,
        tags: pData.tags,
        status: "approved",
        isFeatured: pData.isFeatured,
        isTrending: pData.isTrending,
        ratingAverage: 4.8,
        ratingCount: 1,
        soldCount: 12,
      });
    }
    createdProducts.push(prod);
  }

  // Upsert Demo Customer Address
  let customerAddr = await Address.findOne({ user: customerUser._id });
  if (!customerAddr) {
    customerAddr = await Address.create({
      user: customerUser._id,
      fullName: "Ananya Iyer",
      phone: "9840000002",
      line1: "24 Cathedral Road, Gopalapuram",
      city: "Chennai",
      district: "Chennai",
      state: "Tamil Nadu",
      pincode: "600086",
      label: "Home",
      isDefault: true,
    });
  }

  // Upsert Demo Coupons
  await Coupon.findOneAndUpdate(
    { code: "SWADESHI10" },
    {
      $setOnInsert: {
        code: "SWADESHI10",
        description: "10% off on handcrafted orders above ₹1,000 (Demo Coupon)",
        discountType: "percentage",
        discountValue: 10,
        minOrderPaise: 100000,
        maxDiscountPaise: 100000,
        validUntil: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
    },
    { upsert: true }
  );

  await Coupon.findOneAndUpdate(
    { code: "CRAFT250" },
    {
      $setOnInsert: {
        code: "CRAFT250",
        description: "Flat ₹250 off on orders above ₹2,000 (Demo Coupon)",
        discountType: "flat_paise",
        discountValue: 25000,
        minOrderPaise: 200000,
        validUntil: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
    },
    { upsert: true }
  );

  // Upsert Sample Demo Delivered Order & Verified Reviews
  const existingDemoOrder = await Order.findOne({ orderNumber: "SWD-DEMO-1001" });
  if (!existingDemoOrder && createdProducts.length >= 2) {
    const p1 = createdProducts[0];
    const p2 = createdProducts[1];
    const p1Price = p1.discountPricePaise || p1.pricePaise;
    const p2Price = p2.discountPricePaise || p2.pricePaise;
    const subtotalPaise = p1Price + p2Price;
    const taxPaise = Math.round((subtotalPaise * 500) / 10000);
    const totalPaise = subtotalPaise + taxPaise;

    const demoOrder = await Order.create({
      orderNumber: "SWD-DEMO-1001",
      invoiceNumber: "INV-DEMO-1001",
      user: customerUser._id,
      items: [
        {
          product: p1._id,
          artisan: p1.artisan,
          titleSnapshot: p1.title,
          slugSnapshot: p1.slug,
          imageSnapshot: p1.images[0]?.url || "",
          artisanNameSnapshot: artisanProfiles[0].artisan.businessName,
          unitPricePaiseSnapshot: p1Price,
          quantity: 1,
          lineTotalPaise: p1Price,
          fulfillmentStatus: "Delivered",
          deliveredAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        },
        {
          product: p2._id,
          artisan: p2.artisan,
          titleSnapshot: p2.title,
          slugSnapshot: p2.slug,
          imageSnapshot: p2.images[0]?.url || "",
          artisanNameSnapshot: artisanProfiles[1].artisan.businessName,
          unitPricePaiseSnapshot: p2Price,
          quantity: 1,
          lineTotalPaise: p2Price,
          fulfillmentStatus: "Delivered",
          deliveredAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        },
      ],
      shippingAddressSnapshot: {
        fullName: customerAddr.fullName,
        phone: customerAddr.phone,
        line1: customerAddr.line1,
        city: customerAddr.city,
        state: customerAddr.state,
        pincode: customerAddr.pincode,
        country: "India",
      },
      shippingMethod: "standard",
      paymentMethod: "cod",
      paymentStatus: "paid",
      orderStatus: "Delivered",
      subtotalPaise,
      discountPaise: 0,
      shippingPaise: 0,
      codFeePaise: 0,
      taxRateBps: 500,
      taxPaise,
      totalPaise,
      deliveredAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      timeline: [
        { status: "Confirmed", note: "Demo order confirmed.", actorRole: "system" },
        { status: "Delivered", note: "Demo order delivered.", actorRole: "artisan" },
      ],
    });

    await Payment.create({
      order: demoOrder._id,
      user: customerUser._id,
      gateway: "cod",
      amountPaise: totalPaise,
      status: "cod_collected",
      auditLog: [{ event: "DEMO_SEED", status: "cod_collected", details: "Demo seed payment" }],
    });

    await Review.findOneAndUpdate(
      { user: customerUser._id, product: p1._id },
      {
        $setOnInsert: {
          user: customerUser._id,
          product: p1._id,
          artisan: p1.artisan,
          order: demoOrder._id,
          rating: 5,
          title: "Exquisite Kanchipuram craftsmanship",
          comment:
            "The silk luster and traditional temple border are breathtaking. Truly heirloom quality.",
          isVerifiedPurchase: true,
        },
      },
      { upsert: true }
    );

    await Review.findOneAndUpdate(
      { user: customerUser._id, product: p2._id },
      {
        $setOnInsert: {
          user: customerUser._id,
          product: p2._id,
          artisan: p2.artisan,
          order: demoOrder._id,
          rating: 5,
          title: "Stunning Jaipur Blue Pottery",
          comment:
            "Arrived safely packaged. The cobalt glaze brightens up our entire living room.",
          isVerifiedPurchase: true,
        },
      },
      { upsert: true }
    );
  }

  // Upsert Demo Banner
  await Banner.findOneAndUpdate(
    { title: "Celebrating Living Indian Craftsmanship [Demo]" },
    {
      $setOnInsert: {
        title: "Celebrating Living Indian Craftsmanship [Demo]",
        subtitle: "Explore GI-inspired textiles, pottery, and metalware directly from verified Indian artisans.",
        eyebrow: "FESTIVE HERITAGE EDIT",
        ctaText: "Explore Collection",
        ctaLink: "/discover",
        imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=1400",
        placement: "promo",
        displayOrder: 1,
        isActive: true,
      },
    },
    { upsert: true }
  );

  console.log("\n=== SWADESHI DEV SEED COMPLETE ===");
  console.log("Development demo accounts (password:", DEMO_PASSWORD, "):");
  console.log("  Customer : customer@swadeshi.demo");
  console.log("  Artisan  : lakshmi.artisan@swadeshi.demo");
  console.log("  Admin    : admin@swadeshi.demo");
  console.log("Demo coupons: SWADESHI10, CRAFT250");

  await mongoose.connection.close();
  process.exit(0);
};

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
