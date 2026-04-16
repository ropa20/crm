"use client";

import React, { Suspense, useEffect, useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBank, faBlog, faPeopleGroup, faFaceLaughBeam, faMoneyBill,
  faPhone, faSignOut, faSuitcase, faTv, faStore, faDatabase,
  faUser, faBook, faFile, faTable, faBuilding, faExchangeAlt,
  faFileInvoice, faFileAlt, faPlantWilt, faListCheck, faTableList,
  faUserFriends, faBell, faChevronDown, faChevronRight,
  faCalendarCheck, faSync, faPen, faChartBar, faGripHorizontal,
  faBars, faTimes, faAngleLeft, faAngleRight,
} from "@fortawesome/free-solid-svg-icons";
import { faConnectdevelop } from "@fortawesome/free-brands-svg-icons";
import { usePermissions } from "../contexts/permissionContext";
import { useEmployeeContext } from "../contexts/employeeContext";
import { usePersistentPage } from "../hooks/usePersistentPage";
import { motion, AnimatePresence } from "framer-motion";

// ── Constants ─────────────────────────────────────────────────────────────────
const SIDEBAR_EXPANDED_W = 240;
const SIDEBAR_COLLAPSED_W = 60;

// ── Types ─────────────────────────────────────────────────────────────────────
type NavItem = {
  icon: any;
  label: string;
  link: string;
  permission: string;
  showFor?: string;
  alwaysVisible?: boolean;
};

type NavSection = {
  title: string;
  prefix: string;
  icon: any;
  items: NavItem[];
};

// ── Avatar ────────────────────────────────────────────────────────────────────
const UserAvatar = ({
  name, email, collapsed,
}: { name: string; email: string; collapsed: boolean }) => {
  const initials = name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  return (
    <div className={`flex items-center gap-2.5 px-3 py-3 border-b border-white/[0.06] flex-shrink-0 transition-all duration-300 ${collapsed ? "justify-center" : ""}`}>
      <div className="relative flex-shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-violet-900/40 ring-2 ring-white/10">
          {initials}
        </div>
        {/* online dot */}
        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0d1117] shadow shadow-emerald-500/50" />
      </div>
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.2 }}
            className="min-w-0 overflow-hidden"
          >
            <p className="text-white text-[12px] font-semibold truncate leading-tight">{name || "Admin"}</p>
            <p className="text-slate-500 text-[10px] truncate leading-tight">{email || ""}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Tooltip wrapper (shows label when collapsed) ──────────────────────────────
