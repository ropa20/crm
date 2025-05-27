import React, { Suspense, useEffect, useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePermissions } from "../contexts/permissionContext";
import {
  faBank,
  faBlog,
  faPeopleGroup,
  faFaceLaughBeam,
  faMoneyBill,
  faPhone,
  faSignOut,
  faSuitcase,
  faSync,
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
  faCheckCircle,
  faEye,
  faTimes,
  faGraduationCap,
  faChevronDown,
  faChevronRight,
  faCalendarCheck,
  faFileInvoiceDollar
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import InfoCard from "./infoCard";
import { useEmployeeContext } from "../contexts/employeeContext";
import axios from "axios";
import { usePersistentPage } from "../hooks/usePersistentPage";
import NotificationPopup from "./NotificationPopup";
import apiClient from "../utils/apiClient";
import { faSquareLetterboxd } from "@fortawesome/free-brands-svg-icons";

type MarkAsReadOptions = {
  endpoint: string; // e.g., "/api/reminders"
  id: string;
  payload?: Record<string, any>; // e.g., { notified: true }
  onSuccess?: () => void; // e.g., fetchReminders
};
const POLLING_INTERVAL = 60 * 1000; // Poll every 60 seconds

const types = [
  { value: true, label: "SEEN" },
  { value: false, label: "UNSEEN" },
];

const SidebarContent = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [pollData, setPollData] = useState([]);
  const { currentPage, changePage } = usePersistentPage(1);
  const { permissions, role, loading, error, resetPermissions, fetchPermissions, email } = usePermissions();
  const [hasRedirected, setHasRedirected] = useState(false);
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();
  const [errorapi, setError] = useState<string | null>(null);
  const [leadOpen, setLeadOpen] = useState(true);
  const [coachOpen, setCoachOpen] = useState(false);
  const [leadSelected, setLeadSelected] = useState(false);
  const [coachSelected, setCoachSelected] = useState(false);
  const [hrSelected, setHrSelected] = useState(false);

  const prevRemindersRef = useRef(new Set());
  const audioRef = useRef(null);

  const adminNavigations = [
    { icon: faUser,           label: "Profile",                   link: "/profile",        permission: "profile",     showFor: "ALL" },
    { icon: faTv,             label: "Dashboard",                 link: "/dashboard",      permission: "dashboard",   showFor: "ALL" },
    { icon: faTableList,      label: "Tasks Management",         link: "/taskmanage",     permission: "taskmanage",  showFor: "ALL" },
    { icon: faDatabase,       label: "Database Management",      link: "/database",       permission: "database",    showFor: "ALL" },
    { icon: faBook,           label: "Ground Leads Management",  link: "/leadmanage",     permission: "leadmanage",  showFor: "ALL" },
    { icon: faBell,           label: "Reminder Management",      link: "/reminder",       permission: "reminder",    showFor: "ALL" },
    { icon: faListCheck,      label: "My Tasks",                 link: "/mytask",         permission: "mytask",      showFor: "EMPLOYEE" },
    { icon: faTable,          label: "My Database & Ground Leads", link: "/mydatabaseleads", permission: "mydatabase",  showFor: "EMPLOYEE" },
    { icon: faPeopleGroup,    label: "Employees",                link: "/employee",       permission: "employee",    showFor: "ALL" },
    { icon: faStore,          label: "Clients",                  link: "/client",         permission: "client",      showFor: "ALL" },
    { icon: faPlantWilt,      label: "Ground Leads",             link: "/leads",          permission: "lead",        showFor: "ALL" },
    { icon: faExchangeAlt,    label: "Transferred Leads",        link: "/transfer",       permission: "transfer",    showFor: "EMPLOYEE" },
    { icon: faUserFriends,    label: "Users & Admission Enquiries", link: "/userAdmission", permission: "userAdmission", showFor: "ALL" },
    { icon: faBuilding,       label: "Colleges",                 link: "/college",        permission: "college",     showFor: "ALL" },
    { icon: faPhone,          label: "Enquiry",                  link: "/enquiry",        permission: "enquiry",     showFor: "ALL" },
    { icon: faFileInvoice,    label: "Invoice",                  link: "/invoice",        permission: "invoice",     showFor: "ALL" },
    { icon: faFile,           label: "Document Format",          link: "/format",         permission: "format",      showFor: "ALL" },
    { icon: faFileAlt,        label: "Salary Slip",              link: "/salary",         permission: "salary",      showFor: "ALL" },
    { icon: faFaceLaughBeam,  label: "Offers",                   link: "/offer",          permission: "offer",       showFor: "ALL" },
    { icon: faSuitcase,       label: "Jobs",                     link: "/job",            permission: "job",         showFor: "ALL" },
    { icon: faSync,           label: "Forex",                    link: "/forex",          permission: "forex",       showFor: "ALL" },
    { icon: faBank,           label: "Loan",                     link: "/loan",           permission: "loan",        showFor: "ALL" },
    { icon: faMoneyBill,      label: "Paid",                     link: "/paid",           permission: "paid",        showFor: "ALL" },
    { icon: faBlog,           label: "Blogs",                    link: "/blog",           permission: "blog",        showFor: "ALL" },
  ];
  const coachingNavigations = [
    { icon: faUser,           label: "Students",                   link: "/student",        permission: "profile",     showFor: "ALL" },
    { icon: faTv,             label: "Faculty",                    link: "/faculty",        permission: "faculty",   showFor: "ALL" },
    { icon: faSquareLetterboxd,label: "Batch Management",          link: "/batch",          permission: "batch",   showFor: "ALL" },
    { icon: faTableList,      label: "Attendance",                 link: "/attendance",     permission: "attendance",   showFor: "ALL" },
    { icon: faMoneyBill,      label: "Fees",                 link: "/fee",     permission: "fee",   showFor: "ALL" },
  ];
    const hrNavigations = [
    { icon: faCalendarCheck,  label: "Leave",             link: "/leave",      permission: "leave",      showFor: "ALL" },
    { icon: faFileInvoiceDollar,label: "Payroll",          link: "/payroll",    permission: "payroll",    showFor: "ALL" },
  ];

  useEffect(() => {
    if (!loading && !role && !hasRedirected) {
      console.warn("Role is missing. Fetching permissions...");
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

  // Initialize the audio instance only on the client side.
  useEffect(() => {
    if (typeof window !== "undefined") {
      const audio = new Audio("/notify.mp3");
      audio.crossOrigin = "anonymous";
      //@ts-ignore
      audioRef.current = audio;
      audio.load();
    }
  }, []);
  
  const fetchReminders = async () => {
    if (!employeeId) {
      return;
    }
    try {
      const response = await apiClient.get(`/api/poll`, {
        params: { employeeId },
      });
      if (response?.data) {
        setPollData(response?.data?.data);
      }
    } catch (error) {
      console.error("❌ Error fetching poll data:", error);
    }
  };
  
  const markAsRead = async ({
    endpoint,
    id,
    payload = { notified: true },
    onSuccess,
  }: MarkAsReadOptions) => {
    try {
      const response = await fetch(`${endpoint}?id=${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
  
      if (response.ok && onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error(`Error marking as read for ${endpoint}:`, error);
    }
  };
  
  useEffect(() => {
    fetchReminders();
    const interval = setInterval(fetchReminders, POLLING_INTERVAL);
    return () => clearInterval(interval);
  }, [employeeId]);

  useEffect(() => {
    if (role === "EMPLOYEE") {
      fetchReminders();
      const interval = setInterval(fetchReminders, 30000);
      return () => clearInterval(interval);
    }
  }, [employeeId, role]);

  useEffect(() => {
    if (!audioRef.current || !pollData) return;
  
    const types = ["reminders", "contacts", "visit", "payments", "admissions", "users", "tasks"];
    const allItems = types.reduce((acc: any[], type: string) => {
      //@ts-ignore
      const items = pollData[type];
      if (Array.isArray(items)) {
        acc = acc.concat(items);
      }
      return acc;
    }, []);
  
    const prevIds = prevRemindersRef.current;
    const currentIds = new Set(allItems.map((item: any) => item._id));
    const hasNewItem = allItems.some((item: any) => !prevIds.has(item._id));
  
    if (hasNewItem) {
      console.log("🔔 New item detected, attempting sound");
      //@ts-ignore
      audioRef.current
      //@ts-ignore
        .play()
        .then(() => console.log("Audio played"))
        .catch((err: any) => console.error("Audio play error:", err));
    }
  
    prevRemindersRef.current = currentIds;
  }, [pollData]);   

  const handleViewReminders = () => {
    router.push(`/leadSystem/reminder`);
  };
  const handleViewtasks = () => {
    router.push(`/leadSystem/mytask`);
  };
  const isAdminSpecific = (nav: any) =>
    nav.permission === "mydatabase" || nav.permission === "transfer" || nav.permission === "mytask";
  const filteredNavigations = adminNavigations.filter((nav) => {
    const isEmployee = role === "EMPLOYEE";
    const isAdmin = role === "ADMIN";
    const isProfile = nav.permission === "profile";
    const isEmployeeSpecific =
      (nav.permission === "mydatabase" || nav.permission === "transfer" || nav.permission === "mytask") && isEmployee;
    const isGroundLeads = nav.permission === "lead";
    const hasGeneralPermission =
      permissions === "all" || permissions[nav.permission]?.includes("view");
    if (isAdmin && isGroundLeads) return false;
    return (
      isProfile ||
      isEmployeeSpecific ||
      (nav.showFor === "ALL" && hasGeneralPermission && !isAdminSpecific(nav))
    );
  });
  const handleNav = (link: string) => {
    changePage(1);
    router.push(link);
  };
 const canShow = (nav: any) => {
    if (nav.showFor === "ALL") return true;
    if (nav.showFor === "EMPLOYEE" && role === "EMPLOYEE") return true;
    return false;
  };
  // highlight if any child under leadSystem is active
  useEffect(() => {
    const isLead = pathname.startsWith("/leadSystem/");
    setLeadSelected(isLead);
    setCoachSelected(pathname.startsWith("/coachingSystem/"));
  }, [pathname]);

  return (
    <>
      <InfoCard
        name={employeeName || "Employee loading..."}
        email={employeeEmail || "Email loading..."}
        role={role}
        //@ts-ignore
        tasksAssigned={pollData?.tasks?.length || 0}
        onClickReminder={handleViewReminders}
        onClickTask={handleViewtasks}
      />
        <div
          className="sidebar h-full fixed md:relative top-0 left-0 flex flex-col bg-white shadow md:w-1/5 w-12 transition-all space-y-1 md:space-y-2"
        >
          {/* Logo */}
          <div className="flex items-center justify-center md:justify-start p-2 md:p-4">
            <img
              src="/europass.logo.png"
              alt="Logo"
              className="hidden md:block h-12"
            />
            <img
              src="/logo.png"
              alt="Logo"
              className="block md:hidden h-6"
            />
          </div>

          {/* Profile */}
          {filteredNavigations.slice(0, 1).map(tab => (
            <button
              key={tab.label}
              onClick={() => handleNav(tab.link)}
              className={`
                flex items-center w-full
                py-5
                h-12 md:h-16
                px-2 md:px-6
                ${pathname === tab.link
                  ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                  : "text-gray-700 hover:bg-gray-100"}
              `}
            >
              <FontAwesomeIcon icon={tab.icon} className="w-6 h-6 md:w-7 md:h-7" />
              <span className="hidden md:inline ml-4 text-sm">{tab.label}</span>
            </button>
          ))}

          {/* Lead Management System */}
          <button
            onClick={() => setLeadOpen(!leadOpen)}
            className={`
              flex items-center w-full
              py-5
              h-12 md:h-16
              px-2 md:px-6
              mt-1
              justify-between
              ${leadSelected
                ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                : "text-gray-700 hover:bg-gray-100"}
            `}
          >
            <span className="hidden md:inline ml-4 text-sm">
              Lead Management System
            </span>
            <FontAwesomeIcon
              icon={leadOpen ? faChevronDown : faChevronRight}
              className="w-4 h-4"
            />
          </button>
            {leadOpen &&
              filteredNavigations
                .slice(1)
                .filter(canShow)
                .map((nav, i) => {
                  const isActive = pathname.includes(nav.link);
                  return (
                    <button
                      key={nav.label}
                      onClick={() => handleNav(`/leadSystem${nav.link}`)}
                      className={`
                        flex items-center w-full
                        py-5
                        h-10 md:h-14
                        pl-3 md:pl-16
                        pr-2 md:pr-6
                        rounded-lg
                        ${isActive
                          ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                          : `text-gray-700 hover:bg-gray-200 ${i % 2 === 0 ? "bg-gray-50" : ""}`}
                      `}
                    >
                      <FontAwesomeIcon
                        icon={nav.icon}
                        className="w-5 h-5 md:w-6 md:h-6"
                      />
                      <span className="hidden md:inline ml-3 text-base text-sm">
                        {nav.label}
                      </span>
                    </button>
                  );
            })}

            {/* Coaching Management System */}
            <button
              onClick={() => setCoachOpen(!coachOpen)}
              className={`
                flex items-center w-full
                h-12 md:h-16
                px-2 md:px-6
                mt-1
                justify-between
                ${coachSelected
                  ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                  : "text-gray-700 hover:bg-gray-100"}
              `}
            >
              <span className="hidden md:inline ml-4 text-sm">
                Coaching Management System
              </span>
              <FontAwesomeIcon
                icon={coachOpen ? faChevronDown : faChevronRight}
                className="w-4 h-4"
              />
            </button>
            {coachOpen &&
              coachingNavigations
                .map((nav, i) => {
                  const isActive = pathname.includes(nav.link);
                  return (
                    <button
                      key={nav.label}
                      onClick={() => handleNav(`/coachingSystem${nav.link}`)}
                      className={`
                        flex items-center w-full
                        py-5
                        h-10 md:h-14
                        pl-3 md:pl-16
                        pr-2 md:pr-6
                        rounded-lg
                        ${isActive
                          ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                          : `text-gray-700 hover:bg-gray-200 ${i % 2 === 0 ? "bg-gray-50" : ""}`}
                      `}
                    >
                      <FontAwesomeIcon
                        icon={nav.icon}
                        className="w-5 h-5 md:w-6 md:h-6"
                      />
                      <span className="hidden md:inline ml-3 text-base text-sm">
                        {nav.label}
                      </span>
                    </button>
                  );
            })}
            {/* HR Management System */}
            <button
              onClick={() => setHrSelected(!coachOpen)}
              className={`
                flex items-center w-full
                h-12 md:h-16
                px-2 md:px-6
                mt-1
                justify-between
                ${hrSelected
                  ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                  : "text-gray-700 hover:bg-gray-100"}
              `}
            >
              <span className="hidden md:inline ml-4 text-sm">
                HR Management System
              </span>
              <FontAwesomeIcon
                icon={hrSelected ? faChevronDown : faChevronRight}
                className="w-4 h-4"
              />
            </button>
            {hrSelected &&
              hrNavigations
                .map((nav, i) => {
                  const isActive = pathname.includes(nav.link);
                  return (
                    <button
                      key={nav.label}
                      onClick={() => handleNav(`/hrSystem${nav.link}`)}
                      className={`
                        flex items-center w-full
                        py-5
                        h-10 md:h-14
                        pl-3 md:pl-16
                        pr-2 md:pr-6
                        rounded-lg
                        ${isActive
                          ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                          : `text-gray-700 hover:bg-gray-200 ${i % 2 === 0 ? "bg-gray-50" : ""}`}
                      `}
                    >
                      <FontAwesomeIcon
                        icon={nav.icon}
                        className="w-5 h-5 md:w-6 md:h-6"
                      />
                      <span className="hidden md:inline ml-3 text-base text-sm">
                        {nav.label}
                      </span>
                    </button>
                  );
            })}
            {/* Fill space */}
            <div className="flex-grow" />

            {/* Logout */}
            <Link href="/" onClick={logout} className="w-full">
              <button
                className="
                  flex items-center w-full
                  h-12 md:h-16
                  px-2 md:px-6
                  bg-gray-800 text-gray-200
                  hover:bg-gradient-to-r hover:from-blue-900 hover:to-deepblue
                "
              >
                <FontAwesomeIcon icon={faSignOut} className="w-6 h-6 md:w-7 md:h-7" />
                <span className="hidden md:inline ml-4 text-lg">Logout</span>
              </button>
            </Link>
          </div>

      {/* Notification Panel for Reminders */}
      {pollData && (
      <NotificationPopup
        pollData={pollData}
        markAsRead={markAsRead}
        fetchReminders={fetchReminders}
      />
    )}
    </>
  );
};

const Sidebar = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SidebarContent />
    </Suspense>
  );
};

export default Sidebar;
