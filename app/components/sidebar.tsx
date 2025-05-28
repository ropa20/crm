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
import { faSquareLetterboxd } from "@fortawesome/free-brands-svg-icons";

import InfoCard from "./infoCard";
import NotificationPopup from "./NotificationPopup";
import { usePermissions } from "../contexts/permissionContext";
import { useEmployeeContext } from "../contexts/employeeContext";
import { usePersistentPage } from "../hooks/usePersistentPage";
import apiClient from "../utils/apiClient";

const POLLING_INTERVAL = 60 * 1000;

const SidebarContent = () => {
  const pathname = usePathname();
  const router = useRouter();

  const { currentPage, changePage } = usePersistentPage(1);
  const { permissions, role, loading, error, fetchPermissions } = usePermissions();
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();

  const [pollData, setPollData] = useState([]);
  const [hasRedirected, setHasRedirected] = useState(false);
  const [leadOpen, setLeadOpen] = useState(true);
  const [coachOpen, setCoachOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);

  const prevIdsRef = useRef(new Set());
  const audioRef = useRef(null);

  // Permission refetch
  useEffect(() => {
    if (!loading && !role && !hasRedirected) {
      fetchPermissions();
      setHasRedirected(true);
    }
  }, [loading, role, fetchPermissions, hasRedirected]);

  // Session expiry
  useEffect(() => {
    if (error) {
      alert("Session expired or invalid. Redirecting to login.");
      router.push("/");
    }
  }, [error, router]);

  // Audio init
  // useEffect(() => {
  //   if (typeof window !== "undefined") {
  //     const audio = new Audio("/notify.mp3");
  //     audio.crossOrigin = "anonymous";
  //     audioRef.current = audio;
  //     audio.load();
  //   }
  // }, []);

  const fetchReminders = async () => {
    if (!employeeId) return;
    try {
      const res = await apiClient.get(`/api/poll`, { params: { employeeId } });
      setPollData(res.data.data || []);
    } catch (e) {
      console.error("Error fetching poll data:", e);
    }
  };

  useEffect(() => {
    fetchReminders();
    const id = setInterval(fetchReminders, role === "EMPLOYEE" ? 30000 : POLLING_INTERVAL);
    return () => clearInterval(id);
  }, [employeeId, role]);

  // useEffect(() => {
  //   if (!audioRef.current || !pollData) return;
  //   const allItems = [
  //     pollData.reminders,
  //     pollData.contacts,
  //     pollData.visit,
  //     pollData.payments,
  //     pollData.admissions,
  //     pollData.users,
  //     pollData.tasks
  //   ];
  //   const currentIds = new Set(allItems.map((i) => i?._id));
  //   const hasNew = allItems.some((i) => !prevIdsRef.current.has(i?._id));
  //   if (hasNew) audioRef.current.play().catch(console.error);
  //   prevIdsRef.current = currentIds;
  // }, [pollData]);

  //@ts-ignore
  const markAsRead = async ({ endpoint, id, payload = { notified: true }, onSuccess }) => {
    try {
      const res = await fetch(`${endpoint}?id=${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok && onSuccess) onSuccess();
    } catch (e) {
      console.error(`Error marking as read for ${endpoint}:`, e);
    }
  };

  // Navigation definitions
  const navSections = [
    {
      title: null,
      prefix: "",
      items: [
        { icon: faUser, label: "Profile", link: "/profile", permission: "profile", showFor: "ALL" }
      ]
    },
    {
      title: "Lead Management System",
      prefix: "/leadSystem",
      items: [
    { icon: faTv,             label: "Dashboard",                 link: "/dashboard",      permission: "dashboard",   showFor: "ALL" },
    { icon: faTableList,      label: "Tasks Management",         link: "/taskmanage",     permission: "taskmanage",  showFor: "ALL" },
    { icon: faDatabase,       label: "Database Management",      link: "/database",       permission: "database",    showFor: "ALL" },
    { icon: faBook,           label: "Ground Leads Management",  link: "/leadmanage",     permission: "leadmanage",  showFor: "ALL" },
    { icon: faBell,           label: "Reminder Management",      link: "/reminder",       permission: "reminder",    showFor: "ALL" },
    { icon: faListCheck,      label: "My Tasks",                 link: "/mytask",         permission: "mytask",      showFor: "EMPLOYEE" },
    { icon: faTable,          label: "My Database & Ground Leads", link: "/mydatabaseleads", permission: "mydatabase",  showFor: "EMPLOYEE" },
    { icon: faStore,          label: "Clients",                  link: "/client",         permission: "client",      showFor: "ALL" },
    { icon: faPlantWilt,      label: "Ground Leads",             link: "/leads",          permission: "lead",        showFor: "ALL" },
    { icon: faExchangeAlt,    label: "Transferred Leads",        link: "/transfer",       permission: "transfer",    showFor: "EMPLOYEE" },
    { icon: faUserFriends,    label: "Users & Admission Enquiries", link: "/userAdmission", permission: "userAdmission", showFor: "ALL" },
    { icon: faBuilding,       label: "Colleges",                 link: "/college",        permission: "college",     showFor: "ALL" },
    { icon: faPhone,          label: "Enquiry",                  link: "/enquiry",        permission: "enquiry",     showFor: "ALL" },
    { icon: faFileInvoice,    label: "Invoice",                  link: "/invoice",        permission: "invoice",     showFor: "ALL" },
    { icon: faFile,           label: "Document Format",          link: "/format",         permission: "format",      showFor: "ALL" },
    { icon: faFaceLaughBeam,  label: "Offers",                   link: "/offer",          permission: "offer",       showFor: "ALL" },
    { icon: faSuitcase,       label: "Jobs",                     link: "/job",            permission: "job",         showFor: "ALL" },
    { icon: faSync,           label: "Forex",                    link: "/forex",          permission: "forex",       showFor: "ALL" },
    { icon: faBank,           label: "Loan",                     link: "/loan",           permission: "loan",        showFor: "ALL" },
    { icon: faMoneyBill,      label: "Paid",                     link: "/paid",           permission: "paid",        showFor: "ALL" },
    { icon: faBlog,           label: "Blogs",                    link: "/blog",           permission: "blog",        showFor: "ALL" },
  ]
    },
    {
      title: "Coaching Management System",
      prefix: "/coachingSystem",
      items:  [
    { icon: faUser,           label: "Students",                   link: "/student",        permission: "student",     showFor: "ALL" },
    { icon: faTv,             label: "Faculty",                    link: "/faculty",        permission: "faculty",   showFor: "ALL" },
    { icon: faSquareLetterboxd,label: "Batch Management",          link: "/batch",          permission: "batch",   showFor: "ALL" },
    { icon: faTableList,      label: "Attendance",                 link: "/attendance",     permission: "attendance",   showFor: "ALL" },
    { icon: faMoneyBill,      label: "Fees",                 link: "/fee",     permission: "fee",   showFor: "ALL" },
  ]
    },
    {
      title: "HR Management System",
      prefix: "/hrSystem",
      items: [
    { icon: faPeopleGroup,    label: "Employees",                link: "/employee",       permission: "employee",    showFor: "ALL" },
    { icon: faCalendarCheck,  label: "Leave",             link: "/leave",      permission: "leave",      showFor: "ALL" },
    { icon: faFileAlt,        label: "Salary",              link: "/salary",         permission: "salary",      showFor: "ALL" },
  ]
    }
  ];

const filterNav = (nav : any) => {
  // Always show Profile to everyone
  if (nav.permission === "profile") {
    return true;
  }

  // Only employees see these, regardless of other permissions
  if (["mydatabase", "transfer", "mytask"].includes(nav.permission)) {
    return role === "EMPLOYEE";
  }

  // Honor any showFor constraints (e.g. only ADMIN or only EMPLOYEE)
  if (nav.showFor && nav.showFor !== "ALL" && nav.showFor !== role) {
    return false;
  }

  // Otherwise require explicit “view” permission (or global “all”)
  const hasPerm = permissions === "all" || permissions[nav.permission]?.includes("view");
  return hasPerm;
};


  const handleNav = (path  : any) => {
    changePage(1);
    router.push(path);
  };

  useEffect(() => {
    setLeadOpen(pathname.startsWith("/leadSystem/"));
    setCoachOpen(pathname.startsWith("/coachingSystem/"));
    setHrOpen(pathname.startsWith("/hrSystem/"));
  }, [pathname]);

  return (
    <>      
      <InfoCard
        name={employeeName || ""}
        email={employeeEmail || ""}
        role={role}
        //@ts-ignore
        tasksAssigned={pollData.tasks?.length || 0}
        onClickReminder={() => handleNav(`/leadSystem/reminder`)}
        onClickTask={() => handleNav(`/leadSystem/mytask`)}
      />
      <div className="sidebar h-full fixed md:relative top-0 left-0 flex flex-col bg-white shadow md:w-1/5 w-12 transition-all space-y-1 md:space-y-2">
        <div className="flex items-center justify-center md:justify-start p-2 md:p-4">
          <img src="/europass.logo.png" alt="Logo" className="hidden md:block h-12" />
          <img src="/logo.png" alt="Logo" className="block md:hidden h-6" />
        </div>
        {navSections.map((sec, si) => (
          <React.Fragment key={si}>
            {sec.title ? (
              <button
                onClick={() => sec.title === "Lead Management System" ? setLeadOpen(!leadOpen)
                  : sec.title === "Coaching Management System" ? setCoachOpen(!coachOpen)
                  : setHrOpen(!hrOpen)
                }
                className={`flex items-center w-full py-5 h-12 md:h-16 px-2 md:px-6 mt-1 justify-between
                  ${((sec.title === "Lead Management System" && leadOpen) ||
                      (sec.title === "Coaching Management System" && coachOpen) ||
                      (sec.title === "HR Management System" && hrOpen))
                      ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                      : "text-gray-700 hover:bg-gray-100"}`}
              >
                <span className="hidden md:inline ml-4 text-sm">{sec.title}</span>
                <FontAwesomeIcon
                  icon={(sec.title === "Lead Management System" && leadOpen)
                    || (sec.title === "Coaching Management System" && coachOpen)
                    || (sec.title === "HR Management System" && hrOpen)
                    ? faChevronDown : faChevronRight}
                  className="w-4 h-4"
                />
              </button>
            ) : null}
            {(sec.title ? (sec.title === "Lead Management System" ? leadOpen
                : sec.title === "Coaching Management System" ? coachOpen
                : hrOpen) : true) && sec.items.filter(filterNav).map((nav) => {
              const fullLink = sec.prefix + nav.link;
              const isActive = pathname.includes(fullLink);
              return (
                <button
                  key={nav.label}
                  onClick={() => handleNav(fullLink)}
                  className={`flex items-center w-full py-5 h-10 md:h-14 pl-3 md:pl-16 pr-2 md:pr-6 rounded-lg
                    ${isActive ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                      : "text-gray-700 hover:bg-gray-200"}`}
                >
                  <FontAwesomeIcon icon={nav.icon} className="w-5 h-5 md:w-6 md:h-6" />
                  <span className="hidden md:inline ml-3 text-base text-sm">{nav.label}</span>
                </button>
              );
            })}
          </React.Fragment>
        ))}
        <div className="flex-grow" />
        <Link href="/" onClick={logout} className="w-full">
          <button className="flex items-center w-full h-12 md:h-16 px-2 md:px-6 bg-gray-800 text-gray-200 hover:bg-gradient-to-r hover:from-blue-900 hover:to-deepblue">
            <FontAwesomeIcon icon={faSignOut} className="w-6 h-6 md:w-7 md:h-7" />
            <span className="hidden md:inline ml-4 text-lg">Logout</span>
          </button>
        </Link>
      </div>
      {pollData && (
        <NotificationPopup pollData={pollData} markAsRead={markAsRead} fetchReminders={fetchReminders} />
      )}
    </>
  );
};

const Sidebar = () => (
  <Suspense fallback={<div>Loading...</div>}>
    <SidebarContent />
  </Suspense>
);

export default Sidebar;
