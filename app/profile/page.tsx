"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { initializeOneSignal } from "../lib/oneSignal";
import { useEmployeeContext } from "../contexts/employeeContext";

const Profile = () => {

  const { employeeId } = useEmployeeContext();
  
  const [userDetails, setUserDetails] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const email = localStorage.getItem("email");
    const role = localStorage.getItem("role");
    const fetchEmployeeDetails = async () => {
      if (!token) {        
        router.push("/");
        return;
      }
      try {
        if (email && role === "EMPLOYEE") {          
          const response = await axios.get(`/api/employees?email=${email}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          setUserDetails(response.data);
        } else if (email && role === "ADMIN") {
          const response = await axios.get(
            `/api/auth/admin/login?email=${email}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          setUserDetails(response.data.admin);
        }
        setLoading(false); // Stop loading once data is fetched
      } catch (error) {
        console.error("Error fetching employee details:", error);
        setError("Failed to fetch employee details.");
        setLoading(false); // Stop loading even if there is an error
        console.log("log in bug2");

        router.push("/"); // Redirect to login if there is an error
      }
    };

    fetchEmployeeDetails();

  }, [router]);
  useEffect(() => {
    if (employeeId) {
      console.log("profile", employeeId);
      
      initializeOneSignal(employeeId);
    }
  }, [employeeId]);
  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }
  return (
    <div className="container">
      <div className="bg-white shadow-md rounded-lg md:p-8 p-2 w-full my-8 mx-1">
        <div className="flex items-center gap-5">
          <img
            src={userDetails?.basicField?.profilePic || "/profilepic.png"}
            alt="Profile Picture"
            className="md:w-32 md:h-32 w-12 h-12 rounded-full mb-4"
          />
          <div>
            <h2 className="md:text-2xl font-semibold md:mb-2">
              {userDetails?.basicField?.name || userDetails?.email}
            </h2>
            <p className="text-gray-600 md:text-lg text-[12px]">
              {userDetails?.basicField?.role || "ADMIN"}
            </p>
          </div>
        </div>
        <div className="border border-1-gray"></div>

        {userDetails?.basicField?.role === "EMPLOYEE" && (
          <div className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col">
                <strong>Email</strong>
                <span className="text-gray-600">
                  {userDetails?.basicField?.email}
                </span>
              </div>
              <div className="flex flex-col">
                <strong>Mobile</strong>
                <span className="text-gray-600">
                  {userDetails?.basicField?.phoneNumber}
                </span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="flex flex-col">
                <strong>Job Role</strong>
                <span className="text-gray-600">
                  {userDetails?.basicField?.jobRole}
                </span>
              </div>
            </div>
          </div>
        )}
        <strong>Permissions</strong>

        {userDetails?.permissions !== "all" ? (
          <div className="overflow-x-auto my-5">
            <table className="table-auto border-collapse border border-gray-300 w-full text-left mt-5">
              <thead>
                <tr className="bg-gradient-to-r from-green-900 to-parrotgreen text-white">
                  <th className="border border-gray-300 px-4 py-2">Tab</th>
                  <th className="border border-gray-300 px-4 py-2 text-center">
                    View
                  </th>
                  <th className="border border-gray-300 px-4 py-2 text-center">
                    Add
                  </th>
                  <th className="border border-gray-300 px-4 py-2 text-center">
                    Edit
                  </th>
                  <th className="border border-gray-300 px-4 py-2 text-center">
                    Delete
                  </th>
                </tr>
              </thead>
              <tbody>
                {userDetails?.permissions &&
                  Object.entries(userDetails.permissions).map(
                    ([tab, actions]) => (
                      <tr key={tab}>
                        <td className="border border-gray-300 px-4 py-2 capitalize">
                          {tab === "database" ? "Database Management" : tab}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-center">
                          {/* @ts-ignore */}
                          {actions.includes("view") ? "✔️" : "❌"}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-center">
                          {/* @ts-ignore */}
                          {actions.includes("add") ? "✔️" : "❌"}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-center">
                          {/* @ts-ignore */}
                          {actions.includes("edit") ? "✔️" : "❌"}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-center">
                          {/* @ts-ignore */}
                          {actions.includes("delete") ? "✔️" : "❌"}
                        </td>
                      </tr>
                    )
                  )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="">All</div>
        )}
      </div>
    </div>
  );
};

export default Profile;