const Tooltip = ({ label, children, collapsed }: { label: string; children: React.ReactNode; collapsed: boolean }) => {
  const [show, setShow] = useState(false);
  if (!collapsed) return <>{children}</>;
  return (
    <div className="relative" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, x: -4, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-[200] pointer-events-none"
          >
            <div className="bg-[#1e2d3d] border border-white/10 text-white text-[11px] font-medium px-2.5 py-1.5 rounded-lg shadow-xl whitespace-nowrap">
              {label}
              <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-[#1e2d3d]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Nav Item ──────────────────────────────────────────────────────────────────
const NavBtn = ({
  icon, label, isActive, onClick, collapsed,
}: { icon: any; label: string; isActive: boolean; onClick: () => void; collapsed: boolean }) => (
  <Tooltip label={label} collapsed={collapsed}>
    <button
      onClick={onClick}
      className={`relative group flex items-center gap-2.5 w-full rounded-xl transition-all duration-200 overflow-hidden
        ${collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2"}
        ${isActive
          ? "bg-gradient-to-r from-violet-600/80 to-indigo-600/70 text-white shadow shadow-violet-900/40"
          : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
        }`}
    >
      {/* Active indicator bar */}
      {isActive && (
        <motion.span
          layoutId="active-pill"
          className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-violet-400"
        />
      )}
      <FontAwesomeIcon
        icon={icon}
        className={`flex-shrink-0 transition-transform duration-200 ${collapsed ? "text-sm" : "text-[13px]"} ${isActive ? "text-white" : "text-slate-500 group-hover:text-slate-300"}`}
      />
      <AnimatePresence>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18 }}
            className="text-[12px] font-medium leading-tight truncate whitespace-nowrap"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  </Tooltip>
);

// ── Section Toggle ────────────────────────────────────────────────────────────
const SectionHeader = ({
  title, sectionIcon, isOpen, onToggle, collapsed,
}: { title: string; sectionIcon: any; isOpen: boolean; onToggle: () => void; collapsed: boolean }) => {
  if (collapsed) {
    return (
      <Tooltip label={title} collapsed={collapsed}>
        <button onClick={onToggle}
          className="flex items-center justify-center w-full py-2 mt-1 group">
          <div className={`w-5 h-px transition-all duration-200 ${isOpen ? "bg-violet-500/60" : "bg-white/10"}`} />
        </button>
      </Tooltip>
    );
  }
  return (
    <button onClick={onToggle}
      className="group flex items-center justify-between w-full px-3 py-2 mt-3 rounded-lg hover:bg-white/[0.04] transition-all">
      <div className="flex items-center gap-2">
        <FontAwesomeIcon icon={sectionIcon} className="text-[10px] text-violet-400/70" />
        <span className="text-[9px] font-bold tracking-[0.12em] uppercase text-slate-500 group-hover:text-slate-400 transition-colors">
          {title}
        </span>
      </div>
      <motion.div animate={{ rotate: isOpen ? 90 : 0 }} transition={{ duration: 0.2 }}>
        <FontAwesomeIcon icon={faChevronRight} className="text-[9px] text-slate-600 group-hover:text-slate-400 transition-colors" />
      </motion.div>
    </button>
  );
};

// ── Divider ───────────────────────────────────────────────────────────────────
const Divider = ({ collapsed }: { collapsed: boolean }) => (
  <div className={`my-1 ${collapsed ? "mx-3" : "mx-3"} h-px bg-white/[0.05]`} />
);

// ── Main Sidebar ──────────────────────────────────────────────────────────────
const SidebarContent: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { changePage } = usePersistentPage(1);
  const { permissions, role } = usePermissions();
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
  const saved = localStorage.getItem("sidebar-collapsed") === "true";
  setCollapsed(saved);
  setMounted(true);
}, []);

  // Collapse state: desktop defaults expanded, persisted in localStorage
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("sidebar-collapsed") === "true";
  });
  // Mobile open state
  const [mobileOpen, setMobileOpen] = useState(false);
  // Section open states
  const [leadOpen, setLeadOpen] = useState(true);
  const [coachOpen, setCoachOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);

  // Close mobile on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  // Persist collapse
  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
  };

  const handleNav = (path: string) => {
    changePage(1);
    router.push(path);
  };

  const filterNav = (nav: NavItem) => {
    if (nav.alwaysVisible) return true;
    if (nav.permission === "leave" && role === "HR") return true;
    if (["mydatabaseleads", "transfer", "mytask"].includes(nav.permission)) return role === "EMPLOYEE";
    if (nav.showFor && nav.showFor !== "ALL" && nav.showFor !== role) return false;
    return permissions === "all" || permissions?.[nav.permission]?.includes("view");
  };

  const navSections: NavSection[] = [
    {
      title: "Lead Management",
      prefix: "/leadSystem",
      icon: faChartBar,
      items: [
        { icon: faTv,           label: "Dashboard",              link: "/dashboard",        permission: "dashboard",      showFor: "ALL" },
        { icon: faTableList,    label: "Tasks Management",       link: "/taskmanage",       permission: "taskmanage",     showFor: "ALL", alwaysVisible: true },
        { icon: faBook,         label: "Ground Leads",           link: "/leadmanage",       permission: "leadmanage",     showFor: "ALL" },
        { icon: faDatabase,     label: "Database",               link: "/database",         permission: "database",       showFor: "ALL" },
        { icon: faDatabase,     label: "My Database",            link: "/mydatabaseleads",  permission: "mydatabaseleads",showFor: "EMPLOYEE" },
        { icon: faPlantWilt,    label: "Ground Leads",           link: "/leads",            permission: "lead",           showFor: "ALL" },
        { icon: faExchangeAlt,  label: "Transferred Leads",      link: "/transfer",         permission: "transfer",       showFor: "EMPLOYEE" },
        /* { icon: faListCheck,    label: "My Tasks",               link: "/mytask",           permission: "mytask",         showFor: "EMPLOYEE" }, */
        { icon: faStore,        label: "Clients",                link: "/client",           permission: "client",         showFor: "ALL" },
        { icon: faUserFriends,  label: "Users",                  link: "/user",             permission: "userAdmission",  showFor: "ALL" },
        { icon: faBuilding,     label: "Colleges",               link: "/college",          permission: "college",        showFor: "ALL" },
        { icon: faPhone,        label: "Enquiry",                link: "/enquiry",          permission: "enquiry",        showFor: "ALL" },
        { icon: faFileInvoice,  label: "Invoice",                link: "/invoice",          permission: "invoice",        showFor: "ALL" },
        { icon: faFile,         label: "Document Format",        link: "/format",           permission: "format",         showFor: "ALL" },
        { icon: faFaceLaughBeam,label: "Offers",                 link: "/offer",            permission: "offer",          showFor: "ALL" },
        { icon: faBlog,         label: "Blogs",                  link: "/blog",             permission: "blog",           showFor: "ALL" },
        { icon: faConnectdevelop, label: "B2B",                  link: "/b2b",              permission: "b2b",            showFor: "ALL" },
      ],
    },
    {
      title: "Coaching System",
      prefix: "/coachingSystem",
      icon: faBook,
      items: [
        { icon: faUser,         label: "Students",    link: "/student",    permission: "student",    showFor: "ALL" },
        { icon: faBook,         label: "Batch",       link: "/batch",      permission: "batch",      showFor: "ALL" },
        { icon: faCalendarCheck,label: "Slots",       link: "/slots",      permission: "slots",      showFor: "ALL" },
        { icon: faTv,           label: "Faculty",     link: "/faculty",    permission: "faculty",    showFor: "ALL" },
        { icon: faTableList,    label: "Attendance",  link: "/attendance", permission: "attendance", showFor: "ALL" },
        { icon: faMoneyBill,    label: "Fees",        link: "/fee",        permission: "fee",        showFor: "ALL" },
      ],
    },
    {
      title: "HR System",
      prefix: "/hrSystem",
      icon: faPeopleGroup,
      items: [
        { icon: faPeopleGroup,  label: "Employees",   link: "/employee",   permission: "employee",   showFor: "ALL" },
        { icon: faUserFriends,  label: "HR",          link: "/hr",         permission: "employee",   showFor: "ADMIN" },
        { icon: faSuitcase,     label: "Jobs",        link: "/job",        permission: "job",        showFor: "ALL" },
        { icon: faCalendarCheck,label: "Leave",       link: "/leave",      permission: "leave",      showFor: "ALL", alwaysVisible: true },
        { icon: faFileAlt,      label: "Salary",      link: "/salary",     permission: "salary",     showFor: "ALL" },
      ],
    },
  ];

  const sectionOpenState = [leadOpen, coachOpen, hrOpen];
  const sectionToggles  = [
    () => setLeadOpen((v) => !v),
    () => setCoachOpen((v) => !v),
    () => setHrOpen((v) => !v),
  ];

  // ── SHARED SIDEBAR INNER ─────────────────────────────────────────────────
  const SidebarInner = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div
      className="flex flex-col h-full"
      style={{ background: "linear-gradient(175deg,#0d1117 0%,#0f1724 55%,#0a0f1a 100%)" }}
    >
      {/* ── TOP: Logo + Collapse Toggle ── */}
      <div className={`flex items-center border-b border-white/[0.05] flex-shrink-0 transition-all duration-300 ${collapsed && !isMobile ? "justify-center px-2 py-3" : "px-3 py-3 gap-2.5"}`}>
        {/* Logo icon */}
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center flex-shrink-0 shadow-lg shadow-violet-900/50">
          <FontAwesomeIcon icon={faGripHorizontal} className="text-white text-xs" />
        </div>

        <AnimatePresence>
          {(!collapsed || isMobile) && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 overflow-hidden"
            >
              <img src="/europass.logo.png" alt="Logo" className="h-6 object-contain" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop collapse toggle */}
        {!isMobile && (
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={toggleCollapse}
            className={`flex-shrink-0 w-6 h-6 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-400 hover:text-white transition-all ${collapsed ? "" : ""}`}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <FontAwesomeIcon icon={collapsed ? faAngleRight : faAngleLeft} className="text-[10px]" />
          </motion.button>
        )}

        {/* Mobile close button */}
        {isMobile && (
          <button onClick={() => setMobileOpen(false)}
            className="ml-auto w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-400 hover:text-white transition-all">
            <FontAwesomeIcon icon={faTimes} className="text-[11px]" />
          </button>
        )}
      </div>

      {/* ── USER AVATAR ── */}
      <UserAvatar name={employeeName || ""} email={employeeEmail || ""} collapsed={collapsed && !isMobile} />

      {/* ── PROFILE QUICK LINK ── */}
      <div className={`px-2 pt-2 pb-1 flex-shrink-0`}>
        <NavBtn
          icon={faUser}
          label="Profile"
          isActive={pathname === "/profile"}
          onClick={() => handleNav("/profile")}
          collapsed={collapsed && !isMobile}
        />
      </div>

      <Divider collapsed={collapsed && !isMobile} />

      {/* ── SCROLLABLE NAV ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-1 px-2 space-y-0.5 sidebar-scroll">
        {navSections.map((sec, si) => {
          const isOpen = sectionOpenState[si];
          const onToggle = sectionToggles[si];
          const visibleItems = sec.items.filter(filterNav);
          if (visibleItems.length === 0) return null;

          return (
            <div key={sec.title}>
              <SectionHeader
                title={sec.title}
                sectionIcon={sec.icon}
                isOpen={isOpen}
                onToggle={onToggle}
                collapsed={collapsed && !isMobile}
              />

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="section-items"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: "easeInOut" }}
                    className="overflow-hidden space-y-0.5"
                  >
                    {visibleItems.map((nav, ni) => {
                      const fullLink = sec.prefix + nav.link;
                      const isActive = pathname.startsWith(fullLink);
                      return (
                        <motion.div
                          key={nav.label}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: ni * 0.03, duration: 0.18 }}
                        >
                          <NavBtn
                            icon={nav.icon}
                            label={nav.label}
                            isActive={isActive}
                            onClick={() => {
                              handleNav(fullLink);
                              if (isMobile) setMobileOpen(false);
                            }}
                            collapsed={collapsed && !isMobile}
                          />
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* ── LOGOUT ── */}
      <div className="flex-shrink-0 px-2 py-2.5 border-t border-white/[0.05]">
        <Tooltip label="Logout" collapsed={collapsed && !isMobile}>
          <Link href="/" onClick={logout} className="block">
            <button className={`group flex items-center gap-2.5 w-full rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-200 ${collapsed && !isMobile ? "justify-center px-0 py-2.5" : "px-3 py-2"}`}>
              <FontAwesomeIcon icon={faSignOut} className={`flex-shrink-0 transition-colors ${collapsed && !isMobile ? "text-sm" : "text-[13px]"}`} />
              <AnimatePresence>
                {(!collapsed || isMobile) && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-[12px] font-medium whitespace-nowrap"
                  >
                    Logout
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </Link>
        </Tooltip>
      </div>
    </div>
  );

  if (!mounted) {
  return (
    <div className="hidden md:flex w-[240px] h-screen 
      bg-[#0d1117] border-r border-white/[0.05]
      backdrop-blur-md animate-pulse">
      
      <div className="p-4 space-y-3">
        <div className="h-8 bg-white/5 rounded-lg"></div>
        <div className="h-8 bg-white/5 rounded-lg"></div>
        <div className="h-8 bg-white/5 rounded-lg"></div>
      </div>
      
    </div>
  );
}

  return (
    <>
      {/* ════════════════════════════════════════════════
          DESKTOP SIDEBAR — fixed, collapsible
      ════════════════════════════════════════════════ */}
      <motion.aside
        animate={{ width: collapsed ? SIDEBAR_COLLAPSED_W : SIDEBAR_EXPANDED_W }}
        transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
        className="hidden md:flex flex-col fixed top-0 left-0 h-screen z-40 border-r border-white/[0.05] shadow-2xl shadow-black/60 overflow-hidden flex-shrink-0"
        style={{ willChange: "width" }}
      >
        <SidebarInner isMobile={false} />
      </motion.aside>

      {/* Desktop spacer — pushes content right */}
      <motion.div
        animate={{ width: collapsed ? SIDEBAR_COLLAPSED_W : SIDEBAR_EXPANDED_W }}
        transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
        className="hidden md:block flex-shrink-0 h-screen"
        aria-hidden
      />

      {/* ════════════════════════════════════════════════
          MOBILE — overlay drawer
      ════════════════════════════════════════════════ */}
      {/* Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[55] bg-black/70 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            key="mobile-drawer"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="fixed top-0 left-0 h-screen w-[240px] z-[60] shadow-2xl shadow-black/80 overflow-hidden md:hidden"
          >
            <SidebarInner isMobile={true} />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── MOBILE HAMBURGER ── */}
      <AnimatePresence>
        {!mobileOpen && (
          <motion.button
            key="hamburger"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setMobileOpen(true)}
            className="fixed top-3 left-3 z-[50] md:hidden w-9 h-9 rounded-xl bg-[#0d1117] border border-white/10 shadow-xl shadow-black/60 flex items-center justify-center text-slate-300 hover:text-white hover:border-violet-500/40 transition-all"
          >
            <FontAwesomeIcon icon={faBars} className="text-sm" />
          </motion.button>
        )}
      </AnimatePresence>

      

      {/* ── CUSTOM SCROLLBAR STYLE ── */}
      <style jsx global>{`
        .sidebar-scroll::-webkit-scrollbar {
          width: 3px;
        }
        .sidebar-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-scroll::-webkit-scrollbar-thumb {
          background: rgba(139, 92, 246, 0.25);
          border-radius: 99px;
        }
        .sidebar-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(139, 92, 246, 0.5);
        }
        .sidebar-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(139, 92, 246, 0.25) transparent;
        }
      `}</style>
    </>
  );
};

const Sidebar: React.FC = () => (
  <Suspense fallback={
    <div className="hidden md:block w-[240px] flex-shrink-0 h-screen bg-[#0d1117] border-r border-white/[0.05]" />
  }>
    <SidebarContent />
  </Suspense>
);

export default Sidebar;