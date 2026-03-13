// components/Sidebar.tsx
"use client";

import React, { Suspense, useEffect, useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBank,
  faBlog,
  faPeopleGroup,
  faFaceLaughBeam,
  faMoneyBill,
  faPhone,
  faSignOut,
  faSuitcase,
  faTv,
  faStore,
  faDatabase,
  faUser,
  faBook,
  faFile,
  faTable,
  faBuilding,
  faExchangeAlt,
  faFileInvoice,
  faFileAlt,
  faPlantWilt,
  faListCheck,
  faTableList,
  faUserFriends,
  faBell,
  faChevronDown,
  faChevronRight,
  faCalendarCheck,
  faSync,
  faPen,
  faChartBar,
  faGripHorizontal,
} from "@fortawesome/free-solid-svg-icons";
import { faConnectdevelop } from "@fortawesome/free-brands-svg-icons";
import { usePermissions } from "../contexts/permissionContext";
import { useEmployeeContext } from "../contexts/employeeContext";
import { usePersistentPage } from "../hooks/usePersistentPage";
import socket from "../lib/socket";
import apiClient from "../utils/apiClient";
import InfoCard from "./infoCard";

/* ── Avatar initials helper ── */
const UserAvatar = ({ name, email }: { name: string; email: string }) => {
  const initials =
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";
  return (
    <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 shadow-lg">
        {initials}
      </div>
      <div className="hidden md:block min-w-0">
        <p className="text-white text-sm font-semibold truncate leading-tight">
          {name || "User"}
        </p>
        <p className="text-slate-400 text-xs truncate leading-tight">
          {email || ""}
        </p>
      </div>
    </div>
  );
};

/* ── Section header ── */
const SectionToggle = ({
  title,
  isOpen,
  onToggle,
}: {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
}) => (
  <button
    onClick={onToggle}
    className="group flex items-center justify-between w-full px-4 py-2.5 mt-2 rounded-lg transition-all duration-200 hover:bg-white/5"
  >
    <span className="hidden md:block text-[10px] font-bold tracking-widest uppercase text-slate-500 group-hover:text-slate-400 transition-colors">
      {title}
    </span>
    <div className="hidden md:flex w-4 h-4 items-center justify-center">
      <FontAwesomeIcon
        icon={isOpen ? faChevronDown : faChevronRight}
        className={`text-[9px] text-slate-500 group-hover:text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-0" : "-rotate-0"}`}
      />
    </div>
    {/* Mobile: show a thin divider instead */}
    <div className="block md:hidden w-5 h-px bg-white/10 mx-auto" />
  </button>
);

/* ── Nav item ── */
const NavItem = ({
  icon,
  label,
  isActive,
  onClick,
  collapsed,
}: {
  icon: any;
  label: string;
  isActive: boolean;
  onClick: () => void;
  collapsed?: boolean;
}) => (
  <button
    onClick={onClick}
    title={label}
    className={`
      group relative flex items-center w-full rounded-xl transition-all duration-200 overflow-hidden
      ${collapsed ? "justify-center px-0 py-3" : "px-3 py-2.5 gap-3"}
      ${
        isActive
          ? "bg-gradient-to-r from-blue-600/90 to-cyan-500/80 text-white shadow-lg shadow-blue-900/30"
          : "text-slate-400 hover:text-white hover:bg-white/8"
      }
    `}
    style={isActive ? {} : {}}
  >
    {/* Active indicator bar */}
    {isActive && (
      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-cyan-300" />
    )}

    {/* Icon */}
    <span
      className={`flex-shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-110 ${
        isActive ? "text-white" : "text-slate-400 group-hover:text-white"
      }`}
    >
      <FontAwesomeIcon icon={icon} className="w-[15px] h-[15px]" />
    </span>

    {/* Label */}
    <span
      className={`hidden md:block text-[13px] font-medium leading-tight truncate transition-colors duration-200 ${
        isActive ? "text-white" : "text-slate-400 group-hover:text-slate-100"
      }`}
    >
      {label}
    </span>

    {/* Tooltip for mobile */}
    <span className="md:hidden absolute left-14 z-50 whitespace-nowrap bg-slate-800 text-white text-xs px-2.5 py-1.5 rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 border border-white/10">
      {label}
    </span>
  </button>
);

