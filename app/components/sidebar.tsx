import React, { useEffect } from "react";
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
  faFileInvoice, // Added Invoice Icon
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { permissions, role, loading, error, resetPermissions, fetchPermissions } = usePermissions();

  const adminNavigations = [
    { icon: faUser, label: "Profile", link: "/profile", permission: "profile" },
    { icon: faTv, label: "Dashboard", link: "/dashboard", permission: "dashboard" },
    { icon: faPeopleGroup, label: "Employees", link: "/employee", permission: "employee" },
    { icon: faStore, label: "Clients", link: "/client", permission: "client" },
    { icon: faExchangeAlt, label: "Transferred Client", link: "/transferclient", permission: "transferclient" },
    { icon: faDatabase, label: "Database Management", link: "/database", permission: "database" },
    { icon: faTable, label: "My Database", link: "/mydatabase", permission: "mydatabase" },
    { icon: faBuilding, label: "Colleges", link: "/college", permission: "college" },
    { icon: faBook, label: "Counselling", link: "/counselling", permission: "counselling" },
    { icon: faPhone, label: "Enquiry", link: "/enquiry", permission: "enquiry" },
    { icon: faFileInvoice, label: "Invoice", link: "/invoice", permission: "invoice" }, 
    { icon: faFile, label: "Document Format", link: "/format", permission: "format" },
    { icon: faFaceLaughBeam, label: "Offers", link: "/offer", permission: "offer" },
    { icon: faSuitcase, label: "Jobs", link: "/job", permission: "job" },
    { icon: faSync, label: "Forex", link: "/forex", permission: "forex" },
    { icon: faBank, label: "Loan", link: "/loan", permission: "loan" },
    { icon: faMoneyBill, label: "Paid", link: "/paid", permission: "paid" },
    { icon: faBlog, label: "Blogs", link: "/blog", permission: "blog" },
  ];

  useEffect(() => {
    if (!loading && !role) {
      router.push("/"); // Redirect if no role is set
    }
  }, [loading, role, router]);

  useEffect(() => {
    if (error) {
      router.push("/"); // Redirect on error or expired session
    }
  }, [error, router]);

  const handleLogout = () => {
    localStorage.clear();
    resetPermissions(); // Clear permissions when logging out
    router.push("/"); // Redirect after logout
  };

  const handleLogin = () => {
    fetchPermissions(); // Fetch permissions after login
    router.push("/dashboard"); // Redirect after login
  };

  // Auto logout every 24 hours
  useEffect(() => {
    const logoutInterval = setInterval(() => {
      handleLogout();
    }, 86400000); // 24 hours in milliseconds

    // Clean up interval on component unmount
    return () => clearInterval(logoutInterval);
  }, []);

  if (loading || !permissions || !role) {
    return (
      <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex items-center justify-center z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-white border-opacity-75"></div>
        <p className="text-white text-lg mt-4 absolute top-2/3">Loading... Wait a while!</p>
      </div>
    );
  }

  return (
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
      <div className={`flex-grow bg-white md:px-2 px-1 ${adminNavigations.length <= 1 ? "justify-start" : ""} flex flex-col`}>
        {adminNavigations.map((nav) => {
          const hasPermission =
            nav.permission === "profile" || (nav.permission === "mydatabase" && role === "EMPLOYEE") ||
            (typeof permissions === "object" && permissions[nav.permission]?.includes("view")) ||
            permissions === "all";

          const isEmployeeAndMyDatabase = nav.label === "My Database" && role === "EMPLOYEE";
          if ((!hasPermission && !isEmployeeAndMyDatabase) || (nav.label === "My Database" && role !== "EMPLOYEE")) {
            return null;
          }

          return (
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
          );
        })}
      </div>
      <div
        onClick={handleLogout}
        className="my-1 rounded-lg cursor-pointer text-gray-600 hover:text-white mt-auto bg-white"
      >
        <div className="text-gray-600 hover:bg-gradient-to-r from-blue-900 to-deepblue flex items-center md:h-16 h-10 justify-center hover:text-white rounded-md">
          <div className="flex w-full gap-2 justify-center items-center">
            <span className="text-lg font-semibold hidden md:block">Logout</span>
            <FontAwesomeIcon icon={faSignOut} className="text-base md:text-lg" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
