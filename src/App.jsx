import { useState, useRef, useEffect } from "react";

// ── Catalog ──────────────────────────────────────────────────────────────────
const ALL_PRODUCTS = [
  { id: 1,  name: "Foam Cannon Kit",           category: "Kits",       price: 89.99,  badge: "Best Seller",  description: "Complete foam cannon setup with lance, gallon of soap, and microfiber towels.", image: "🫧", memberOnly: false },
  { id: 2,  name: "Ceramic Coating Pro",        category: "Protection", price: 129.99, badge: "Pro Grade",    description: "9H hardness ceramic coating kit. 2 years of hydrophobic protection.", image: "✨", memberOnly: false },
  { id: 3,  name: "Interior Detail Kit",        category: "Kits",       price: 64.99,  badge: null,           description: "All-in-one interior kit: UV protectant, leather conditioner, fabric spray, and brushes.", image: "🧹", memberOnly: false },
  { id: 4,  name: "Iron Decontamination Spray", category: "Products",   price: 24.99,  badge: "Essential",    description: "Dissolves brake dust and iron particles. Safe on all painted surfaces.", image: "🧪", memberOnly: false },
  { id: 5,  name: "Dual Action Polisher",       category: "Tools",      price: 159.99, badge: "New",          description: "Variable speed DA polisher with 5 pads. Removes swirls and light scratches.", image: "⚙️", memberOnly: false },
  { id: 6,  name: "Glass Water Repellent",      category: "Protection", price: 19.99,  badge: null,           description: "Rain beads off at 40+ mph. Easy 5-minute application.", image: "🌧️", memberOnly: false },
  { id: 7,  name: "Clay Bar Kit",               category: "Kits",       price: 34.99,  badge: null,           description: "2 clay bars + detailing spray. Removes bonded contamination.", image: "🟫", memberOnly: false },
  { id: 8,  name: "Tire Shine Applicator Set",  category: "Products",   price: 22.99,  badge: null,           description: "Water-based tire dressing with foam applicators. Non-fling formula.", image: "⚫", memberOnly: false },
  { id: 9,  name: "Waterless Wash Spray",       category: "Products",   price: 17.99,  badge: "Eco Pick",     description: "Waterless wash and wax in one spray. No hose needed.", image: "💧", memberOnly: false },
  { id: 10, name: "Pro Detailer Bundle",         category: "Kits",       price: 219.99, badge: "Members Only", description: "Foam cannon, DA polisher, ceramic coat, clay bar kit + 6 microfiber towels.", image: "🏆", memberOnly: true },
  { id: 11, name: "Graphene Coating Elite",      category: "Protection", price: 179.99, badge: "Members Only", description: "Next-gen graphene coating. 3-year protection, extreme hydrophobics.", image: "🔬", memberOnly: true },
  { id: 12, name: "Engine Bay Detail Kit",       category: "Kits",       price: 49.99,  badge: "Members Only", description: "Degreaser, brush set, dressing spray — show-ready engine bay.", image: "🔧", memberOnly: true },
];

const CATEGORIES    = ["All", "Kits", "Tools", "Products", "Protection"];
const MEMBER_DISC   = 0.10;           // 10% product discount
const PTS_PER_DOLLAR = 10;            // points earned per $1
const PTS_REDEEM_RATE = 0.01;         // 1 pt = $0.01
const FREE_SHIP_MIN = 49.99;
const MONTHLY_PRICE = 9.99;
const ANNUAL_PRICE  = parseFloat((MONTHLY_PRICE * 12 * 0.80).toFixed(2)); // 20% off = $95.90

// Built-in promo codes
const PROMO_CODES = {
  WELCOME10:  { type: "percent", value: 10,    desc: "10% off your order" },
  DETAIL5:    { type: "flat",    value: 5,     desc: "$5 off your order" },
  FREESHIP:   { type: "ship",    value: 0,     desc: "Free shipping" },
  SUMMER20:   { type: "percent", value: 20,    desc: "20% summer discount" },
};

