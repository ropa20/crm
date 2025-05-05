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
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import InfoCard from "./infoCard";
import { useEmployeeContext } from "../contexts/employeeContext";
import axios from "axios";
import { usePersistentPage } from "../hooks/usePersistentPage";
import NotificationPopup from "./NotificationPopup";
import apiClient from "../utils/apiClient";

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

  const prevRemindersRef = useRef(new Set());
  const audioRef = useRef(null);

  const adminNavigations = [
    { icon: faUser, label: "Profile", link: "/profile", permission: "profile", showFor: "ALL" },
    { icon: faTv, label: "Dashboard", link: "/dashboard", permission: "dashboard", showFor: "ALL" },
    { icon: faTableList, label: "Tasks Management", link: "/taskmanage", permission: "taskmanage", showFor: "ALL" },
    { icon: faDatabase, label: "Database Management", link: "/database", permission: "database", showFor: "ALL" },
    { icon: faBook, label: "Ground Leads Management", link: "/leadmanage", permission: "leadmanage", showFor: "ALL" },
    { icon: faBell, label: "Reminder Management", link: "/reminder", permission: "reminder", showFor: "ALL" },
    { icon: faListCheck, label: "My Tasks", link: "/mytask", permission: "mytask", showFor: "EMPLOYEE" },
    { icon: faTable, label: "My Database & Ground Leads", link: "/mydatabaseleads", permission: "mydatabase", showFor: "EMPLOYEE" },
    { icon: faPeopleGroup, label: "Employees", link: "/employee", permission: "employee", showFor: "ALL" },
    { icon: faStore, label: "Clients", link: "/client", permission: "client", showFor: "ALL" },
    { icon: faPlantWilt, label: "Ground Leads", link: "/leads", permission: "lead", showFor: "ALL" },
    { icon: faExchangeAlt, label: "Transferred Leads", link: "/transfer", permission: "transfer", showFor: "EMPLOYEE" },
    { icon: faUserFriends, label: "Users & Admission Enquiries", link: "/userAdmission", permission: "userAdmission", showFor: "ALL" },
    { icon: faBuilding, label: "Colleges", link: "/college", permission: "college", showFor: "ALL" },
    { icon: faPhone, label: "Enquiry", link: "/enquiry", permission: "enquiry", showFor: "ALL" },
    { icon: faFileInvoice, label: "Invoice", link: "/invoice", permission: "invoice", showFor: "ALL" },
    { icon: faFile, label: "Document Format", link: "/format", permission: "format", showFor: "ALL" },
    { icon: faFileAlt, label: "Salary Slip", link: "/salary", permission: "salary", showFor: "ALL" },
    { icon: faFaceLaughBeam, label: "Offers", link: "/offer", permission: "offer", showFor: "ALL" },
    { icon: faSuitcase, label: "Jobs", link: "/job", permission: "job", showFor: "ALL" },
    { icon: faSync, label: "Forex", link: "/forex", permission: "forex", showFor: "ALL" },
    { icon: faBank, label: "Loan", link: "/loan", permission: "loan", showFor: "ALL" },
    { icon: faMoneyBill, label: "Paid", link: "/paid", permission: "paid", showFor: "ALL" },
    { icon: faBlog, label: "Blogs", link: "/blog", permission: "blog", showFor: "ALL" },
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
    router.push(`/reminder`);
  };
  const handleViewtasks = () => {
    router.push(`/mytask`);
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
  const handleClick = (link: any) => {
    changePage(1);
    console.log("clicked");
    router.push(link);
  };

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
      <div className="sidebar h-full absolute md:w-[20%] w-[12%] flex flex-col items-center md:items-start">
        <div className="flex-grow bg-white md:p-2 p-0.5 flex flex-col items-center md:items-start w-full shadow-lg ">
          <img
            src="/europass.logo.png"
            alt="App Logo"
            className="object-contain my-2 mx-2 hidden md:flex"
            height={100}
            width={200}
          />
          <img
            src="/logo.png"
            alt="App Logo"
            className="h-6 w-auto md:hidden m-1"
          />
          {filteredNavigations.map((nav) => (
            <div
              key={nav.label}
              className="my-2 rounded-lg cursor-pointer transition-colors duration-200 w-full"
            >
              <button
                onClick={() => handleClick(nav.link)}
                className={`flex items-center w-full h-14 px-2 rounded-lg ${
                  pathname?.includes(nav.link)
                    ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                    : "md:bg-gray-50 text-gray-700 hover:bg-gradient-to-r hover:from-blue-900 hover:to-deepblue hover:text-white"
                }`}
              >
                <div className="flex items-center gap-1 w-full justify-center md:justify-start">
                  <div className="flex items-center justify-center w-8 h-8 p-1">
                    <FontAwesomeIcon icon={nav.icon} className="md:text-xl text-base" />
                  </div>
                  <span className="hidden md:block text-base font-semibold truncate">
                    {nav.label}
                  </span>
                </div>
              </button>
            </div>
          ))}
        </div>
        <Link
          href={`/`}
          onClick={logout}
          className="my-2 rounded-lg cursor-pointer w-full"
        >
          <div className="text-gray-200 hover:bg-gradient-to-r from-blue-900 to-deepblue hover:text-white bg-gray-800 flex items-center justify-center w-full h-14 rounded-md">
            <div className="flex gap-2 items-center">
              <span className="hidden md:block text-base font-semibold">
                Logout
              </span>
              <FontAwesomeIcon icon={faSignOut} className="h-5 w-5 md:text-lg" />
            </div>
          </div>
        </Link>
        {/* @ts-ignore */}
        <button className="text-transparent" onClick={() => audioRef.current?.play()}>Play Sound</button>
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
