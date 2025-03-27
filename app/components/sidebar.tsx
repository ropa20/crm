import React, { Suspense, useEffect, useState } from "react";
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
  faBell
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import InfoCard from "./infoCard";
import { useEmployeeContext } from "../contexts/employeeContext";
import axios from "axios";
import Notification from "./notification";
import { usePersistentPage } from "../hooks/usePersistentPage";

const POLLING_INTERVAL = 60 * 1000; // Poll every 60 seconds

const SidebarContent = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [reminders, setReminders] = useState([]);
  
  const { currentPage, changePage } = usePersistentPage(1);
  
  const { permissions, role, loading, error, resetPermissions, fetchPermissions, email } = usePermissions();
  const [hasRedirected, setHasRedirected] = useState(false);
  const { employeeName, employeeEmail, employeeId, logout } = useEmployeeContext();
  const [tasks, setTasks] = useState<any[]>([]);
  const [newTaskNotification, setNewTaskNotification] = useState<string | null>(null);  // Notification state
  const [unseenTasks, setUnseenTasks] = useState<any[]>([]);
  const [errorapi, setError] = useState<string | null>(null);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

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
  
  const fetchTasks = async () => {
    if (!employeeId) {
      console.error("Employee ID is not available.");
      return;
    }  
    try {
      const response = await axios.get(`/api/tasks?employeeId=${employeeId}&status=PENDING`);
  
      const tasks = response.data.tasks;
      console.log("Fetched tasks:", tasks); // Debugging log
      const unseen = tasks.filter((task: any) => !task.seen);
      setTasks(tasks);
      setUnseenTasks(unseen);
    } catch (error: any) {
      console.error("Error fetching tasks:", error.message);
    }
  };
  
  
  const markTasksAsSeen = async () => {
    try {
      // Corrected syntax: moved the payload to the second argument of axios.put
      await Promise.all(
        unseenTasks.map((task) =>
          axios.put(`/api/tasks?id=${task._id}`, { seen: true }) // Make sure the payload is passed correctly
        )
      );
      setUnseenTasks([]); // Clear unseen tasks after marking them as seen
    } catch (error: any) {
      console.error("Error marking tasks as seen:", error.message);
    }
  };

    const fetchReminders = async () => {
      if (employeeId) {
        try {
          const response = await fetch(`/api/reminders/poll?employeeId=${employeeId}`);
          if (response.ok) {
            const data = await response.json();
            setReminders(data);
          }
        } catch (error) {
          console.error("Error fetching reminders:", error);
        }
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
      const interval = setInterval(fetchTasks, 30000); // Adjusted to 30 seconds
      return () => clearInterval(interval);
    }
  }, [employeeId, role]);  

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
  
    // Exclude "Ground Leads" for admin users
    if (isAdmin && isGroundLeads) return false;
  
    return (
      isProfile ||
      isEmployeeSpecific ||
      (nav.showFor === "ALL" && hasGeneralPermission && !isAdminSpecific(nav))
    );
  });
  const handleClick = (link : any) => {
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
          tasksAssigned={tasks?.length || 0 }
          onClickReminder={handleViewReminders}
          onClickTask={handleViewtasks}
        />
      <div className="h-full p-0 absolute md:w-[20%] w-[12%] flex flex-col shadow-lg">
        <div className="bg-white flex flex-col items-center">
          <img
            src="/europass.logo.png"
            alt="App Logo"
            className="object-contain my-5 mx-2 hidden md:flex"
            height={100}
            width={200}
          />
          <img src="/logo.png" alt="App Logo" className="h-8 w-auto md:hidden my-1" />
        </div>
        <div className="flex-grow bg-white md:px-2 px-1 flex flex-col">
          {filteredNavigations.map((nav) => (
            <div
              key={nav.label}
              className={`my-1 rounded-lg cursor-pointer text-gray-600 ${
                pathname?.includes(nav.link)
                  ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                  : "hover:bg-gradient-to-r from-blue-900 to-deepblue hover:text-white"
              }`}            >
                <button
                  className="flex items-center md:justify-start justify-center md:h-16 h-10 lg:px-8 md:px-4"
                  onClick={()=>{handleClick(nav.link)}}
                >
                  <div className="md:pr-5 flex">
                    <FontAwesomeIcon icon={nav.icon} className="md:text-xl text-m" />
                  </div>
                  <div className="text-m font-semibold hidden md:block">{nav.label}</div>
                </button>
              </div>
          ))}
        </div>
        <Link
          href={`/`}
          onClick={logout}
          className="my-1 rounded-lg cursor-pointer text-gray-600 hover:text-white mt-auto bg-white"
        >
          <div className="text-gray-600 hover:bg-gradient-to-r from-blue-900 to-deepblue flex items-center md:h-16 h-10 justify-center hover:text-white rounded-md">
            <div className="flex w-full gap-2 justify-center items-center">
              <span className="text-lg font-semibold hidden md:block">Logout</span>
              <FontAwesomeIcon icon={faSignOut} className="h-5 w-5 text-base md:text-lg" />
            </div>
          </div>
        </Link>
      </div>
      {/* Notification Panel */}
      {reminders.length > 0 && (
        <div className="absolute top-10 right-10 bg-white shadow-lg rounded-lg p-4">
          <h2 className="text-lg font-semibold">You have new reminders:</h2>
            <ul>
              {reminders.map((reminder: any) => (
                <li key={reminder._id} className="mt-2 border p-2 rounded">
                  <p>{reminder.message}</p>
                    <button
                      onClick={() => markAsRead(reminder._id)}
                      className="bg-blue-500 text-white px-3 py-1 rounded mt-2"
                    >
                      Mark as Read
                    </button>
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
