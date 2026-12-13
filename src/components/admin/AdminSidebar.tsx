import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Building2, Calculator, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminLang } from "@/hooks/useAdminLang";
import LanguageSwitch from "@/components/admin/LanguageSwitch";

const TEXT = {
  ur: {
    brand: "المدینہ",
    subtitle: "پروجیکٹ ٹریکر",
    dashboard: "ڈیش بورڈ",
    installments: "قسط پلان",
    openMenu: "مینو کھولیں",
    closeMenu: "مینو بند کریں",
    logout: "لاگ آؤٹ",
  },
  en: {
    brand: "Al-Madina",
    subtitle: "Project tracker",
    dashboard: "Dashboard",
    installments: "Installment plan",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    logout: "Log out",
  },
};

const LINKS = [
  { to: "/admin/dashboard", label: "dashboard", icon: LayoutDashboard },
  { to: "/admin/installments", label: "installments", icon: Calculator },
] as const;

/**
 * Fixed sidebar on desktop (md+), on the right in Urdu and on the left in
 * English; collapses into a hamburger-triggered
 * slide-in drawer on mobile, since there's no room for a 240px fixed rail
 * below the md breakpoint.
 */
export default function AdminSidebar() {
  const { lang } = useAdminLang();
  const t = TEXT[lang];
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate("/admin", { replace: true });
  };

  return (
    <>
      {/* ── Mobile top bar ── */}
      <div className="md:hidden fixed top-0 inset-x-0 h-14 bg-secondary border-b border-white/10 flex items-center justify-between px-4 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <p className="text-sm font-bold text-white">{t.brand}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <button
            onClick={() => setOpen(true)}
            className="p-2 text-white/70 hover:text-white transition-colors"
            aria-label={t.openMenu}
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── Mobile drawer overlay ── */}
      {open && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── Sidebar / drawer ── */}
      <aside
        className={`fixed top-0 start-0 h-full w-60 bg-secondary border-e border-white/10 flex flex-col z-50 transition-transform duration-200 md:translate-x-0 ${
          open ? "translate-x-0" : lang === "ur" ? "translate-x-full" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">{t.brand}</p>
              <p className="text-xs text-white/40">{t.subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="md:hidden p-1 text-white/50 hover:text-white transition-colors"
            aria-label={t.closeMenu}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" onClick={() => setOpen(false)}>
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-primary/20 text-primary font-medium"
                    : "text-white/50 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {t[label]}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-white/10 space-y-3">
          <div className="hidden md:block">
            <LanguageSwitch />
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            {t.logout}
          </button>
        </div>
      </aside>
    </>
  );
}
