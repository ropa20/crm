"use client";

import React, { Suspense, useEffect, useState } from "react";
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
  faBars,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { faConnectdevelop } from "@fortawesome/free-brands-svg-icons";
import { usePermissions } from "../contexts/permissionContext";
import { useEmployeeContext } from "../contexts/employeeContext";
import { usePersistentPage } from "../hooks/usePersistentPage";
import socket from "../lib/socket";
import apiClient from "../utils/apiClient";

const UserAvatar = ({ name, email }: { name: string; email: string }) => {
  const initials =
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";

  return (
    <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10 flex-shrink-0">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 shadow-lg">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="text-white text-sm font-semibold truncate leading-tight">
          {name || "ADMIN"}
        </p>
        <p className="text-slate-400 text-xs truncate leading-tight">
          {email || ""}
        </p>
      </div>
    </div>
  );
};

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
    className="group flex items-center justify-between w-full px-4 py-2.5 mt-2 rounded-lg hover:bg-white/5 transition-all"
  >
    <span className="text-[10px] font-bold tracking-widest uppercase text-slate-500">
      {title}
    </span>
    <FontAwesomeIcon
      icon={isOpen ? faChevronDown : faChevronRight}
      className="text-xs text-slate-500 transition-transform"
    />
  </button>
);

const NavItem = ({
  icon,
  label,
  isActive,
  onClick,
}: {
  icon: any;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`group flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-200
      ${isActive
        ? "bg-gradient-to-r from-blue-600/90 to-cyan-500/80 text-white shadow-lg shadow-blue-900/30"
        : "text-slate-400 hover:text-white hover:bg-white/8"
      }`}
  >
    <FontAwesomeIcon icon={icon} className="w-[15px] h-[15px] flex-shrink-0" />
    <span className="text-[13px] font-medium leading-tight truncate">
      {label}
    </span>
  </button>
);

const SidebarContent: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { changePage } = usePersistentPage(1);
  const { permissions, role } = usePermissions();
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(true);
  const [coachOpen, setCoachOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  const handleNav = (path: string) => {
    changePage(1);
    router.push(path);
  };

  const toggleLead = () => setLeadOpen((v) => !v);
  const toggleCoach = () => setCoachOpen((v) => !v);
  const toggleHr = () => setHrOpen((v) => !v);

const filterNav = (nav: any) => {
  if (nav.alwaysVisible) return true;

  if (nav.permission === "leave" && role === "HR") return true;

  if (["mydatabaseleads", "transfer", "mytask"].includes(nav.permission))
    return role === "EMPLOYEE";

  if (nav.showFor && nav.showFor !== "ALL" && nav.showFor !== role)
    return false;

  return (
    permissions === "all" || permissions?.[nav.permission]?.includes("view")
  );
};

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
          label: "Users",
          link: "/user",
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
        { icon: faUser,   label: "Students",   link: "/student",   permission: "student", showFor: "ALL" },
        { icon: faBook,   label: "Batch",      link: "/batch",     permission: "batch",   showFor: "ALL" },
        {
          icon: faCalendarCheck,
          label: "Slots",
          link: "/slots",
          permission: "slots",
          showFor: "ALL",
        },
        { icon: faTv,     label: "Faculty",    link: "/faculty",   permission: "faculty", showFor: "ALL" },
        { icon: faTableList, label: "Attendance", link: "/attendance", permission: "attendance", showFor: "ALL" },
        { icon: faMoneyBill, label: "Fees",    link: "/fee",       permission: "fee",     showFor: "ALL" },
      ],
    },
    {
      title: "HR System",
      prefix: "/hrSystem",
      items: [
        { icon: faPeopleGroup, label: "Employees", link: "/employee", permission: "employee", showFor: "ALL" },
        { icon: faUserFriends, label: "HR",        link: "/hr",       permission: "employee", showFor: "ADMIN" },
        { icon: faSuitcase,    label: "Jobs",      link: "/job",      permission: "job",      showFor: "ALL" },
        { icon: faCalendarCheck, label: "Leave",   link: "/leave",    permission: "leave",    showFor: "ALL",  alwaysVisible: true },
      
        { icon: faFileAlt,     label: "Salary",    link: "/salary",   permission: "salary",   showFor: "ALL" },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-black/60 z-50 transition-opacity duration-300 md:hidden ${
          isSidebarOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      {/* Sidebar with Proper Scrolling */}
      <aside
        className={`
          fixed md:relative top-0 left-0 z-50 md:z-40
          h-screen w-72 md:w-64
          bg-[#0f172a] border-r border-white/[0.06]
          shadow-2xl shadow-black/40
          transition-transform duration-300 ease-out
          flex flex-col
          md:translate-x-0
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
        style={{
          background: "linear-gradient(180deg, #0f172a 0%, #0d1526 60%, #0a1020 100%)",
        }}
      >
        {/* Logo - Fixed at top */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/[0.06] flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0 shadow-lg">
            <FontAwesomeIcon icon={faGripHorizontal} className="text-white text-xs" />
          </div>
          <div className="hidden md:block">
            <img src="/europass.logo.png" alt="Logo" className="h-7 object-contain" />
          </div>
        </div>

        {/* User Avatar - Fixed */}
        <UserAvatar name={employeeName || ""} email={employeeEmail || ""} />

        {/* Profile - Fixed */}
        <div className="px-2 pt-3 pb-1 flex-shrink-0">
          <NavItem
            icon={faUser}
            label="Profile"
            isActive={pathname === "/profile"}
            onClick={() => handleNav("/profile")}
          />
        </div>

        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto py-2 px-2 custom-sidebar-scroll">
          {navSections.map((sec) => {
            const isOpen =
              sec.title === "Lead Management" ? leadOpen :
              sec.title === "Coaching System" ? coachOpen : hrOpen;

            const onToggle =
              sec.title === "Lead Management" ? toggleLead :
              sec.title === "Coaching System" ? toggleCoach : toggleHr;

            return (
              <div key={sec.title}>
                <SectionToggle title={sec.title} isOpen={isOpen} onToggle={onToggle} />

                <div
                  className={`overflow-hidden transition-all duration-300 space-y-0.5 ${
                    isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  {sec.items.filter(filterNav).map((nav: any) => {
                    const fullLink = sec.prefix + nav.link;
                    const isActive = pathname.includes(fullLink);

                    return (
                      <NavItem
                        key={nav.label}
                        icon={nav.icon}
                        label={nav.label}
                        isActive={isActive}
                        onClick={() => handleNav(fullLink)}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Logout - Fixed at bottom */}
        <div className="flex-shrink-0 px-2 py-3 border-t border-white/[0.06]">
          <Link href="/" onClick={logout} className="block">
            <button className="group flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-rose-500/20 transition-all">
              <FontAwesomeIcon icon={faSignOut} className="w-[15px] h-[15px]" />
              <span className="text-[13px] font-medium">Logout</span>
            </button>
          </Link>
        </div>
      </aside>

      {/* Mobile Hamburger Button */}
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 left-4 z-[60] md:hidden p-2.5 rounded-xl bg-white shadow-lg text-gray-700 hover:bg-gray-100 active:bg-gray-200 transition-all"
      >
        <FontAwesomeIcon icon={isSidebarOpen ? faTimes : faBars} className="text-xl" />
      </button>
    </>
  );
};

const Sidebar: React.FC = () => (
  <Suspense fallback={<aside className="w-14 md:w-64 h-screen bg-[#0f172a]" />}>
    <SidebarContent />
  </Suspense>
);

export default Sidebar;