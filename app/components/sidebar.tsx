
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
  
} from "@fortawesome/free-solid-svg-icons";

import InfoCard from "./infoCard";
import NotificationPopup from "./NotificationPopup";
import { usePermissions } from "../contexts/permissionContext";
import { useEmployeeContext } from "../contexts/employeeContext";
import { usePersistentPage } from "../hooks/usePersistentPage";
import socket from "../lib/socket"; // ← your socket instance
import apiClient from "../utils/apiClient";
import ReminderPopup from "./ReminderPopup";
import { faConnectdevelop } from "@fortawesome/free-brands-svg-icons";

const SidebarContent = () => {
  const pathname = usePathname();
  const router = useRouter();
  const POLLING_INTERVAL = 60 * 1000; // Poll every 60 seconds

  const types = [
    { value: true, label: "SEEN" },
    { value: false, label: "UNSEEN" },
  ];
  const { currentPage, changePage } = usePersistentPage(1);
  const { permissions, role, loading, error, fetchPermissions } = usePermissions();
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();

  // Now only hold socket-driven notifications:
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifiReminders, setNotifiReminders] = useState<any[]>([]);
  const [hasRedirected, setHasRedirected] = useState(false);
  const [leadOpen, setLeadOpen] = useState(true);
  const [coachOpen, setCoachOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showReminders, setShowReminders] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  // 1️⃣ Permission refetch (unchanged)
  useEffect(() => {
    if (!loading && !role && !hasRedirected) {
      fetchPermissions();
      setHasRedirected(true);
    }
  }, [loading, role, fetchPermissions, hasRedirected]);

  // 2️⃣ Session expiry (unchanged)
  useEffect(() => {
    if (error) {
      alert("Session expired or invalid. Redirecting to login.");
      router.push("/");
    }
  }, [error, router]);

  // 3️⃣ Socket listener for "task-updated" → push into notifications state
  useEffect(() => {
    if (!employeeId) return;

    // Only emit join once the socket is truly connected
    socket.on("connect", () => {
      console.log("🗸 socket connected, now emitting join for", employeeId);
      socket.emit("join", employeeId);
    });

    // Listen for updates
    const onTaskUpdated = (payload : any) => {
      console.log("⚡️ Received 'task-updated'", payload);
      setNotifications((prev) => [payload, ...prev]);
      setShowNotifications(true); // 🔔 Show popup when a new notification arrives
    };
    socket.on("task-updated", onTaskUpdated);
    return () => {
      socket.off("task-updated", onTaskUpdated);
    };
  }, [employeeId]);

  // 3️⃣ Fetching tasks for count
  useEffect(() => {
    fetchTasks();
  }, [employeeId]);

  useEffect(() => {
    fetchReminders();
    const interval = setInterval(fetchReminders, POLLING_INTERVAL);
    return () => clearInterval(interval);
  }, [employeeId]);

  const fetchTasks = async () => {
    if (employeeId) {
      setErr(null);
      try {
        const response = await apiClient.get(`/api/tasks?employeeId=${employeeId}`);
        setTasks(response.data?.tasks);
      } catch (err) {
        setErr("Failed to load tasks.");
      }
    }
  };
  const fetchReminders = async () => {
    if (!employeeId) return;
    try {
      const response = await apiClient.get(`/api/poll`, {
        params: { employeeId },
      });
      setReminders(response?.data?.reminders);
      setShowReminders(true);
      console.log("Fetched reminders:", response?.data?.reminders);
    } catch (error) {
      console.error("❌ Error fetching poll data:", error);
    }
  };

  // 5️⃣ Navigation definitions (unchanged)
  const navSections = [
    {
      title: null,
      prefix: "",
      items: [{ icon: faUser, label: "Profile", link: "/profile", permission: "profile", showFor: "ALL" }],
    },
    {
      title: "Lead Management System",
      prefix: "/leadSystem",
      items: [
        { icon: faTv, label: "Dashboard", link: "/dashboard", permission: "dashboard", showFor: "ALL" },
        { icon: faTableList, label: "Tasks Management", link: "/taskmanage", permission: "taskmanage", showFor: "ALL" },
        { icon: faDatabase, label: "Database Management", link: "/database", permission: "database", showFor: "ALL" },
        { icon: faBook, label: "Ground Leads Management", link: "/leadmanage", permission: "leadmanage", showFor: "ALL" },
        { icon: faBell, label: "Reminder Management", link: "/reminder", permission: "reminder", showFor: "ALL" },
        { icon: faListCheck, label: "My Tasks", link: "/mytask", permission: "mytask", showFor: "EMPLOYEE" },
        { icon: faTable, label: "My Database & Ground Leads", link: "/mydatabaseleads", permission: "mydatabase", showFor: "EMPLOYEE" },
        { icon: faStore, label: "Clients", link: "/client", permission: "client", showFor: "ALL" },
        { icon: faPlantWilt, label: "Ground Leads", link: "/leads", permission: "lead", showFor: "ALL" },
        { icon: faExchangeAlt, label: "Transferred Leads", link: "/transfer", permission: "transfer", showFor: "EMPLOYEE" },
        { icon: faUserFriends, label: "Users & Admission Enquiries", link: "/userAdmission", permission: "userAdmission", showFor: "ALL" },
        { icon: faBuilding, label: "Colleges", link: "/college", permission: "college", showFor: "ALL" },
        { icon: faPhone, label: "Enquiry", link: "/enquiry", permission: "enquiry", showFor: "ALL" },
        { icon: faFileInvoice, label: "Invoice", link: "/invoice", permission: "invoice", showFor: "ALL" },
        { icon: faFile, label: "Document Format", link: "/format", permission: "format", showFor: "ALL" },
        { icon: faFaceLaughBeam, label: "Offers", link: "/offer", permission: "offer", showFor: "ALL" },
        { icon: faSuitcase, label: "Jobs", link: "/job", permission: "job", showFor: "ALL" },
        { icon: faSync, label: "Forex", link: "/forex", permission: "forex", showFor: "ALL" },
        { icon: faBank, label: "Loan", link: "/loan", permission: "loan", showFor: "ALL" },
        { icon: faMoneyBill, label: "Paid", link: "/paid", permission: "paid", showFor: "ALL" },
        { icon: faBlog, label: "Blogs", link: "/blog", permission: "blog", showFor: "ALL" },
        { icon: faConnectdevelop, label: "B2B", link: "/b2b", permission: "b2b", showFor: "ALL" },
      ],
    },
    {
      title: "Coaching Management System",
      prefix: "/coachingSystem",
      items: [
        { icon: faUser, label: "Students", link: "/student", permission: "student", showFor: "ALL" },
        { icon: faTv, label: "Faculty", link: "/faculty", permission: "faculty", showFor: "ALL" },
        { icon: faTableList, label: "Attendance", link: "/attendance", permission: "attendance", showFor: "ALL" },
        { icon: faMoneyBill, label: "Fees", link: "/fee", permission: "fee", showFor: "ALL" },
      ],
    },
    {
      title: "HR Management System",
      prefix: "/hrSystem",
      items: [
        { icon: faPeopleGroup, label: "Employees", link: "/employee", permission: "employee", showFor: "ALL" },
        { icon: faCalendarCheck, label: "Leave", link: "/leave", permission: "leave", showFor: "ALL" },
        { icon: faFileAlt, label: "Salary", link: "/salary", permission: "salary", showFor: "ALL" },
      ],
    },
  ];

  const filterNav = (nav: any) => {
    if (nav.permission === "profile") return true;
    if (["mydatabase", "transfer", "mytask"].includes(nav.permission)) return role === "EMPLOYEE";
    if (nav.showFor && nav.showFor !== "ALL" && nav.showFor !== role) return false;
    const hasPerm = permissions === "all" || permissions[nav.permission]?.includes("view");
    return hasPerm;
  };

  const handleNav = (path: any) => {
    changePage(1);
    router.push(path);
  };
  const handleViewReminder = async (id: any, path: any) => {
    try {
      // 1️⃣ Call your backend to mark this reminder as read (or delete it)
      await apiClient.put(`/api/reminders?id=${id}`, 
       { notified: true }
      );

    // 2️⃣ Remove it from local state so the popup updates immediately
    setReminders((prev) => prev.filter((r) => r._id !== id));
    changePage(1);
    router.push(path);
    }catch (err) {
      console.error("Failed to navigate:", err);
    }
  };
  // Inside SidebarContent (where you manage state)
  const handleMarkAsRead = async (reminderId: string) => {
    try {
      // 1️⃣ Call your backend to mark this reminder as read (or delete it)
      await apiClient.put(`/api/reminders?id=${reminderId}`, 
       { notified: true }
      );

      // 2️⃣ Remove it from local state so the popup updates immediately
      setReminders((prev) => prev.filter((r) => r._id !== reminderId));
    } catch (err) {
      console.error("Failed to mark reminder as read:", err);
    }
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
        tasksAssigned={tasks?.length}
        reminderCount={reminders?.length}
        onClickTask={() => handleNav(`/leadSystem/mytask`)}
        onClickReminder={() => handleNav(`/leadSystem/reminder`)}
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
                onClick={() =>
                  sec.title === "Lead Management System"
                    ? setLeadOpen(!leadOpen)
                    : sec.title === "Coaching Management System"
                    ? setCoachOpen(!coachOpen)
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
                  icon={
                    (sec.title === "Lead Management System" && leadOpen) ||
                    (sec.title === "Coaching Management System" && coachOpen) ||
                    (sec.title === "HR Management System" && hrOpen)
                      ? faChevronDown
                      : faChevronRight
                  }
                  className="w-4 h-4"
                />
              </button>
            ) : null}

            {(sec.title
              ? sec.title === "Lead Management System"
                ? leadOpen
                : sec.title === "Coaching Management System"
                ? coachOpen
                : hrOpen
              : true) &&
              sec.items
                .filter(filterNav)
                .map((nav) => {
                  const fullLink = sec.prefix + nav.link;
                  const isActive = pathname.includes(fullLink);
                  return (
                    <button
                      key={nav.label}
                      onClick={() => handleNav(fullLink)}
                      className={`flex items-center w-full py-5 h-10 md:h-14 pl-3 md:pl-16 pr-2 md:pr-6 rounded-lg
                    ${isActive ? "bg-blue-200 text-deepblue" : "text-gray-700 hover:bg-gray-200"}`}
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

      {/* Pass socket-driven notifications directly to NotificationPopup */}
      {notifications.length > 0 && (
        <NotificationPopup
          pollData={notifications}
          isVisible={showNotifications}
          onClose={() => {setShowNotifications(false); setNotifications([]);}}
        />
      )}
      {reminders.length > 0 && (
        <ReminderPopup
          pollData={reminders}
          isVisible={showReminders}
          onClose={() => {setShowReminders(false); setReminders([]);}}
          //@ts-ignore
          onClickReminder={(id, leadId) => handleViewReminder(id, `/leadSystem/reminder/${leadId}`)}
          onMarkAsRead={handleMarkAsRead}
        />
      )}
      <audio ref={audioRef} src="/notify.mp3" preload="auto" />
    </>
  );
};

const Sidebar = () => (
  <Suspense fallback={<div>Loading...</div>}>
    <SidebarContent />
  </Suspense>
);

export default Sidebar;