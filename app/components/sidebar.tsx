"use client";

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
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { usePermissions } from "../contexts/permissionContext";

const Sidebar = () => {
  const [permissions, setPermissions] = useState<any>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [role, setRole] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { resetPermissions } = usePermissions();

  const adminNavigations = [
    { icon: faUser, 
      label: "Profile", 
      link: "/profile", 
      permission: "profile" },

    { icon: faTv, 
      label: "Dashboard", 
      link: "/dashboard", 
      permission: "dashboard" },

    { icon: faPeopleGroup, 
      label: "Employees", 
      link: "/employee", 
      permission: "employee" },

    { icon: faStore, 
      label: "Clients", 
      link: "/client", 
      permission: "client" },

    { icon: faDatabase, 
      label: "Database Management", 
      link: "/database", 
      permission: "database" },

    { icon: faTable, 
      label: "My Database", 
      link: "/mydatabase", 
      permission: "mydatabase" },

    { icon: faBook, 
      label: "Counselling", 
      link: "/counselling", 
      permission: "counselling" },

    { icon: faPhone, 
      label: "Enquiry", 
      link: "/enquiry", 
      permission: "enquiry" },

    { icon: faFile, 
      label: "Document Format", 
      link: "/format", 
      permission: "format" },

    { icon: faFaceLaughBeam, 
      label: "Offers", 
      link: "/offer", 
      permission: "offer" },

    { icon: faSuitcase, 
      label: "Jobs", 
      link: "/job", 
      permission: "job" },

    { icon: faSync, 
      label: "Forex", 
      link: "/forex", 
      permission: "forex" },

    { icon: faBank, 
      label: "Loan", 
      link: "/loan", 
      permission: "loan" },

    { icon: faMoneyBill, 
      label: "Paid", 
      link: "/paid", 
      permission: "paid" },

    { icon: faBlog, 
      label: "Blogs", 
      link: "/blog", 
      permission: "blog" },
  ];

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    setRole(role);
    if (!token) {
      router.push("/");
      return;
    }

    const fetchEmployeeDetails = async () => {
      const email = localStorage.getItem("email");
      setLoading(true);
      try {
        if (email && role === "EMPLOYEE") {
          const response = await axios.get(`/api/employees?email=${email}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const userPermissions = response.data?.permissions || {};
          setPermissions(userPermissions);
        } else if (email && role === "ADMIN") {
          const response = await axios.get(`/api/auth/admin/login?email=${email}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const userPermissions = response?.data?.admin?.permissions || {};
          setPermissions(userPermissions);
        }
        setLoading(false);
      } catch (error) {
        console.error("Error fetching employee details:", error);
        router.push("/");
      }
    };

    fetchEmployeeDetails();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
    router.push("/");
    // Reset permissions context
    resetPermissions();
  };
  // Auto logout every 24 hours
  const useAutoLogout = () => {
    useEffect(() => {
      // Trigger handleLogout every 24 hours (24 * 60 * 60 * 1000 ms = 86400000 ms)
      const logoutInterval = setInterval(() => {
        handleLogout();
      }, 86400000); // 24 hours in milliseconds

      // Cleanup the interval when the component unmounts
      return () => {
        clearInterval(logoutInterval);
      };
    }, []);
  };

  // Call the useAutoLogout hook inside the Sidebar component
  useAutoLogout();
  return (
    <div className="h-full p-0 absolute md:w-[20%] w-[12%] flex flex-col shadow-lg">
      {loading && (
        <div className="fixed inset-0 bg-gray-800 bg-opacity-70 flex items-center justify-center z-50">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-white border-opacity-75"></div>
          <p className="text-white text-lg mt-4 absolute top-2/3">
            Loading... Wait a while!
          </p>
        </div>
      )}
      {!loading && (
        <>
          <div className="flex-grow bg-white md:px-2 px-1">
            <img
              src="/europass.logo.png"
              alt="App Logo"
              className="object-contain my-5 mx-2 hidden md:flex"
              height={100}
              width={200}
            />
            <img src="/logo.png" alt="App Logo" className="h-8 w-auto md:hidden my-1" />
            {adminNavigations.map((nav) => {
              const hasPermission =
                nav.permission === "profile" ||// Always allow Profile
                permissions[nav.permission]?.includes("view") ||// Check "view" permission
                permissions === "all";// If "all" is granted

              const isEmployeeAndMyDatabase =
                nav.label === "My Database" && role === "EMPLOYEE";

              if (
                (!hasPermission && !isEmployeeAndMyDatabase) ||
                (nav.label === "My Database" && role !== "EMPLOYEE")
              ) {
                return null;
              }

              return (
                <div
                  key={nav.label}
                  className={`my-1 rounded-lg cursor-pointer text-gray-600 ${
                    pathname.includes(nav.link)
                      ? "bg-gradient-to-r from-blue-900 to-deepblue text-white"
                      : "hover:bg-gradient-to-r from-blue-900 to-deepblue hover:text-white"
                  }`}
                >
                  <Link
                    href={nav.link}
                    className="flex items-center md:justify-start justify-center md:h-16 h-10 lg:px-8 md:px-4"
                  >
                    <div className="md:pr-5 flex">
                      <FontAwesomeIcon
                        icon={nav.icon}
                        className="md:text-xl text-m"
                      />
                    </div>
                    <div className="text-m font-semibold hidden md:block">
                      {nav.label}
                    </div>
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
                <span className="text-lg font-semibold hidden md:block">
                  Logout
                </span>
                <FontAwesomeIcon
                  icon={faSignOut}
                  className="text-base md:text-lg"
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Sidebar;
