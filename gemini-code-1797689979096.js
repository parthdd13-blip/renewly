import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  Home,
  Layers,
  LogOut,
  MessageSquare,
  Plus,
  Send,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { to: "/", label: "Dashboard", icon: Home, exact: true },
  { to: "/subscriptions", label: "Subscriptions", icon: Layers },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
];

const PRESETS = [
  { name: "Netflix", amount: "15.98", billing_cycle: "Monthly", category: "Streaming" },
  { name: "Spotify", amount: "10.98", billing_cycle: "Monthly", category: "Music" },
  { name: "iCloud+", amount: "3.98", billing_cycle: "Monthly", category: "Cloud & Apps" },
  { name: "YouTube Premium", amount: "13.98", billing_cycle: "Monthly", category: "Streaming" },
  { name: "ChatGPT Plus", amount: "20.00", billing_cycle: "Monthly", category: "Cloud & Apps" },
];

const CATEGORIES = [
  "Streaming",
  "Music",
  "Cloud & Apps",
  "Fitness",
  "Shopping",
  "Utilities",
  "Other",
];

function getDefaultRenewalDate(cycle = "Monthly", baseDate = new Date()) {
  const d = new Date(baseDate);
  if (cycle === "Weekly") {
    d.setDate(d.getDate() + 7);
  } else if (cycle === "Yearly") {
    d.setFullYear(d.getFullYear() + 1);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString().split("T")[0];
}

export function AppShell({
  children,
  onQuickAdd,
  onCreateSubscription,
  onOpenSupport,
  onSubmitIssue,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  // Quick-add drawer state
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [billingCycle, setBillingCycle] = useState("Monthly");
  const [nextRenewalDate, setNextRenewalDate] = useState(() => getDefaultRenewalDate("Monthly"));
  const [category, setCategory] = useState("Streaming");
  const [isFreeTrial, setIsFreeTrial] = useState(false);
  const [savingSub, setSavingSub] = useState(false);
  const [savedToast, setSavedToast] = useState("");

  // Issue / chat drawer state
  const [chatOpen, setChatOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState("Bug");
  const [message, setMessage] = useState("");
  const [submittingIssue, setSubmittingIssue] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setQuickAddOpen(false);
        setChatOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isRouteActive = (item) => {
    if (item.exact) return pathname === item.to;
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  };

  const resetQuickForm = (cycle = "Monthly") => {
    setName("");
    setAmount("");
    setBillingCycle(cycle);
    setNextRenewalDate(getDefaultRenewalDate(cycle));
    setCategory("Streaming");
    setIsFreeTrial(false);
  };

  const handleOpenQuickAdd = () => {
    if (onQuickAdd && !onCreateSubscription) {
      onQuickAdd();
      return;
    }
    setChatOpen(false);
    setSavedToast("");
    resetQuickForm("Monthly");
    setQuickAddOpen(true);
  };

  const applyPreset = (preset) => {
    setName(preset.name);
    setAmount(preset.amount);
    setBillingCycle(preset.billing_cycle);
    setNextRenewalDate(getDefaultRenewalDate(preset.billing_cycle));
    setCategory(preset.category);
    setSavedToast("");
  };

  const handleCycleChange = (cycle) => {
    setBillingCycle(cycle);
    setNextRenewalDate(getDefaultRenewalDate(cycle));
  };

  const saveSubscription = async ({ addAnother = false } = {}) => {
    const numericAmount = parseFloat(amount);
    if (!name.trim() || Number.isNaN(numericAmount) || numericAmount < 0 || savingSub) {
      return;
    }

    setSavingSub(true);
    try {
      const payload = {
        name: name.trim(),
        amount: numericAmount,
        billing_cycle: billingCycle,
        next_renewal_date: nextRenewalDate,
        category,
        status: "Active",
        is_free_trial: isFreeTrial,
      };

      if (onCreateSubscription) {
        await onCreateSubscription(payload);
      } else if (onQuickAdd) {
        onQuickAdd(payload);
      } else {
        navigate({ to: "/subscriptions", search: { new: true } });
        setQuickAddOpen(false);
        return;
      }

      if (addAnother) {
        setSavedToast(`Added ${payload.name} — ready for next one`);
        resetQuickForm(billingCycle);
      } else {
        setQuickAddOpen(false);
      }
    } finally {
      setSavingSub(false);
    }
  };

  const handleQuickSubmit = async (e) => {
    e.preventDefault();
    await saveSubscription({ addAnother: false });
  };

  const handleOpenChat = () => {
    if (onOpenSupport) {
      onOpenSupport();
      return;
    }
    setQuickAddOpen(false);
    setSubmittedNotice(false);
    setChatOpen((prev) => !prev);
  };

  const handleSendIssue = async (e) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || submittingIssue) return;

    setSubmittingIssue(true);
    try {
      if (onSubmitIssue) {
        await onSubmitIssue({
          category: issueCategory,
          message: trimmed,
          page_path: pathname,
          user_email: user?.email ?? null,
        });
      }
      setMessage("");
      setSubmittedNotice(true);
    } finally {
      setSubmittingIssue(false);
    }
  };

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border/80 bg-[hsl(var(--sidebar-background))] px-4 py-7 lg:flex">
        <Link to="/" className="flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground font-display text-xl leading-none text-background">
            R
          </span>
          <span className="font-display text-[1.6rem] leading-none tracking-tight text-foreground">
            Renewly
          </span>
        </Link>

        <button
          type="button"
          onClick={handleOpenQuickAdd}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-3 py-2.5 text-sm font-medium text-background shadow-sm transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          Quick add
        </button>

        <nav aria-label="Primary navigation" className="mt-6 space-y-1">
          {NAV.map((item) => {
            const active = isRouteActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200",
                  active
                    ? "bg-card text-foreground shadow-[0_1px_2px_rgba(23,24,26,0.06)] dark:bg-[hsl(212_20%_19%)]"
                    : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className={cn("truncate", active && "font-medium")}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t border-border/70 px-2 pt-5">
          <button
            type="button"
            onClick={handleOpenChat}
            className="flex w-full items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-card"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            Report issue / Chat
          </button>

          {user?.email && (
            <p className="truncate text-xs text-muted-foreground" title={user.email}>
              {user.email}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-[248px]">
        <main className="mx-auto w-full max-w-6xl px-5 pb-36 pt-8 lg:px-10 lg:pb-20 lg:pt-12">
          {children}
        </main>
      </div>

      {/* Fast Quick-Add Drawer / Modal */}
      {quickAddOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">Quick add subscription</h2>
                <p className="text-xs text-muted-foreground">
                  Pick a preset or enter name, cost, and cycle.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickAddOpen(false)}
                aria-label="Close quick add"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* One-tap Presets */}
            <div className="mt-3">
              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Sparkles className="h-3 w-3" />
                Quick presets
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-full border border-border/80 bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:border-foreground/40"
                  >
                    {preset.name} · ${preset.amount}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleQuickSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Service name
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Disney+, Gym"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20"
                  />
                </div>
              </div>

              {/* Cycle Segmented Pills */}
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Billing cycle
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-background p-1">
                  {["Weekly", "Monthly", "Yearly"].map((cycle) => (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => handleCycleChange(cycle)}
                      className={cn(
                        "rounded-lg py-1.5 text-xs font-medium transition-colors",
                        billingCycle === cycle
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {cycle}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Next renewal
                  </label>
                  <input
                    type="date"
                    required
                    value={nextRenewalDate}
                    onChange={(e) => setNextRenewalDate(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={isFreeTrial}
                  onChange={(e) => setIsFreeTrial(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-foreground"
                />
                Currently on a free trial
              </label>

              {savedToast && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {savedToast}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={!name.trim() || !amount || savingSub}
                  onClick={() => saveSubscription({ addAnother: true })}
                  className="flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-card disabled:opacity-40"
                >
                  Save & add another
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || !amount || savingSub}
                  className="flex-1 rounded-xl bg-foreground px-3 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {savingSub ? "Saving..." : "Save subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue / Chat Popover Panel */}
      {chatOpen && (
        <div
          style={{ bottom: "calc(8.75rem + env(safe-area-inset-bottom))" }}
          className="fixed right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-border bg-card p-4 shadow-xl lg:bottom-24 lg:left-[268px] lg:right-auto"
        >
          <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
            <div>
              <p className="text-sm font-semibold text-foreground">Send an issue or note</p>
              <p className="text-[11px] text-muted-foreground">Page: {pathname}</p>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Close message box"
              className="rounded-lg p-1 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSendIssue} className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {["Bug", "Billing", "Idea", "Other"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setIssueCategory(tag)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs transition-colors",
                    issueCategory === tag
                      ? "bg-foreground font-medium text-background"
                      : "bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (submittedNotice) setSubmittedNotice(false);
              }}
              placeholder="Tell me what went wrong on your phone or what you need..."
              className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/20"
            />

            {submittedNotice && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Sent! Thanks for letting me know.
              </p>
            )}

            <button
              type="submit"
              disabled={!message.trim() || submittingIssue}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-3 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              {submittingIssue ? "Sending..." : "Send message"}
            </button>
          </form>
        </div>
      )}

      {/* Floating Mobile Action Buttons */}
      {!quickAddOpen && (
        <div
          style={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}
          className="fixed right-4 z-40 flex flex-col items-center gap-2.5 lg:hidden"
        >
          <button
            type="button"
            onClick={handleOpenChat}
            aria-label="Report issue or chat"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-transform active:scale-95"
          >
            <MessageSquare className="h-5 w-5" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={handleOpenQuickAdd}
            aria-label="Add subscription"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-foreground text-background shadow-lg transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6" strokeWidth={2.2} />
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-background/90 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2 py-2">
          {NAV.map((item) => {
            const active = isRouteActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-[11px] transition-colors",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.1 : 1.6} />
                <span className={cn("truncate", active && "font-medium")}>{item.label}</span>
              </Link>
            );
          })}
          <ThemeToggle withLabel />
        </div>
      </nav>
    </div>
  );
}