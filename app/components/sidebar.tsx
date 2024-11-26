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
  faSyncAlt,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import axios from "axios";

const Sidebar = () => {
  const [permissions, setPermissions] = useState<any>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  const adminNavigations = [
    { icon: faUser, label: "Profile", link: "/profile", permission: "profile" },
    {
      icon: faTv,
      label: "Dashboard",
      link: "/dashboard",
      permission: "dashboard",
    },
    {
      icon: faPeopleGroup,
      label: "Employees",
      link: "/employee",
      permission: "employee",
    },
    { icon: faStore, label: "Clients", link: "/client", permission: "client" },
    {
      icon: faDatabase,
      label: "Database Management",
      link: "/database",
      permission: "database",
    },
    {
      icon: faSyncAlt,
      label: "My Database",
      link: "/mydatabase",
      permission: "mydatabase",
    },
    {
      icon: faBook,
      label: "Counselling",
      link: "/counselling",
      permission: "counselling",
    },
    {
      icon: faPhone,
      label: "Enquiry",
      link: "/enquiry",
      permission: "enquiry",
    },
    {
      icon: faFile,
      label: "Document Format",
      link: "/format",
      permission: "format",
    },
    {
      icon: faFaceLaughBeam,
      label: "Offers",
      link: "/offer",
      permission: "offer",
    },
    { icon: faSuitcase, label: "Jobs", link: "/job", permission: "job" },
    { icon: faSync, label: "Forex", link: "/forex", permission: "forex" },
    { icon: faBank, label: "Loan", link: "/loan", permission: "loan" },
    { icon: faMoneyBill, label: "Paid", link: "/paid", permission: "paid" },
    { icon: faBlog, label: "Blogs", link: "/blog", permission: "blog" },
  ];

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token) {
      router.push("/auth");
      return;
    }

    const fetchEmployeeDetails = async () => {
      const email = localStorage.getItem("email");

      try {
        if (email && role === "EMPLOYEE") {
          const response = await axios.get(`/api/employees?email=${email}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          const userPermissions = response.data?.permissions || {};
          setPermissions(userPermissions);
        } else if (email && role === "ADMIN") {
          const response = await axios.get(
            `/api/auth/admin/login?email=${email}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          const userPermissions = response?.data?.admin?.permissions || {};
          setPermissions(userPermissions);
        }

        setLoading(false);
      } catch (error) {
        console.error("Error fetching employee details:", error);
        router.push("/auth");
      }
    };

    fetchEmployeeDetails();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
    router.push("/auth");
  };

  return (
    <div className="h-screen p-0 lg:p-4 absolute bg-white md:w-[20%] w-[12%] flex flex-col">
      <div className="flex justify-center cursor-pointer pb-4 hidden md:block">
        <img
          src={"https://europassimmigration.s3.amazonaws.com/europass.logo.png"}
          className="app_logo_image my-4"
          alt="app_logo"
        />
      </div>
      <div className="flex-grow">
        {adminNavigations.map((nav) => {
          const hasPermission =
            nav.permission === "profile" || // Always allow Profile
            permissions[nav.permission]?.includes("view") || // Check "view" permission
            permissions === "all"; // If "all" is granted

          const isEmployeeAndMyDatabase =
            nav.label === "My Database" &&
            localStorage.getItem("role") === "EMPLOYEE";

          // Ensure "My Database" is only visible to employees
          if (
            (!hasPermission && !isEmployeeAndMyDatabase) ||
            (nav.label === "My Database" &&
              localStorage.getItem("role") !== "EMPLOYEE")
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
                className="flex items-center md:justify-start justify-center h-16 lg:px-8 px-4"
              >
                <div className="md:pr-5 flex">
                  <FontAwesomeIcon icon={nav.icon} className="text-xl" />
                </div>
                <div className="text-m font-semibold hidden md:block">
                  {nav.label}
                </div>
              </Link>
            </div>
          );
        })}
      </div>
      <div className="border border-1-gray"></div>
      <div
        onClick={handleLogout}
        className="my-1 rounded-lg cursor-pointer text-gray-600 hover:bg-deepblue hover:text-white mt-auto"
      >
        <div className="flex items-center h-16 pl-2">
          <div className="pr-5 flex">
            <FontAwesomeIcon icon={faSignOut} className="text-xl" />
          </div>
          <span className="text-lg font-semibold hidden md:block">Logout</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
