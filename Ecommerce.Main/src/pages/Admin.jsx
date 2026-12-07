import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import AdminSidebar from "@/components/admin/AdminSidebar";
import EntityManager from "@/components/admin/EntityManager";
import Dashboard from "@/components/admin/Dashboard";
import Reports from "@/components/admin/Reports";
import { SECTIONS } from "@/components/admin/sections";
import { useAuth } from "@/lib/AuthContext";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function Admin() {
  const [activeKey, setActiveKey] = useState("dashboard");
  const navigate = useNavigate();
  const { user, isLoadingAuth } = useAuth();
  const role = user?.role ?? "";

  const findSection = (key) => {
    for (const g of SECTIONS) {
      const item = g.items.find((i) => i.key === key);
      if (item) return item;
    }
    return SECTIONS[0].items[0];
  };

  const active = findSection(activeKey);

  if (isLoadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-900/10 border-t-emerald-900" />
      </div>
    );
  }
  if (role !== "Admin") return <Navigate to="/store" replace />;

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-stone-50/80 backdrop-blur-xl">
        <div className="container-app flex items-center justify-between gap-3 py-3 sm:py-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <BrandLogo size="sm" />
            <span className="hidden h-7 w-px bg-emerald-900/15 sm:block" />
            <p className="truncate font-display text-sm text-emerald-950 sm:text-lg">Admin Console</p>
          </div>
          <button
            onClick={() => navigate("/store")}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-emerald-900/70 ring-1 ring-emerald-900/15 transition hover:bg-emerald-900/5"
          >
            <ArrowLeft className="h-4 w-4" /> Store
          </button>
        </div>
      </header>

      <div className="container-app flex flex-col gap-5 py-5 sm:py-6 lg:flex-row lg:gap-8 lg:py-8">
        <AdminSidebar sections={SECTIONS} active={activeKey} onSelect={setActiveKey} />
        <main className="min-w-0 flex-1">
          {active.component === "dashboard" ? (
            <Dashboard />
          ) : active.component === "reports" ? (
            <Reports />
          ) : (
            <EntityManager section={active} userRole={role} username={user.username} />
          )}
        </main>
      </div>
    </div>
  );
}