/* ── Collapsible section ── */
const NavSection = ({
  title,
  prefix,
  items,
  isOpen,
  onToggle,
  filterNav,
  pathname,
  onNav,
  collapsed,
}: any) => {
  const visibleItems = items.filter(filterNav);
  if (visibleItems.length === 0) return null;

  return (
    <div className="px-2">
      <SectionToggle title={title} isOpen={isOpen} onToggle={onToggle} />
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out space-y-0.5 ${isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"}`}
      >
        {visibleItems.map((nav: any) => {
          const fullLink = prefix + nav.link;
          const isActive = pathname.includes(fullLink);
          return (
            <NavItem
              key={nav.label}
              icon={nav.icon}
              label={nav.label}
              isActive={isActive}
              onClick={() => onNav(fullLink)}
              collapsed={collapsed}
            />
          );
        })}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════ */
const SidebarContent: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { changePage } = usePersistentPage(1);
  const { permissions, role, loading, error, fetchPermissions } =
    usePermissions();
  const { employeeName, employeeEmail, employeeId, logout } =
    useEmployeeContext();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [tasks, setTasks] = useState<any[]>([]);
  const [hasRedirected, setHasRedirected] = useState(false);
  const [leadOpen, setLeadOpen] = useState(true);
  const [coachOpen, setCoachOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (!loading && !role && !hasRedirected) {
      fetchPermissions();
      setHasRedirected(true);
    }
  }, [loading, role, fetchPermissions, hasRedirected]);

  useEffect(() => {
    if (error) {
      alert("Session expired or invalid. Redirecting to login.");
      router.push("/");
    }
  }, [error, router]);

  useEffect(() => {
    if (!employeeId) return;
    socket.on("connect", () => socket.emit("join", employeeId));
    const onTask = (payload: any) => {
      setNotifications((prev) => [payload, ...prev]);
      setShowNotifications(true);
    };
    socket.on("task-updated", onTask);
    return () => {
      socket.off("task-updated", onTask);
    };
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return;
    apiClient
      .get(`/api/tasks?employeeId=${employeeId}`)
      .then((res) => setTasks(res.data.tasks))
      .catch(() => {});
  }, [employeeId]);

  const handleNav = (path: string) => {
    changePage(1);
    router.push(path);
  };

  useEffect(() => {
    setLeadOpen(pathname.startsWith("/leadSystem/"));
    setCoachOpen(pathname.startsWith("/coachingSystem/"));
    setHrOpen(pathname.startsWith("/hrSystem/"));
  }, [pathname]);

  const navSections = [
    {
      title: "Lead Management",
      prefix: "/leadSystem",
      items: [
        {
          icon: faTv,
          label: "Dashboard",
          link: "/dashboard",
          permission: "dashboard",
          showFor: "ALL",
        },
        {
          icon: faTableList,
          label: "Tasks Management",
          link: "/taskmanage",
          permission: "taskmanage",
          showFor: "ALL",
          alwaysVisible: true,
        },
        {
          icon: faBook,
          label: "Ground Leads Management",
          link: "/leadmanage",
          permission: "leadmanage",
          showFor: "ALL",
        },
        {
          icon: faDatabase,
          label: "Database",
          link: "/database",
          permission: "database",
          showFor: "ALL",
        },
        {
          icon: faDatabase,
          label: "My Database",
          link: "/mydatabaseleads",
          permission: "mydatabaseleads",
          showFor: "EMPLOYEE",
        },
        {
          icon: faPlantWilt,
          label: "Ground Leads",
          link: "/leads",
          permission: "lead",
          showFor: "ALL",
        },
        {
          icon: faExchangeAlt,
          label: "Transferred Leads",
          link: "/transfer",
          permission: "transfer",
          showFor: "EMPLOYEE",
        },
        {
          icon: faListCheck,
          label: "My Tasks",
          link: "/mytask",
          permission: "mytask",
          showFor: "EMPLOYEE",
        },
        {
          icon: faStore,
          label: "Clients",
          link: "/client",
          permission: "client",
          showFor: "ALL",
        },
        {
          icon: faUserFriends,
          label: "Users & Admission",
          link: "/userAdmission",
          permission: "userAdmission",
          showFor: "ALL",
        },
        {
          icon: faBuilding,
          label: "Colleges",
          link: "/college",
          permission: "college",
          showFor: "ALL",
        },
        {
          icon: faCalendarCheck,
          label: "Slots",
          link: "/slots",
          permission: "slots",
          showFor: "ALL",
        },
        {
          icon: faPhone,
          label: "Enquiry",
          link: "/enquiry",
          permission: "enquiry",
          showFor: "ALL",
        },
        {
          icon: faFileInvoice,
          label: "Invoice",
          link: "/invoice",
          permission: "invoice",
          showFor: "ALL",
        },
        {
          icon: faFile,
          label: "Document Format",
          link: "/format",
          permission: "format",
          showFor: "ALL",
        },
        {
          icon: faFaceLaughBeam,
          label: "Offers",
          link: "/offer",
          permission: "offer",
          showFor: "ALL",
        },
        {
          icon: faPen,
          label: "Applications",
          link: "/application",
          permission: "application",
          showFor: "ALL",
        },
        {
          icon: faBlog,
          label: "Blogs",
          link: "/blog",
          permission: "blog",
          showFor: "ALL",
        },
        {
          icon: faConnectdevelop,
          label: "B2B",
          link: "/b2b",
          permission: "b2b",
          showFor: "ALL",
        },
      ],
    },
    {
      title: "Coaching System",
      prefix: "/coachingSystem",
      items: [
        {
          icon: faUser,
          label: "Students",
          link: "/student",
          permission: "student",
          showFor: "ALL",
        },
        {
          icon: faBook,
          label: "Batch",
          link: "/batch",
          permission: "batch",
          showFor: "ALL",
        },
        {
          icon: faTv,
          label: "Faculty",
          link: "/faculty",
          permission: "faculty",
          showFor: "ALL",
        },
        {
          icon: faTableList,
          label: "Attendance",
          link: "/attendance",
          permission: "attendance",
          showFor: "ALL",
        },
        {
          icon: faMoneyBill,
          label: "Fees",
          link: "/fee",
          permission: "fee",
          showFor: "ALL",
        },
      ],
    },
    {
      title: "HR System",
      prefix: "/hrSystem",
      items: [
        {
          icon: faPeopleGroup,
          label: "Employees",
          link: "/employee",
          permission: "employee",
          showFor: "ALL",
        },
        {
          icon: faSuitcase,
          label: "Jobs",
          link: "/job",
          permission: "job",
          showFor: "ALL",
        },
        {
          icon: faCalendarCheck,
          label: "Leave",
          link: "/leave",
          permission: "leave",
          showFor: "ALL",
        },
        {
          icon: faFileAlt,
          label: "Salary",
          link: "/salary",
          permission: "salary",
          showFor: "ALL",
        },
      ],
    },
  ];

  const filterNav = (nav: any) => {
    if (nav.permission === "profile") return true;
    if (nav.alwaysVisible) return true;
    if (["mydatabaseleads", "transfer", "mytask"].includes(nav.permission))
      return role === "EMPLOYEE";
    if (nav.showFor && nav.showFor !== "ALL" && nav.showFor !== role)
      return false;
    return (
      permissions === "all" || permissions?.[nav.permission]?.includes("view")
    );
  };

  const sectionOpenMap: Record<string, boolean> = {
    "Lead Management": leadOpen,
    "Coaching System": coachOpen,
    "HR System": hrOpen,
  };

  const sectionToggleMap: Record<string, () => void> = {
    "Lead Management": () => setLeadOpen((v) => !v),
    "Coaching System": () => setCoachOpen((v) => !v),
    "HR System": () => setHrOpen((v) => !v),
  };

  return (
    <>
      <InfoCard name={employeeName || ""} email={employeeEmail || ""} />

      {/* ── Sidebar shell ── */}
      <aside
        className="
          fixed md:relative top-0 left-0 z-40
          flex flex-col
          h-screen
          w-14 md:w-64
          bg-[#0f172a]
          border-r border-white/[0.06]
          shadow-2xl shadow-black/40
          transition-all duration-300
          overflow-hidden
        "
        style={{
          background:
            "linear-gradient(180deg, #0f172a 0%, #0d1526 60%, #0a1020 100%)",
        }}
      >
        {/* ── Logo ── */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/[0.06] flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0 shadow-lg">
            <FontAwesomeIcon
              icon={faGripHorizontal}
              className="text-white text-xs"
            />
          </div>
          <div className="hidden md:block">
            <img
              src="/europass.logo.png"
              alt="Logo"
              className="h-7 object-contain"
            />
          </div>
        </div>

        {/* ── User profile strip ── */}
        <UserAvatar name={employeeName || ""} email={employeeEmail || ""} />

        {/* ── Profile nav item ── */}
        <div className="px-2 pt-3 pb-1 flex-shrink-0">
          <NavItem
            icon={faUser}
            label="Profile"
            isActive={pathname === "/profile"}
            onClick={() => handleNav("/profile")}
          />
        </div>

        {/* ── Scrollable nav ── */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden py-2 space-y-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
          {navSections.map((sec) => (
            <NavSection
              key={sec.title}
              title={sec.title}
              prefix={sec.prefix}
              items={sec.items}
              isOpen={sectionOpenMap[sec.title]}
              onToggle={sectionToggleMap[sec.title]}
              filterNav={filterNav}
              pathname={pathname}
              onNav={handleNav}
            />
          ))}
        </div>

        {/* ── Logout ── */}
        <div className="flex-shrink-0 px-2 py-3 border-t border-white/[0.06]">
          <Link href="/" onClick={logout} className="block">
            <button
              className="
                group flex items-center gap-3 w-full px-3 py-2.5 rounded-xl
                text-slate-400 hover:text-white
                hover:bg-rose-500/20
                transition-all duration-200
              "
            >
              <FontAwesomeIcon
                icon={faSignOut}
                className="w-[15px] h-[15px] flex-shrink-0 group-hover:text-rose-400 transition-colors"
              />
              <span className="hidden md:block text-[13px] font-medium group-hover:text-rose-300 transition-colors">
                Logout
              </span>
            </button>
          </Link>
        </div>
      </aside>

      <audio ref={audioRef} src="/notify.mp3" preload="auto" />
    </>
  );
};

const Sidebar: React.FC = () => (
  <Suspense
    fallback={
      <aside className="fixed md:relative top-0 left-0 z-40 w-14 md:w-64 h-screen bg-[#0f172a] border-r border-white/[0.06]" />
    }
  >
    <SidebarContent />
  </Suspense>
);

export default Sidebar;
