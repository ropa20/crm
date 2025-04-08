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
import Notification from "./notification";
import { usePersistentPage } from "../hooks/usePersistentPage";

const POLLING_INTERVAL = 60 * 1000; // Poll every 60 seconds

const types = [
  { value: true, label: "SEEN" },
  { value: false, label: "UNSEEN" },
];

const SidebarContent = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [reminders, setReminders] = useState([]);
  const { currentPage, changePage } = usePersistentPage(1);
  const { permissions, role, loading, error, resetPermissions, fetchPermissions, email } = usePermissions();
  const [hasRedirected, setHasRedirected] = useState(false);
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();
  const [tasks, setTasks] = useState<any[]>([]);
  const [newTaskNotification, setNewTaskNotification] = useState<string | null>(null);
  const [unseenTasks, setUnseenTasks] = useState<any[]>([]);
  const [errorapi, setError] = useState<string | null>(null);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  const prevRemindersRef = useRef(new Set());
  const prevUnseenTasksRef = useRef(new Set());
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
    { icon: faUserFriends, label: "Users", link: "/user", permission: "user", showFor: "ALL" },
    { icon: faBuilding, label: "Colleges", link: "/college", permission: "college", showFor: "ALL" },
    { icon: faGraduationCap, label: "Admission Enquiries", link: "/admission", permission: "admission", showFor: "ALL" },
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

  useEffect(() => {
    setShowNotificationModal(unseenTasks.length > 0);
  }, [unseenTasks]);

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

  const fetchTasks = async () => {
    if (!employeeId) {
      console.error("Employee ID is not available.");
      return;
    }
    try {
      const response = await axios.get(`/api/tasks?employeeId=${employeeId}&status=PENDING`);
      const tasks = response.data.tasks;
      console.log("Fetched tasks:", tasks);
      const unseen = tasks.filter((task: any) => !task.seen);
      setTasks(tasks);
      setUnseenTasks(unseen);
    } catch (error: any) {
      console.error("Error fetching tasks:", error.message);
    }
  };

  const markTasksAsSeen = async () => {
    try {
      await Promise.all(
        unseenTasks.map((task) =>
          axios.put(`/api/tasks?id=${task._id}`, { seen: true })
        )
      );
      setUnseenTasks([]);
    } catch (error: any) {
      console.error("Error marking tasks as seen:", error.message);
    }
  };

  const fetchReminders = async () => {
    if (!employeeId) {
      return;
    }
    try {
      const response = await axios.get(`/api/reminders/poll`, {
        params: { employeeId },
      });
      if (response.data) {
        setReminders(response.data.reminders);
      }
    } catch (error) {
      console.error("❌ Error fetching reminders:", error);
    }
  };

  const markAsRead = async (reminderId: string) => {
    try {
      const response = await fetch(`/api/reminders?id=${reminderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notified: true }),
      });
      if (response.ok) {
        fetchReminders();
      }
    } catch (error) {
      console.error("Error updating reminder:", error);
    }
  };

  useEffect(() => {
    fetchReminders();
    const interval = setInterval(fetchReminders, POLLING_INTERVAL);
    return () => clearInterval(interval);
  }, [employeeId]);

  useEffect(() => {
    if (role === "EMPLOYEE") {
      fetchTasks();
      const interval = setInterval(fetchTasks, 30000);
      return () => clearInterval(interval);
    }
  }, [employeeId, role]);

  useEffect(() => {
    if (audioRef.current) {
      const prevIds = prevRemindersRef.current;
      const newReminderExists = reminders.some((r : any) => !prevIds.has(r._id));
      if (newReminderExists) {
        console.log("Playing notification tone for new reminders");
        //@ts-ignore
        audioRef.current.play().catch((err : any) => console.error("Audio play error:", err));
      }
      prevRemindersRef.current = new Set(reminders.map((r : any) => r._id));
    }
  }, [reminders]);

  useEffect(() => {
    if (audioRef.current) {
      const prevTaskIds = prevUnseenTasksRef.current;
      const newTaskExists = unseenTasks.some((t) => !prevTaskIds.has(t._id));
      if (newTaskExists) {
        console.log("Playing notification tone for new tasks");
        //@ts-ignore
        audioRef.current.play().catch((err : any) => console.error("Audio play error:", err));
      }
      prevUnseenTasksRef.current = new Set(unseenTasks.map((t) => t._id));
    }
  }, [unseenTasks]);

  const handleNotificationClose = () => {
    setShowNotificationModal(false);
  };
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
      {showNotificationModal && (
        <Notification
          message="You have new tasks!"
          onClose={handleNotificationClose}
          tasks={unseenTasks}
          markTasksAsSeen={markTasksAsSeen}
        />
      )}
      <InfoCard
        name={employeeName || "Employee loading..."}
        email={employeeEmail || "Email loading..."}
        role={role}
        //@ts-ignore
        tasksAssigned={tasks?.length || 0}
        onClickReminder={handleViewReminders}
        onClickTask={handleViewtasks}
      />
      <div className="h-full absolute md:w-[20%] w-[12%] flex flex-col items-center md:items-start">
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
      </div>
      {/* Notification Panel for Reminders */}
      {reminders?.length > 0 && (
        <div className="fixed top-10 right-2 z-50 w-80 bg-white shadow-xl rounded-lg p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">New Reminders</h2>
          <ul className="space-y-4">
            {reminders?.map((reminder) => (
              //@ts-ignore
              <li key={reminder._id} className="border rounded-lg bg-gray-50 p-4">
                {/* @ts-ignore */}
                <p className="text-gray-700">{reminder.message}</p>
                <div className="mt-3 flex space-x-3">
                  <button
                    //@ts-ignore
                    onClick={() => markAsRead(reminder._id)}
                    className="flex items-center gap-1 px-3 py-1 bg-deepblue text-white rounded-lg hover:bg-blue-600 transition"
                  >
                    <FontAwesomeIcon icon={faCheckCircle} className="h-5 w-5" />
                    <span className="text-sm">Mark as Read</span>
                  </button>
                  <button
                    onClick={() => {
                      //@ts-ignore
                      markAsRead(reminder?._id); router.push(`/reminder/${reminder?.leadId}`);
                    }}
                    className="flex items-center gap-1 px-3 py-1 bg-parrotgreen text-white rounded-lg hover:bg-green-600 transition"
                  >
                    <FontAwesomeIcon icon={faEye} className="h-5 w-5" />
                    <span className="text-sm">View</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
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
