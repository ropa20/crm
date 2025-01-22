import React, { useEffect, useState } from "react";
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
  faTableList
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import InfoCard from "./infoCard";
import { useEmployeeContext } from "../contexts/employeeContext";
import axios from "axios";

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { permissions, role, loading, error, resetPermissions, fetchPermissions, email } = usePermissions();
  const [hasRedirected, setHasRedirected] = useState(false);
  const { employeeName, employeeId, fetchEmployeeId } = useEmployeeContext();
  const [tasks, setTasks] = useState<any[]>([]);
  const [errorapi, setError] = useState<string | null>(null);

  const adminNavigations = [
    { icon: faUser, label: "Profile", link: "/profile", permission: "profile", showFor: "ALL" },
    { icon: faTv, label: "Dashboard", link: "/dashboard", permission: "dashboard", showFor: "ALL" },

    { icon: faTableList, label: "Tasks Management", link: "/taskmanage", permission: "taskmanage", showFor: "ALL" },
    { icon: faDatabase, label: "Database Management", link: "/database", permission: "database", showFor: "ALL" },
    { icon: faBook, label: "Ground Leads Management", link: "/leadmanage", permission: "leadmanage", showFor: "ALL" },

    { icon: faListCheck, label: "My Tasks", link: "/mytask", permission: "mytask", showFor: "EMPLOYEE" },
    { icon: faTable, label: "My Database & Ground Leads", link: "/mydatabaseleads", permission: "mydatabase", showFor: "EMPLOYEE" },


    { icon: faPeopleGroup, label: "Employees", link: "/employee", permission: "employee", showFor: "ALL" },
    { icon: faStore, label: "Clients", link: "/client", permission: "client", showFor: "ALL" },

    { icon: faPlantWilt, label: "Ground Leads", link: "/leads", permission: "lead", showFor: "ALL" },


    { icon: faExchangeAlt, label: "Transferred Leads", link: "/transfer", permission: "transfer", showFor: "EMPLOYEE" },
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

  const fetchTasks = async () => {
    if(employeeId)
    {
      try {
        const response = await axios.get(`/api/tasks?employeeId=${employeeId}&status=PENDING`);
        setTasks(response.data);
        } catch (err) {
          setError("Failed to load tasks.");
        }
    }
  };
  useEffect(()=>{
    fetchEmployeeId()
    fetchTasks()
  },[employeeId])
  const handleLogout = () => {
    localStorage.clear();
    resetPermissions();
    router.push("/");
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
  
  // Example employee data; in a real scenario, replace with data from context or API
  const employee = {
    name: "John Doe",
    email: "john.doe@example.com",
    role: "Admin",
    tasksAssigned: 8,
  };


  return (
    <>
      <Link href={'/mytask'}>
        {role !== "ADMIN" && <InfoCard
          name={employeeName || "Employee loading..."}
          email={email}
          role={role}
          //@ts-ignore
          tasksAssigned={tasks?.totalCount || 0}
        />}
      </Link>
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
            }`}
          >
            <Link
              href={nav.link}
              className="flex items-center md:justify-start justify-center md:h-16 h-10 lg:px-8 md:px-4"
            >
              <div className="md:pr-5 flex">
                <FontAwesomeIcon icon={nav.icon} className="md:text-xl text-m" />
              </div>
              <div className="text-m font-semibold hidden md:block">{nav.label}</div>
            </Link>
          </div>
        ))}
      </div>
      <div
        onClick={handleLogout}
        className="my-1 rounded-lg cursor-pointer text-gray-600 hover:text-white mt-auto bg-white"
      >
        <div className="text-gray-600 hover:bg-gradient-to-r from-blue-900 to-deepblue flex items-center md:h-16 h-10 justify-center hover:text-white rounded-md">
          <div className="flex w-full gap-2 justify-center items-center">
            <span className="text-lg font-semibold hidden md:block">Logout</span>
            <FontAwesomeIcon icon={faSignOut} className="h-5 w-5 text-base md:text-lg" />
          </div>
        </div>
      </div>
    </div>
    </>
   
  );
};

export default Sidebar;
