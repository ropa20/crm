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
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import axios from "axios";

const Sidebar = () => {
  const [permissions, setPermissions] = useState<string[]>([]);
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
    // {
    //   icon: faPhone,
    //   label: "Contacts",
    //   link: "/contact",
    //   permission: "contact",
    // },
    // { icon: faUser, label: "Visit Us", link: "/visit", permission: "visit" },
    { icon: faUser, label: "Enquiry", link: "/enquiry", permission: "visit" },
    {
      icon: faFaceLaughBeam,
      label: "Offers",
      link: "/offer",
      permission: "offers",
    },
    { icon: faSuitcase, label: "Jobs", link: "/job", permission: "job" },
    { icon: faSync, label: "Forex", link: "/forex", permission: "forex" },
    { icon: faBank, label: "Loan", link: "/loan", permission: "loan" },
    { icon: faMoneyBill, label: "Paid", link: "/paid", permission: "paid" },
    { icon: faBlog, label: "Blogs", link: "/blog", permission: "blog" },
  ];

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/auth");
      return;
    }

    const fetchEmployeeDetails = async () => {
      const employeeEmail = localStorage.getItem("employeeEmail");

      try {
        const response = await axios.get(
          `/api/employees?email=${employeeEmail}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const userPermissions = response.data?.basicField?.permissions || [];
        console.log(userPermissions.includes("client"));

        setPermissions(userPermissions);
      } catch (error) {
        console.error("Error fetching employee details:", error);
        router.push("/auth");
      }
    };

    fetchEmployeeDetails();
  }, [router]);

  // Handle Logout function
  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/auth");
  };

  return (
    <div className="h-screen p-4 absolute bg-white w-[20%] flex flex-col">
      <div className="flex justify-center cursor-pointer pb-4">
        <img
          src={"https://europassimmigration.s3.amazonaws.com/europass.logo.png"}
          className="app_logo_image my-4"
          alt="app_logo"
        />
      </div>
      <div className="flex-grow">
        {adminNavigations.map((nav) => {
          // Check if the permission exists for the current user or if the nav item is always visible
          const hasPermission =
            nav.permission === "profile" ||
            nav.permission === "dashboard" ||
            permissions.includes(nav.permission);

          if (!hasPermission) return null; // Skip rendering if no permission

          return (
            <div
              key={nav.label}
              className={`my-1 rounded-lg cursor-pointer text-gray-600 ${
                pathname.includes(nav.link)
                  ? "bg-deepblue text-white"
                  : "hover:bg-deepblue hover:text-white"
              }`}
            >
              <Link
                href={nav.link}
                className="flex items-center w-11/12 h-16 px-8"
              >
                <div className="pr-5 flex">
                  <FontAwesomeIcon icon={nav.icon} />
                </div>
                <div className="text-m font-semibold">{nav.label}</div>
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
        <div className="flex items-center w-11/12 h-16 pl-8">
          <div className="pr-5 flex">
            <FontAwesomeIcon icon={faSignOut} />
          </div>
          <span className="text-lg font-semibold">Logout</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
