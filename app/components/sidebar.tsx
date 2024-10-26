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
import React from "react";

const Sidebar = () => {
  const adminNavigations = [
    { icon: faUser, label: "Profile", link: "/profile" },
    { icon: faTv, label: "Dashboard", link: "/dashboard" },
    { icon: faPeopleGroup, label: "Employees", link: "/employee" },
    { icon: faStore, label: "Clients", link: "/client" },
    { icon: faPhone, label: "Contacts", link: "/contact" },
    { icon: faUser, label: "Visit Us", link: "/visit" },
    { icon: faFaceLaughBeam, label: "Offers", link: "/offer" },
    { icon: faSuitcase, label: "Jobs", link: "/job" },
    { icon: faSync, label: "Forex", link: "/forex" },
    { icon: faBank, label: "Loan", link: "/loan" },
    { icon: faMoneyBill, label: "Paid", link: "/paid" },
    { icon: faBlog, label: "Blogs", link: "/blog" },
  ];

  const pathname = usePathname();
  const router = useRouter();

  // Handle Logout function
  const handleLogout = () => {
    // Remove the token from localStorage (or cookies if using cookies)
    localStorage.removeItem("token");

    // Redirect the user to the login page
    router.push("/auth");
  };

  return (
    <div className="h-auto p-4 absolute bg-basicwhite w-[20%]">
      <div className="flex justify-center cursor-pointer pb-4">
        <img
          src={"https://europassimmigration.s3.amazonaws.com/europass.logo.png"}
          className="app_logo_image my-4"
          alt="app_logo"
        />
      </div>
      <div className="h-full">
        {adminNavigations.map((nav) => (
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
        ))}
        <div className="border border-1-gray"></div>
        <div
          onClick={handleLogout} // Add onClick to handle logout
          className="my-1 rounded-lg cursor-pointer text-gray-600 hover:bg-deepblue hover:text-white"
        >
          <div className="flex items-center w-11/12 h-16 pl-8">
            <div className="pr-5 flex">
              <FontAwesomeIcon icon={faSignOut} />
            </div>
            <span className="text-lg font-semibold">Logout</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