const genId    = () => Math.random().toString(36).slice(2, 9).toUpperCase();
const genRef   = () => "DP-" + Math.random().toString(36).slice(2, 6).toUpperCase();
const todayStr = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// ── Component ────────────────────────────────────────────────────────────────
export default function DetailProStore() {
  const [user,         setUser]         = useState(null);
  const [authMode,     setAuthMode]     = useState(null);   // "login"|"signup"|"upgrade"
  const [authForm,     setAuthForm]     = useState({ name: "", email: "", password: "", refCode: "" });
  const [authError,    setAuthError]    = useState("");
  const [memberPlan,   setMemberPlan]   = useState("monthly"); // "monthly"|"annual"
  const [cart,         setCart]         = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [panel,        setPanel]        = useState(null);   // "cart"|"ai"|"account"|"pricing"
  const [messages,     setMessages]     = useState([{ role: "assistant", content: "Hey! I'm your DetailPro assistant. Tell me about your car or what you're trying to achieve — I'll point you to the right products." }]);
  const [chatInput,    setChatInput]    = useState("");
  const [aiLoading,    setAiLoading]    = useState(false);
  const [toast,        setToast]        = useState(null);
  const [ready,        setReady]        = useState(false);
  // Cart extras
  const [promoInput,   setPromoInput]   = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError,   setPromoError]   = useState("");
  const [redeemPts,    setRedeemPts]    = useState(0);
  // Referral copy state
  const [refCopied,    setRefCopied]    = useState(false);

  const msgEnd = useRef(null);

  // ── Storage ──
  const sGet = async (k) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch { return null; } };
  const sSet = async (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  // ── Init ──
  useEffect(() => {
    (async () => {
      const session = await sGet("dp:session");
      if (session?.email) {
        const u = await sGet(`dp:user:${session.email}`);
        if (u) { setUser(u); const c = await sGet(`dp:cart:${session.email}`); if (c) setCart(c); }
      }
      setReady(true);
    })();
  }, []); // eslint-disable-line

  useEffect(() => { msgEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { if (user) sSet(`dp:cart:${user.email}`, cart); }, [cart, user]);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2800); };
  const isMember = user?.memberSince != null;

  // ── Auth ──
  const doSignup = async () => {
    setAuthError("");
    const { name, email, password, refCode } = authForm;
    if (!name || !email || !password) return setAuthError("All fields are required.");
    if (password.length < 6) return setAuthError("Password must be 6+ characters.");
    if (await sGet(`dp:user:${email}`)) return setAuthError("Account already exists. Please sign in.");
    // Referral bonus
    let refBonus = 0;
    if (refCode) {
      const refOwner = await sGet(`dp:ref:${refCode.toUpperCase()}`);
      if (refOwner) {
        const refUser = await sGet(`dp:user:${refOwner}`);
        if (refUser) {
          const updated = { ...refUser, points: refUser.points + 500 };
          await sSet(`dp:user:${refOwner}`, updated);
          refBonus = 250;
        }
      }
    }
    const myRef = genRef();
    const u = { name, email, password, points: 250 + refBonus, joinDate: todayStr(), orders: [], referralCode: myRef, referrals: 0, memberSince: null, memberPlan: null };
    await sSet(`dp:user:${email}`, u);
    await sSet(`dp:ref:${myRef}`, email);
    await sSet("dp:session", { email });
    setUser(u); setAuthMode(null); setAuthForm({ name: "", email: "", password: "", refCode: "" });
    flash(refBonus ? `Welcome! You got ${250 + refBonus} bonus points 🎉` : "Welcome to DetailPro! 🎉 250 bonus points added.");
  };

  const doLogin = async () => {
    setAuthError("");
    const { email, password } = authForm;
    if (!email || !password) return setAuthError("Email and password required.");
    const u = await sGet(`dp:user:${email}`);
    if (!u || u.password !== password) return setAuthError("Invalid email or password.");
    await sSet("dp:session", { email });
    setUser(u); const c = await sGet(`dp:cart:${email}`); if (c) setCart(c);
    setAuthMode(null); setAuthForm({ name: "", email: "", password: "", refCode: "" });
    flash(`Welcome back, ${u.name.split(" ")[0]}! ✦`);
  };

  const doLogout = async () => {
    await sSet("dp:session", null);
    setUser(null); setCart([]); setPanel(null); setAppliedPromo(null); setRedeemPts(0);
    flash("Signed out.");
  };

  const doUpgrade = async () => {
    if (!user) return;
    const price = memberPlan === "annual" ? ANNUAL_PRICE : MONTHLY_PRICE;
    const updated = { ...user, memberSince: todayStr(), memberPlan, points: user.points + 500 };
    await sSet(`dp:user:${user.email}`, updated);
    setUser(updated); setAuthMode(null); setPanel("account");
    flash(`🏆 You're now a DetailPro Member! +500 bonus points & ${memberPlan === "annual" ? "annual" : "monthly"} plan activated.`);
  };

  const doCancelMembership = async () => {
    const updated = { ...user, memberSince: null, memberPlan: null };
    await sSet(`dp:user:${user.email}`, updated);
    setUser(updated);
    flash("Membership cancelled.");
  };

  // ── Cart ──
  const addToCart = (p) => {
    if (p.memberOnly && !isMember) { flash("Members only — upgrade to unlock."); return; }
    setCart(prev => { const ex = prev.find(i => i.id === p.id); return ex ? prev.map(i => i.id === p.id ? { ...i, qty: i.qty + 1 } : i) : [...prev, { ...p, qty: 1 }]; });
    flash(`${p.name} added ✓`);
  };
  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.id !== id));
  const updateQty = (id, d) => setCart(prev => prev.map(i => i.id === id ? { ...i, qty: Math.max(1, i.qty + d) } : i));

  // ── Promo ──
  const applyPromo = () => {
    setPromoError("");
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (!PROMO_CODES[code]) return setPromoError("Invalid promo code.");
    setAppliedPromo({ code, ...PROMO_CODES[code] });
    setPromoInput("");
    flash(`Promo "${code}" applied ✓`);
  };

  // ── Pricing calc ──
  const subtotal   = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const memberDisc = isMember ? subtotal * MEMBER_DISC : 0;
  const afterMember = subtotal - memberDisc;

  let promoDisc = 0;
  if (appliedPromo) {
    if (appliedPromo.type === "percent") promoDisc = afterMember * (appliedPromo.value / 100);
    if (appliedPromo.type === "flat")    promoDisc = Math.min(appliedPromo.value, afterMember);
  }
  const afterPromo = afterMember - promoDisc;

  const maxRedeemable = user ? Math.min(user.points, Math.floor(afterPromo / PTS_REDEEM_RATE)) : 0;
  const redeemValue   = redeemPts * PTS_REDEEM_RATE;
  const afterRedeem   = Math.max(0, afterPromo - redeemValue);

  const freeShip = (isMember && afterRedeem >= FREE_SHIP_MIN) || appliedPromo?.type === "ship";
  const shipping  = cart.length === 0 ? 0 : freeShip ? 0 : 9.99;
  const total     = afterRedeem + shipping;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  // ── Checkout ──
  const doCheckout = async () => {
    if (!cart.length || !user) return;
    const pts = Math.floor(total * PTS_PER_DOLLAR);
    const totalSaved = (memberDisc + promoDisc + redeemValue + (freeShip && !appliedPromo?.type === "ship" ? 9.99 : 0)).toFixed(2);
    const order = {
      id: `DP-${genId()}`, date: todayStr(),
      items: cart.map(i => ({ name: i.name, qty: i.qty, price: i.price })),
      total: total.toFixed(2), saved: totalSaved,
      promo: appliedPromo?.code || null, pointsRedeemed: redeemPts,
    };
    const updated = { ...user, points: user.points - redeemPts + pts, orders: [order, ...user.orders] };
    await sSet(`dp:user:${user.email}`, updated);
    setUser(updated); setCart([]); setAppliedPromo(null); setRedeemPts(0); setPanel(null);
    flash(`Order placed! +${pts.toLocaleString()} points earned 🏆`);
  };

  // ── AI ──
  const sendMsg = async () => {
    if (!chatInput.trim() || aiLoading) return;
    const txt = chatInput.trim(); setChatInput("");
    const next = [...messages, { role: "user", content: txt }];
    setMessages(next); setAiLoading(true);
    const catalog = ALL_PRODUCTS.map(p => `- ${p.name} ($${p.price})${p.memberOnly ? " [MEMBERS ONLY]" : ""}: ${p.description}`).join("\n");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000,
          system: `You are a friendly, expert auto detailing assistant for DetailPro. Be concise (under 120 words), practical, conversational. Recommend from:\n${catalog}\nMember-only items require a paid membership ($9.99/mo or $95.90/yr). Never invent products.`,
          messages: next.map(m => ({ role: m.role, content: m.content })) })
      });
      const d = await res.json();
      setMessages(prev => [...prev, { role: "assistant", content: d.content?.[0]?.text || "Something went wrong." }]);
    } catch { setMessages(prev => [...prev, { role: "assistant", content: "Connection error. Try again." }]); }
    setAiLoading(false);
  };

  const copyRef = () => {
    if (user?.referralCode) { navigator.clipboard.writeText(user.referralCode).catch(() => {}); setRefCopied(true); setTimeout(() => setRefCopied(false), 2000); }
  };

  const filtered = activeCategory === "All" ? ALL_PRODUCTS : ALL_PRODUCTS.filter(p => p.category === activeCategory);

  if (!ready) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "sans-serif", color: "#999", fontSize: 14 }}>Loading…</div>;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#f8f7f4", minHeight: "100vh", color: "#1a1a1a" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap" rel="stylesheet" />

      {/* Toast */}
      {toast && <div style={T.toast}>{toast}</div>}

      {/* ── Header ── */}
      <header style={T.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={T.logoText}>DetailPro</span>
          <span style={T.logoBadge}>STORE</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {user ? (
            <>
              <button onClick={() => setPanel(p => p === "account" ? null : "account")} style={btnStyle("ghost")}>
                <span style={T.ptsPill}>{isMember ? "⭐" : "✦"} {user.points.toLocaleString()} pts</span>
                <span>{user.name.split(" ")[0]}</span>
              </button>
              {!isMember && <button onClick={() => setPanel("pricing")} style={btnStyle("purple")}>Upgrade</button>}
              <button onClick={() => setPanel(p => p === "ai" ? null : "ai")} style={btnStyle("ghost")}>✦ Ask AI</button>
            </>
          ) : (
            <>
              <button onClick={() => { setAuthMode("login"); setAuthError(""); }} style={btnStyle("ghost")}>Sign In</button>
              <button onClick={() => { setAuthMode("signup"); setAuthError(""); }} style={btnStyle("outline")}>Join Free</button>
              <button onClick={() => setPanel("pricing")} style={btnStyle("purple")}>Membership</button>
            </>
          )}
          <button onClick={() => setPanel(p => p === "cart" ? null : "cart")} style={btnStyle("dark")}>
            Cart{cartCount > 0 ? ` (${cartCount})` : ""}
          </button>
        </div>
      </header>

      {/* ── Hero ── */}
      <div style={T.hero}>
        <p style={T.eyebrow}>Professional Auto Detailing</p>
        <h1 style={T.heroTitle}>Everything you need.<br />Nothing you don't.</h1>
        <p style={T.heroSub}>Shop pro-grade detailing products or <span style={{ color: "#bbb", textDecoration: "underline", cursor: "pointer" }} onClick={() => setPanel("ai")}>ask our AI</span> to build your kit.</p>
        {!isMember ? (
          <div style={T.heroBanner}>
            <span>✦ Members get 10% off, free shipping, exclusive products, points & more</span>
            <button onClick={() => setPanel("pricing")} style={T.heroBannerBtn}>See Plans →</button>
          </div>
        ) : (
          <div style={{ ...T.heroBanner, background: "rgba(124,58,237,0.15)", border: "1px solid rgba(124,58,237,0.3)" }}>
            <span>⭐ Active {user.memberPlan === "annual" ? "Annual" : "Monthly"} Member · {user.points.toLocaleString()} points · Welcome back, {user.name.split(" ")[0]}!</span>
          </div>
        )}
      </div>

      {/* ── Filters ── */}
      <div style={T.filters}>
        {CATEGORIES.map(cat => (
          <button key={cat} onClick={() => setActiveCategory(cat)} style={{ ...T.filterBtn, ...(activeCategory === cat ? T.filterActive : {}) }}>{cat}</button>
        ))}
        {!isMember && <span style={{ fontSize: 11, color: "#aaa", marginLeft: "auto" }}>🔒 Members-only items unlock with membership</span>}
      </div>

      {/* ── Products ── */}
      <main style={T.grid}>
        {filtered.map(p => {
          const locked = p.memberOnly && !isMember;
          const mPrice = isMember ? (p.price * (1 - MEMBER_DISC)).toFixed(2) : null;
          return (
            <div key={p.id} style={{ ...T.card, opacity: locked ? 0.75 : 1 }}>
              <div style={T.cardImg}>
                <span style={{ fontSize: 48 }}>{p.image}</span>
                {p.badge && <span style={{ ...T.badge, ...(p.memberOnly ? T.badgePurple : {}) }}>{p.badge}</span>}
                {locked && <div style={T.lockOverlay}><span style={{ fontSize: 20 }}>🔒</span><span style={{ fontSize: 11, marginTop: 2 }}>Members Only</span></div>}
              </div>
              <div style={T.cardBody}>
                <span style={T.cardCat}>{p.category}</span>
                <h3 style={T.cardName}>{p.name}</h3>
                <p style={T.cardDesc}>{p.description}</p>
                <div style={T.cardFooter}>
                  <div>
                    <span style={T.cardPrice}>${p.price}</span>
                    {mPrice && <span style={T.mPrice}> → ${mPrice}</span>}
                  </div>
                  <button onClick={() => addToCart(p)} style={{ ...T.addBtn, ...(locked ? T.addBtnLocked : {}) }}>
                    {locked ? "Unlock" : "Add to Cart"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </main>

      {/* ══════════════ MODALS ══════════════ */}

      {/* ── Auth Modal ── */}
      {authMode && authMode !== "upgrade" && (
        <div style={T.overlay}>
          <div onClick={() => setAuthMode(null)} style={T.overlayBg} />
          <div style={T.modal}>
            <button onClick={() => setAuthMode(null)} style={T.closeAbs}>✕</button>
            <h2 style={T.modalTitle}>{authMode === "signup" ? "Create Account" : "Sign In"}</h2>
            {authMode === "signup" && <p style={T.modalSub}>Join free — get <strong>250 bonus points</strong> and access to your account.</p>}
            {authError && <p style={T.authErr}>{authError}</p>}
            {authMode === "signup" && <input style={T.input} placeholder="Full name" value={authForm.name} onChange={e => setAuthForm(f => ({ ...f, name: e.target.value }))} />}
            <input style={T.input} placeholder="Email" type="email" value={authForm.email} onChange={e => setAuthForm(f => ({ ...f, email: e.target.value }))} />
            <input style={T.input} placeholder="Password" type="password" value={authForm.password} onChange={e => setAuthForm(f => ({ ...f, password: e.target.value }))} onKeyDown={e => e.key === "Enter" && (authMode === "signup" ? doSignup() : doLogin())} />
            {authMode === "signup" && <input style={T.input} placeholder="Referral code (optional)" value={authForm.refCode} onChange={e => setAuthForm(f => ({ ...f, refCode: e.target.value }))} />}
            <button onClick={authMode === "signup" ? doSignup : doLogin} style={T.darkFullBtn}>
              {authMode === "signup" ? "Create Account" : "Sign In"}
            </button>
            <p style={T.authSwitch}>
              {authMode === "signup" ? "Already have an account? " : "New here? "}
              <span style={T.authLink} onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); setAuthError(""); }}>
                {authMode === "signup" ? "Sign in" : "Join free"}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* ── Slide Panels ── */}
      {panel && (
        <div style={T.overlay}>
          <div onClick={() => setPanel(null)} style={T.overlayBg} />
          <div style={{ ...T.slidePanel, width: panel === "pricing" ? "min(560px, 98vw)" : "min(400px, 98vw)" }}>

            {/* ── Pricing Panel ── */}
            {panel === "pricing" && (
              <>
                <div style={T.panelHead}>
                  <h2 style={T.panelTitle}>DetailPro Membership</h2>
                  <button onClick={() => setPanel(null)} style={T.closeBtn}>✕</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
                  <p style={{ fontSize: 13, color: "#777", marginTop: 0, lineHeight: 1.6 }}>Unlock everything DetailPro has to offer — save more on every order.</p>
                  {/* Plan Toggle */}
                  <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
                    {["monthly", "annual"].map(plan => (
                      <button key={plan} onClick={() => setMemberPlan(plan)} style={{ flex: 1, border: memberPlan === plan ? "2px solid #7c3aed" : "1px solid #e5e5e5", background: memberPlan === plan ? "#faf5ff" : "#fff", borderRadius: 12, padding: "16px 12px", cursor: "pointer", textAlign: "center", position: "relative" }}>
                        {plan === "annual" && <span style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", background: "#7c3aed", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 10px", borderRadius: 20 }}>SAVE 20%</span>}
                        <p style={{ margin: "0 0 4px", fontWeight: 700, fontSize: 16 }}>{plan === "monthly" ? `$${MONTHLY_PRICE}/mo` : `$${ANNUAL_PRICE}/yr`}</p>
                        <p style={{ margin: 0, fontSize: 12, color: "#888" }}>{plan === "monthly" ? "Billed monthly" : `Only $${(ANNUAL_PRICE / 12).toFixed(2)}/mo`}</p>
                      </button>
                    ))}
                  </div>
                  {/* Perks list */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
                    {[
                      ["🏷️", "10% off every product"],
                      ["🚚", "Free shipping on orders $50+"],
                      ["🔒", "Access to Members-Only products"],
                      ["⭐", "10 loyalty points per $1 spent"],
                      ["💰", "Redeem points for order discounts"],
                      ["🎁", "500 bonus points on signup"],
                      ["🔗", "Referral program — earn 500 pts per friend"],
                      ["🎟️", "Exclusive promo codes"],
                    ].map(([icon, text]) => (
                      <div key={text} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
                        <span style={{ fontSize: 18 }}>{icon}</span><span>{text}</span>
                      </div>
                    ))}
                  </div>
                  {user ? (
                    isMember ? (
                      <div style={{ background: "#f0fdf4", borderRadius: 10, padding: "14px", textAlign: "center" }}>
                        <p style={{ margin: 0, fontWeight: 600, color: "#22a06b" }}>⭐ You're already a {user.memberPlan === "annual" ? "Annual" : "Monthly"} Member!</p>
                      </div>
                    ) : (
                      <button onClick={doUpgrade} style={{ ...T.darkFullBtn, background: "#7c3aed", marginTop: 0 }}>
                        Start {memberPlan === "annual" ? "Annual" : "Monthly"} Membership — {memberPlan === "annual" ? `$${ANNUAL_PRICE}/yr` : `$${MONTHLY_PRICE}/mo`}
                      </button>
                    )
                  ) : (
                    <>
                      <button onClick={() => { setPanel(null); setAuthMode("signup"); }} style={{ ...T.darkFullBtn, background: "#7c3aed", marginTop: 0 }}>
                        Create Account to Join
                      </button>
                      <p style={{ fontSize: 12, color: "#aaa", textAlign: "center", marginTop: 8 }}>Free account required. No credit card info stored in this demo.</p>
                    </>
                  )}
                </div>
              </>
            )}

            {/* ── Cart Panel ── */}
            {panel === "cart" && (
              <>
                <div style={T.panelHead}>
                  <h2 style={T.panelTitle}>Your Cart</h2>
                  <button onClick={() => setPanel(null)} style={T.closeBtn}>✕</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px" }}>
                  {cart.length === 0 ? <p style={{ color: "#aaa", fontSize: 14 }}>Your cart is empty.</p> : (
                    <>
                      {cart.map(item => (
                        <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid #f5f5f5" }}>
                          <span style={{ fontSize: 24 }}>{item.image}</span>
                          <div style={{ flex: 1 }}>
                            <p style={{ margin: 0, fontWeight: 500, fontSize: 13 }}>{item.name}</p>
                            <p style={{ margin: "2px 0 0", color: "#999", fontSize: 12 }}>${item.price}</p>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <button onClick={() => updateQty(item.id, -1)} style={T.qtyBtn}>−</button>
                            <span style={{ fontSize: 13, minWidth: 16, textAlign: "center" }}>{item.qty}</span>
                            <button onClick={() => updateQty(item.id, 1)} style={T.qtyBtn}>+</button>
                          </div>
                          <button onClick={() => removeFromCart(item.id)} style={{ background: "none", border: "none", color: "#ccc", cursor: "pointer", fontSize: 14 }}>✕</button>
                        </div>
                      ))}

                      {/* Promo Code */}
                      <div style={{ marginTop: 14, marginBottom: 4 }}>
                        <p style={{ fontSize: 12, fontWeight: 600, margin: "0 0 6px" }}>Promo Code</p>
                        <div style={{ display: "flex", gap: 8 }}>
                          <input value={promoInput} onChange={e => setPromoInput(e.target.value)} onKeyDown={e => e.key === "Enter" && applyPromo()} placeholder="Enter code" style={{ ...T.input, flex: 1, padding: "8px 12px" }} />
                          <button onClick={applyPromo} style={{ background: "#1a1a1a", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12, cursor: "pointer" }}>Apply</button>
                        </div>
                        {promoError && <p style={{ fontSize: 11, color: "#e74c3c", margin: "4px 0 0" }}>{promoError}</p>}
                        {appliedPromo && (
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f0fdf4", borderRadius: 8, padding: "6px 10px", marginTop: 6, fontSize: 12 }}>
                            <span style={{ color: "#22a06b" }}>✓ {appliedPromo.code} — {appliedPromo.desc}</span>
                            <button onClick={() => setAppliedPromo(null)} style={{ background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: 12 }}>✕</button>
                          </div>
                        )}
                        <p style={{ fontSize: 10, color: "#bbb", margin: "4px 0 0" }}>Try: WELCOME10 · DETAIL5 · FREESHIP · SUMMER20</p>
                      </div>

                      {/* Redeem Points */}
                      {isMember && user.points > 0 && (
                        <div style={{ marginTop: 12, marginBottom: 4 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                            <p style={{ fontSize: 12, fontWeight: 600, margin: 0 }}>Redeem Points</p>
                            <span style={{ fontSize: 11, color: "#888" }}>{user.points.toLocaleString()} available</span>
                          </div>
                          <input type="range" min={0} max={maxRedeemable} step={100} value={redeemPts} onChange={e => setRedeemPts(Number(e.target.value))} style={{ width: "100%", accentColor: "#7c3aed" }} />
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#888" }}>
                            <span>0 pts</span>
                            <span style={{ color: "#7c3aed", fontWeight: 600 }}>{redeemPts.toLocaleString()} pts = −${redeemValue.toFixed(2)}</span>
                            <span>{maxRedeemable.toLocaleString()} pts</span>
                          </div>
                        </div>
                      )}

                      {/* Totals */}
                      <div style={{ paddingTop: 12, marginTop: 8, borderTop: "1px solid #ebebeb" }}>
                        <SRow label="Subtotal" val={`$${subtotal.toFixed(2)}`} />
                        {isMember && memberDisc > 0 && <SRow label="Member discount (10%)" val={`−$${memberDisc.toFixed(2)}`} green />}
                        {appliedPromo && promoDisc > 0 && <SRow label={`Promo: ${appliedPromo.code}`} val={`−$${promoDisc.toFixed(2)}`} green />}
                        {redeemPts > 0 && <SRow label={`Points redeemed (${redeemPts.toLocaleString()})`} val={`−$${redeemValue.toFixed(2)}`} green />}
                        <SRow label="Shipping" val={shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`} green={shipping === 0} />
                        {!freeShip && isMember && afterRedeem < FREE_SHIP_MIN && afterRedeem > 0 && (
                          <p style={{ fontSize: 10, color: "#aaa", margin: "0 0 6px" }}>Add ${(FREE_SHIP_MIN - afterRedeem).toFixed(2)} more for free shipping</p>
                        )}
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 16, paddingTop: 8, borderTop: "1px solid #ebebeb", marginTop: 4 }}>
                          <span>Total</span><span>${total.toFixed(2)}</span>
                        </div>
                        {user && <p style={{ fontSize: 11, color: "#888", textAlign: "right", margin: "4px 0 0" }}>Earn ~{Math.floor(total * PTS_PER_DOLLAR).toLocaleString()} points</p>}
                      </div>

                      {user ? (
                        <button onClick={doCheckout} style={T.darkFullBtn}>Place Order</button>
                      ) : (
                        <>
                          <button onClick={() => { setPanel(null); setAuthMode("login"); }} style={T.darkFullBtn}>Sign In to Checkout</button>
                          <p style={{ fontSize: 11, color: "#aaa", textAlign: "center", marginTop: 6 }}>Members save 10% + free shipping.</p>
                        </>
                      )}
                    </>
                  )}
                </div>
              </>
            )}

            {/* ── AI Panel ── */}
            {panel === "ai" && (
              <>
                <div style={T.panelHead}>
                  <div>
                    <h2 style={T.panelTitle}>✦ AI Assistant</h2>
                    <p style={{ margin: "2px 0 0", fontSize: 11, color: "#aaa" }}>Powered by Claude</p>
                  </div>
                  <button onClick={() => setPanel(null)} style={T.closeBtn}>✕</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {messages.map((m, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                      <div style={{ maxWidth: "82%", background: m.role === "user" ? "#1a1a1a" : "#f5f4f1", color: m.role === "user" ? "#fff" : "#1a1a1a", borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px", padding: "9px 13px", fontSize: 13, lineHeight: 1.6 }}>{m.content}</div>
                    </div>
                  ))}
                  {aiLoading && <div style={{ display: "flex" }}><div style={{ background: "#f5f4f1", borderRadius: "12px 12px 12px 2px", padding: "9px 13px", fontSize: 16, color: "#bbb" }}>···</div></div>}
                  <div ref={msgEnd} />
                </div>
                <div style={{ padding: "12px 20px", borderTop: "1px solid #f0f0f0", display: "flex", gap: 8 }}>
                  <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMsg()} placeholder="Ask about products, your car…" style={{ ...T.input, flex: 1 }} />
                  <button onClick={sendMsg} disabled={aiLoading || !chatInput.trim()} style={{ background: "#1a1a1a", color: "#fff", border: "none", borderRadius: 8, padding: "10px 14px", cursor: "pointer", fontSize: 14 }}>↑</button>
                </div>
              </>
            )}

            {/* ── Account Panel ── */}
            {panel === "account" && user && (
              <>
                <div style={T.panelHead}>
                  <h2 style={T.panelTitle}>My Account</h2>
                  <button onClick={() => setPanel(null)} style={T.closeBtn}>✕</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px" }}>
                  {/* Profile card */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, background: "#f8f7f4", borderRadius: 10, padding: "12px", marginBottom: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: isMember ? "#7c3aed" : "#1a1a1a", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 600, flexShrink: 0 }}>{user.name[0].toUpperCase()}</div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{user.name}</p>
                      <p style={{ margin: "1px 0 0", fontSize: 11, color: "#999" }}>{user.email}</p>
                      <p style={{ margin: "1px 0 0", fontSize: 11, color: isMember ? "#7c3aed" : "#bbb" }}>
                        {isMember ? `⭐ ${user.memberPlan === "annual" ? "Annual" : "Monthly"} Member since ${user.memberSince}` : `Free account · Member since ${user.joinDate}`}
                      </p>
                    </div>
                  </div>

                  {/* Points */}
                  <div style={{ background: "#1a1a1a", color: "#fff", borderRadius: 10, padding: "14px 16px", marginBottom: 12 }}>
                    <p style={{ margin: "0 0 2px", fontSize: 10, color: "#555", textTransform: "uppercase", letterSpacing: 1 }}>Loyalty Points</p>
                    <p style={{ margin: 0, fontSize: 28, fontFamily: "'DM Serif Display', serif" }}>{user.points.toLocaleString()}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 11, color: "#666" }}>Earn {PTS_PER_DOLLAR} pts per $1 · Redeem in cart</p>
                  </div>

                  {/* Referral */}
                  <div style={{ background: "#faf5ff", border: "1px solid #e9d5ff", borderRadius: 10, padding: "14px 16px", marginBottom: 12 }}>
                    <p style={{ margin: "0 0 4px", fontSize: 12, fontWeight: 700, color: "#7c3aed" }}>🔗 Refer a Friend</p>
                    <p style={{ margin: "0 0 10px", fontSize: 12, color: "#6d28d9" }}>Share your code. You earn 500 pts when they sign up. They get 250 bonus pts.</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <div style={{ flex: 1, background: "#fff", border: "1px solid #ddd6fe", borderRadius: 8, padding: "8px 12px", fontSize: 15, fontWeight: 700, letterSpacing: 2, color: "#7c3aed", textAlign: "center" }}>{user.referralCode}</div>
                      <button onClick={copyRef} style={{ background: "#7c3aed", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 12, cursor: "pointer", fontWeight: 600, whiteSpace: "nowrap" }}>
                        {refCopied ? "Copied!" : "Copy"}
                      </button>
                    </div>
                    <p style={{ margin: "6px 0 0", fontSize: 11, color: "#a78bfa" }}>Total referrals: {user.referrals || 0}</p>
                  </div>

                  {/* Membership */}
                  {!isMember && (
                    <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
                      <p style={{ margin: "0 0 6px", fontWeight: 600, fontSize: 13 }}>⬆️ Upgrade to Membership</p>
                      <p style={{ margin: "0 0 8px", fontSize: 12, color: "#777" }}>From $9.99/mo · Unlock 10% off, free shipping, exclusive products & more.</p>
                      <button onClick={() => setPanel("pricing")} style={{ background: "#7c3aed", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>See Plans</button>
                    </div>
                  )}
                  {isMember && (
                    <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <p style={{ margin: 0, fontWeight: 600, fontSize: 13, color: "#15803d" }}>⭐ Active {user.memberPlan === "annual" ? "Annual" : "Monthly"} Plan</p>
                          <p style={{ margin: "2px 0 0", fontSize: 11, color: "#16a34a" }}>{user.memberPlan === "annual" ? `$${ANNUAL_PRICE}/yr` : `$${MONTHLY_PRICE}/mo`} · Started {user.memberSince}</p>
                        </div>
                        <button onClick={doCancelMembership} style={{ background: "none", border: "1px solid #ddd", borderRadius: 8, padding: "5px 10px", fontSize: 11, cursor: "pointer", color: "#888" }}>Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Perks grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
                    {[["10% Off", isMember ? "Active" : "Members only"], ["Free Ship", isMember ? "$50+ orders" : "Members only"], ["Excl. Items", isMember ? "Unlocked" : "Members only"], ["Promo Codes", "In your cart"]].map(([t, s]) => (
                      <div key={t} style={{ background: "#f8f7f4", borderRadius: 8, padding: "10px 12px" }}>
                        <p style={{ margin: 0, fontWeight: 600, fontSize: 12 }}>{t}</p>
                        <p style={{ margin: "2px 0 0", fontSize: 11, color: isMember ? "#22a06b" : "#aaa" }}>{s}</p>
                      </div>
                    ))}
                  </div>

                  {/* Orders */}
                  <h3 style={{ fontWeight: 600, fontSize: 14, margin: "0 0 8px" }}>Order History</h3>
                  {user.orders.length === 0 ? (
                    <p style={{ color: "#aaa", fontSize: 13 }}>No orders yet.</p>
                  ) : user.orders.map(o => (
                    <div key={o.id} style={{ background: "#f8f7f4", borderRadius: 10, padding: "11px 13px", marginBottom: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 12 }}>{o.id}</span>
                        <span style={{ fontSize: 11, color: "#aaa" }}>{o.date}</span>
                      </div>
                      {o.items.map((item, i) => <p key={i} style={{ margin: "1px 0", fontSize: 11, color: "#666" }}>{item.qty}× {item.name}</p>)}
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, paddingTop: 6, borderTop: "1px solid #ebebeb" }}>
                        <div style={{ fontSize: 11 }}>
                          {o.promo && <span style={{ color: "#7c3aed", marginRight: 6 }}>🎟 {o.promo}</span>}
                          <span style={{ color: "#22a06b" }}>Saved ${o.saved}</span>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: 12 }}>${o.total}</span>
                      </div>
                    </div>
                  ))}

                  <button onClick={doLogout} style={{ width: "100%", background: "none", border: "1px solid #e5e5e5", borderRadius: 10, padding: "11px", fontSize: 13, cursor: "pointer", marginTop: 8, color: "#888" }}>Sign Out</button>
                </div>
              </>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const T = {
  toast:       { position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: "#1a1a1a", color: "#fff", borderRadius: 10, padding: "10px 22px", fontSize: 13, fontWeight: 500, zIndex: 9999, whiteSpace: "nowrap", pointerEvents: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.2)" },
  header:      { background: "#fff", borderBottom: "1px solid #ebebeb", padding: "0 20px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, gap: 10 },
  logoText:    { fontSize: 20, fontFamily: "'DM Serif Display', serif" },
  logoBadge:   { background: "#1a1a1a", color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 20, letterSpacing: 1.5 },
  ptsPill:     { background: "#f5f4f1", borderRadius: 20, padding: "2px 8px", fontSize: 11, fontWeight: 700 },
  hero:        { background: "#1a1a1a", color: "#fff", padding: "44px 20px 38px", textAlign: "center" },
  eyebrow:     { fontSize: 10, letterSpacing: 3, textTransform: "uppercase", color: "#555", marginBottom: 8 },
  heroTitle:   { fontFamily: "'DM Serif Display', serif", fontSize: "clamp(24px, 5vw, 44px)", fontWeight: 400, margin: "0 0 10px", lineHeight: 1.18 },
  heroSub:     { color: "#888", fontSize: 13, maxWidth: 380, margin: "0 auto 18px", lineHeight: 1.6 },
  heroBanner:  { display: "inline-flex", alignItems: "center", gap: 12, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "#bbb", flexWrap: "wrap", justifyContent: "center" },
  heroBannerBtn: { background: "#fff", color: "#1a1a1a", border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 11, fontWeight: 600, cursor: "pointer" },
  filters:     { padding: "18px 20px 4px", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
  filterBtn:   { border: "1px solid #ddd", background: "#fff", color: "#555", borderRadius: 20, padding: "5px 14px", fontSize: 12, cursor: "pointer", fontWeight: 500 },
  filterActive: { border: "none", background: "#1a1a1a", color: "#fff" },
  grid:        { padding: "16px 20px 60px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 },
  card:        { background: "#fff", borderRadius: 14, overflow: "hidden", border: "1px solid #ebebeb", display: "flex", flexDirection: "column" },
  cardImg:     { background: "#f5f4f1", height: 120, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" },
  badge:       { position: "absolute", top: 10, right: 10, background: "#1a1a1a", color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 20 },
  badgePurple: { background: "#7c3aed" },
  lockOverlay: { position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", gap: 2 },
  cardBody:    { padding: "12px 14px 14px", flex: 1, display: "flex", flexDirection: "column" },
  cardCat:     { fontSize: 9, color: "#aaa", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 },
  cardName:    { margin: "3px 0 4px", fontSize: 14, fontWeight: 600 },
  cardDesc:    { fontSize: 11.5, color: "#777", lineHeight: 1.5, flex: 1, margin: "0 0 10px" },
  cardFooter:  { display: "flex", alignItems: "center", justifyContent: "space-between" },
  cardPrice:   { fontSize: 15, fontWeight: 700 },
  mPrice:      { fontSize: 11, color: "#22a06b", fontWeight: 600 },
  addBtn:      { background: "#1a1a1a", color: "#fff", border: "none", borderRadius: 8, padding: "6px 13px", fontSize: 11, fontWeight: 600, cursor: "pointer" },
  addBtnLocked: { background: "#7c3aed" },
  overlay:     { position: "fixed", inset: 0, zIndex: 200 },
  overlayBg:   { position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)" },
  modal:       { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 16, padding: "30px 26px", width: "min(420px, 93vw)", display: "flex", flexDirection: "column", gap: 11, boxSizing: "border-box" },
  closeAbs:    { position: "absolute", top: 14, right: 14, background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#bbb" },
  modalTitle:  { margin: 0, fontFamily: "'DM Serif Display', serif", fontWeight: 400, fontSize: 22 },
  modalSub:    { margin: 0, fontSize: 13, color: "#777", lineHeight: 1.5 },
  authErr:     { margin: 0, background: "#fff0f0", color: "#c0392b", borderRadius: 8, padding: "8px 12px", fontSize: 13 },
  input:       { border: "1px solid #e5e5e5", borderRadius: 8, padding: "10px 13px", fontSize: 13, outline: "none", background: "#fafafa", boxSizing: "border-box", width: "100%" },
  darkFullBtn: { background: "#1a1a1a", color: "#fff", border: "none", borderRadius: 10, padding: "12px", fontSize: 14, fontWeight: 500, cursor: "pointer", width: "100%", marginTop: 8 },
  authSwitch:  { fontSize: 12, color: "#aaa", textAlign: "center", margin: 0 },
  authLink:    { color: "#1a1a1a", fontWeight: 600, cursor: "pointer", textDecoration: "underline" },
  slidePanel:  { position: "absolute", right: 0, top: 0, bottom: 0, background: "#fff", display: "flex", flexDirection: "column", overflow: "hidden" },
  panelHead:   { padding: "16px 20px", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 },
  panelTitle:  { margin: 0, fontFamily: "'DM Serif Display', serif", fontWeight: 400, fontSize: 20 },
  closeBtn:    { background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#bbb" },
  qtyBtn:      { background: "#f5f4f1", border: "none", borderRadius: 6, width: 26, height: 26, fontSize: 15, cursor: "pointer" },
};

const btnStyle = (v) => ({
  background: v === "dark" ? "#1a1a1a" : v === "purple" ? "#7c3aed" : "none",
  color: v === "dark" || v === "purple" ? "#fff" : "#1a1a1a",
  border: v === "outline" ? "1px solid #1a1a1a" : v === "ghost" ? "1px solid #e5e5e5" : "none",
  borderRadius: 8, padding: "7px 13px", fontSize: 13, fontWeight: 500, cursor: "pointer",
  display: "flex", alignItems: "center", gap: 5,
});

function SRow({ label, val, green }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5, color: green ? "#22a06b" : "#1a1a1a" }}>
      <span>{label}</span><span>{val}</span>
    </div>
  );
}
