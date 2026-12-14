// Multi-step Checkout: Cart Review -> Address -> Shipping & Coupon -> Review & Payment (Razorpay / COD) -> Confirmation.

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  Truck,
  CreditCard,
  ShieldCheck,
  Plus,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import Loader from "../../components/common/Loader";
import { useCart } from "../../hooks/useCart";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { orderService } from "../../services/orderService";
import { cartService } from "../../services/cartService";
import { getApiErrorMessage } from "../../services/api";
import { formatINR, INDIAN_STATES, resolveMediaUrl } from "../../utils/formatters";

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

function Checkout() {
  const { items, summary, refreshCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [shippingMethod, setShippingMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponCode, setCouponCode] = useState(summary.couponCode || "");
  const [liveSummary, setLiveSummary] = useState(summary);
  const [gatewayConfig, setGatewayConfig] = useState({ razorpayConfigured: false, codSupported: true });
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    label: "Home",
    isDefault: true,
  });

  const idempotencyKey = useMemo(
    () => `swd-${user?.id || "u"}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    [user?.id]
  );

  useEffect(() => {
    Promise.all([orderService.getAddresses(), orderService.getPaymentConfig()])
      .then(([addrList, gwCfg]) => {
        setAddresses(addrList || []);
        const defaultAddr = addrList?.find((a) => a.isDefault) || addrList?.[0];
        if (defaultAddr) setSelectedAddressId(defaultAddr._id);
        else setShowNewAddressForm(true);
        if (gwCfg) {
          setGatewayConfig(gwCfg);
          if (gwCfg.razorpayConfigured) setPaymentMethod("razorpay");
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Re-fetch authoritative backend totals whenever shipping/payment/coupon changes
  useEffect(() => {
    if (items.length === 0) return;
    cartService
      .getCart({ shippingMethod, paymentMethod })
      .then((res) => {
        if (res?.summary) setLiveSummary(res.summary);
      })
      .catch(() => {});
  }, [shippingMethod, paymentMethod, items.length, couponCode]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      const saved = await orderService.createAddress(newAddress);
      setAddresses((prev) => [saved, ...prev]);
      setSelectedAddressId(saved._id);
      setShowNewAddressForm(false);
      showToast("Delivery address saved!");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to save address."), "error");
    }
  };

  const handleApplyCoupon = async () => {
    try {
      const res = await cartService.applyCoupon(couponCode.trim());
      if (res?.summary) setLiveSummary(res.summary);
      showToast(couponCode.trim() ? "Coupon applied!" : "Coupon removed.");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Invalid coupon."), "error");
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast("Please select or add a delivery address.", "error");
      setStep(2);
      return;
    }

    setPlacingOrder(true);
    try {
      const order = await orderService.createOrder({
        addressId: selectedAddressId,
        shippingMethod,
        paymentMethod,
        couponCode: liveSummary.couponCode || undefined,
        idempotencyKey,
      });

      if (paymentMethod === "cod") {
        setConfirmedOrder(order);
        await refreshCart();
        setStep(5);
        showToast("Order confirmed with Cash on Delivery!");
        return;
      }

      // Online payment via Razorpay
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error("Unable to load Razorpay payment checkout SDK.");
      }

      const rpOrder = await orderService.createRazorpayOrder(order._id);
      const rzp = new window.Razorpay({
        key: rpOrder.keyId,
        amount: rpOrder.amountPaise,
        currency: rpOrder.currency,
        name: "SWADESHI Marketplace",
        description: `Order ${rpOrder.orderNumber}`,
        order_id: rpOrder.razorpayOrderId,
        prefill: {
          name: user?.fullName || "",
          email: user?.email || "",
          contact: user?.phone || "",
        },
        theme: { color: "#164C3A" },
        handler: async (response) => {
          try {
            const verified = await orderService.verifyRazorpayPayment({
              orderId: order._id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setConfirmedOrder(verified.order);
            await refreshCart();
            setStep(5);
            showToast("Payment verified and order confirmed!");
          } catch (verifyErr) {
            showToast(getApiErrorMessage(verifyErr, "Payment verification failed."), "error");
          }
        },
        modal: {
          ondismiss: async () => {
            await orderService.recordRazorpayFailure({
              orderId: order._id,
              razorpayOrderId: rpOrder.razorpayOrderId,
              reason: "Payment modal closed before completion",
            }).catch(() => {});
            showToast("Payment cancelled before completion.", "info");
          },
        },
      });
      rzp.open();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Checkout failed. Please try again."), "error");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <Loader label="Preparing secure checkout..." />
      </MainLayout>
    );
  }

  if (step === 5 && confirmedOrder) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto px-5 py-16">
          <div className="bg-white rounded-3xl border border-[#E8E5DC] p-8 sm:p-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-[#E8F0EB] text-[#164C3A] flex items-center justify-center mx-auto">
              <CheckCircle2 size={34} />
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B85C38]">
              ORDER CONFIRMED
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#242A25]">
              Thank you for supporting Indian artisans!
            </h1>
            <p className="text-sm text-[#73796F]">
              Order Number: <strong className="text-[#242A25]">{confirmedOrder.orderNumber}</strong> ·
              Invoice: <strong className="text-[#242A25]">{confirmedOrder.invoiceNumber}</strong>
            </p>
            <p className="text-lg font-bold text-[#164C3A]">
              Total: {formatINR(confirmedOrder.totalPaise)} ({confirmedOrder.paymentMethod.toUpperCase()})
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <Link
                to={`/orders/${confirmedOrder._id}`}
                className="px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
              >
                View Order & Invoice
              </Link>
              <Link
                to="/discover"
                className="px-6 py-3 rounded-xl border border-[#164C3A] text-[#164C3A] text-sm font-semibold"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (items.length === 0) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto px-5 py-16 text-center space-y-4">
          <h1 className="font-serif text-3xl font-semibold">Your cart is empty</h1>
          <Link to="/discover" className="inline-block px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold">
            Browse Handcrafted Products
          </Link>
        </div>
      </MainLayout>
    );
  }

  const steps = ["1. Review Cart", "2. Delivery Address", "3. Shipping & Coupon", "4. Payment"];

  return (
    <MainLayout>
      <PageHeader
        eyebrow="SECURE CHECKOUT"
        title="Complete Your Order"
        breadcrumbs={[{ label: "Cart", to: "/cart" }, { label: "Checkout" }]}
      />

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        {/* Stepper */}
        <div className="flex flex-wrap gap-2 mb-8">
          {steps.map((label, idx) => {
            const sNum = idx + 1;
            return (
              <button
                type="button"
                key={label}
                onClick={() => sNum < step && setStep(sNum)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                  step === sNum
                    ? "bg-[#164C3A] text-white border-[#164C3A]"
                    : step > sNum
                    ? "bg-[#E8F0EB] text-[#164C3A] border-[#164C3A]/20"
                    : "bg-white text-[#73796F] border-[#E8E5DC]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-6">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold">Review Your Items</h2>
                {items.map((item) => (
                  <div key={item._id} className="flex items-center gap-4 py-3 border-b border-[#F0EDE4]">
                    <img
                      src={resolveMediaUrl(item.product?.images?.[0]?.url)}
                      alt={item.product?.title}
                      className="w-16 h-16 rounded-xl object-cover bg-[#F8F6F0]"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-serif font-semibold truncate">{item.product?.title}</h4>
                      <p className="text-xs text-[#73796F]">
                        Qty: {item.quantity} {item.variantLabel ? `· ${item.variantLabel}` : ""}
                      </p>
                    </div>
                    <strong className="text-sm text-[#164C3A]">{formatINR(item.lineTotalPaise)}</strong>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  Continue to Delivery Address <ArrowRight size={16} />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold flex items-center gap-2">
                    <MapPin size={20} className="text-[#164C3A]" /> Delivery Address
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowNewAddressForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#164C3A]"
                  >
                    <Plus size={16} /> {showNewAddressForm ? "Cancel" : "Add New Address"}
                  </button>
                </div>

                {addresses.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <label
                        key={addr._id}
                        className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                          selectedAddressId === addr._id
                            ? "border-[#164C3A] bg-[#E8F0EB]/40"
                            : "border-[#E8E5DC] hover:border-[#164C3A]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-sm">{addr.fullName}</span>
                          <input
                            type="radio"
                            name="address"
                            checked={selectedAddressId === addr._id}
                            onChange={() => setSelectedAddressId(addr._id)}
                            className="accent-[#164C3A]"
                          />
                        </div>
                        <p className="text-xs text-[#73796F]">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}
                          <br />
                          {addr.city}, {addr.state} - {addr.pincode}
                          <br />
                          Phone: {addr.phone}
                        </p>
                      </label>
                    ))}
                  </div>
                )}

                {showNewAddressForm && (
                  <form onSubmit={handleSaveAddress} className="bg-[#F8F6F0] rounded-2xl p-5 space-y-3">
                    <h3 className="font-serif text-lg font-semibold">New Delivery Address</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Recipient Full Name *"
                        value={newAddress.fullName}
                        onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                        className="rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
                      />
                      <input
                        required
                        maxLength={10}
                        placeholder="10-digit Phone *"
                        value={newAddress.phone}
                        onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                        className="rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <input
                      required
                      placeholder="Address Line 1 (House / Street / Craft Cluster) *"
                      value={newAddress.line1}
                      onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                      className="w-full rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        required
                        placeholder="City *"
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                        className="rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
                      />
                      <select
                        required
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                        className="rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
                      >
                        <option value="">Select State *</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <input
                        required
                        maxLength={6}
                        placeholder="6-digit PIN *"
                        value={newAddress.pincode}
                        onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                        className="rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
                    >
                      Save Address
                    </button>
                  </form>
                )}

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-2.5 rounded-xl border border-[#E8E5DC] text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={!selectedAddressId}
                    onClick={() => setStep(3)}
                    className="px-6 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="font-serif text-2xl font-semibold flex items-center gap-2">
                  <Truck size={20} className="text-[#164C3A]" /> Shipping Method & Coupon
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label
                    className={`p-4 rounded-2xl border cursor-pointer ${
                      shippingMethod === "standard"
                        ? "border-[#164C3A] bg-[#E8F0EB]/40"
                        : "border-[#E8E5DC]"
                    }`}
                  >
                    <div className="flex justify-between font-semibold text-sm">
                      <span>Standard Delivery (5-8 days)</span>
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === "standard"}
                        onChange={() => setShippingMethod("standard")}
                        className="accent-[#164C3A]"
                      />
                    </div>
                    <p className="text-xs text-[#73796F] mt-1">
                      Free above {formatINR(liveSummary.freeShippingThresholdPaise || 99900)}
                    </p>
                  </label>

                  <label
                    className={`p-4 rounded-2xl border cursor-pointer ${
                      shippingMethod === "express"
                        ? "border-[#164C3A] bg-[#E8F0EB]/40"
                        : "border-[#E8E5DC]"
                    }`}
                  >
                    <div className="flex justify-between font-semibold text-sm">
                      <span>Express Craft Courier (3-4 days)</span>
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === "express"}
                        onChange={() => setShippingMethod("express")}
                        className="accent-[#164C3A]"
                      />
                    </div>
                    <p className="text-xs text-[#73796F] mt-1">Priority dispatch across India</p>
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Promotional coupon (e.g. SWADESHI10)"
                    className="flex-1 rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-5 py-2.5 rounded-xl border border-[#164C3A] text-[#164C3A] text-sm font-semibold"
                  >
                    Apply
                  </button>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 rounded-xl border border-[#E8E5DC] text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-6 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    Continue to Payment <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="font-serif text-2xl font-semibold flex items-center gap-2">
                  <CreditCard size={20} className="text-[#164C3A]" /> Select Payment Method
                </h2>

                <div className="space-y-3">
                  <label
                    className={`block p-4 rounded-2xl border cursor-pointer ${
                      paymentMethod === "razorpay"
                        ? "border-[#164C3A] bg-[#E8F0EB]/40"
                        : "border-[#E8E5DC]"
                    } ${!gatewayConfig.razorpayConfigured ? "opacity-75" : ""}`}
                  >
                    <div className="flex justify-between items-center font-semibold text-sm">
                      <span>Razorpay Online Payment (UPI, Cards, NetBanking)</span>
                      <input
                        type="radio"
                        name="payment"
                        disabled={!gatewayConfig.razorpayConfigured}
                        checked={paymentMethod === "razorpay"}
                        onChange={() => setPaymentMethod("razorpay")}
                        className="accent-[#164C3A]"
                      />
                    </div>
                    <p className="text-xs text-[#73796F] mt-1">
                      {gatewayConfig.razorpayConfigured
                        ? "Verified HMAC-SHA256 gateway checkout."
                        : "Razorpay test keys are not configured in backend .env yet. Choose Cash on Delivery below or configure RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET."}
                    </p>
                  </label>

                  <label
                    className={`block p-4 rounded-2xl border cursor-pointer ${
                      paymentMethod === "cod"
                        ? "border-[#164C3A] bg-[#E8F0EB]/40"
                        : "border-[#E8E5DC]"
                    }`}
                  >
                    <div className="flex justify-between items-center font-semibold text-sm">
                      <span>Cash on Delivery (COD)</span>
                      <input
                        type="radio"
                        name="payment"
                        disabled={!liveSummary.codEligible}
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="accent-[#164C3A]"
                      />
                    </div>
                    <p className="text-xs text-[#73796F] mt-1">
                      {liveSummary.codEligible
                        ? "Pay via cash or UPI upon delivery."
                        : "Order total exceeds maximum COD limit."}
                    </p>
                  </label>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-2.5 rounded-xl border border-[#E8E5DC] text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={placingOrder}
                    onClick={handlePlaceOrder}
                    className="px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#103A2C] disabled:opacity-50"
                  >
                    <ShieldCheck size={17} />
                    {placingOrder
                      ? "Processing Order..."
                      : `Confirm & Pay ${formatINR(liveSummary.totalPaise)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Authoritative Totals Box */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E8E5DC] p-6 h-fit space-y-3 text-sm">
            <h3 className="font-serif text-xl font-semibold text-[#242A25]">Backend Totals</h3>
            <div className="flex justify-between">
              <span className="text-[#73796F]">Subtotal ({liveSummary.itemCount} items)</span>
              <span>{formatINR(liveSummary.subtotalPaise)}</span>
            </div>
            {liveSummary.discountPaise > 0 && (
              <div className="flex justify-between text-[#164C3A]">
                <span>Discount ({liveSummary.couponCode})</span>
                <span>-{formatINR(liveSummary.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#73796F]">Shipping ({shippingMethod})</span>
              <span>{liveSummary.shippingPaise === 0 ? "FREE" : formatINR(liveSummary.shippingPaise)}</span>
            </div>
            {liveSummary.codFeePaise > 0 && (
              <div className="flex justify-between">
                <span className="text-[#73796F]">COD Handling Fee</span>
                <span>{formatINR(liveSummary.codFeePaise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#73796F]">GST ({liveSummary.gstRatePercent || 5}%)</span>
              <span>{formatINR(liveSummary.taxPaise)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-3 border-t border-[#F0EDE4]">
              <span>Grand Total</span>
              <span className="text-[#164C3A]">{formatINR(liveSummary.totalPaise)}</span>
            </div>
          </aside>
        </div>
      </main>
    </MainLayout>
  );
}

export default Checkout;
