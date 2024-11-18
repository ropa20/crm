"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

// Define TypeScript interface for the user details
interface UserDetails {
  basicField: {
    name: string;
    email: string;
    role: string;
    phoneNumber: string;
    username: string;
    profilePic: string;
    jobRole: string;
    permissions: [];
  };
}

const Profile = () => {
  const [userDetails, setUserDetails] = useState<UserDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(true); // To manage loading state
  const [error, setError] = useState<string | null>(null); // To manage error state
  const router = useRouter();

  useEffect(() => {
    const fetchEmployeeDetails = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/auth");
        return;
      }

      try {
        const employeeEmail = localStorage.getItem("employeeEmail");

        if (!employeeEmail) {
          setError("No employee email found in local storage.");
          return;
        }

        const response = await axios.get(
          `/api/employees?email=${employeeEmail}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setUserDetails(response.data);
        setLoading(false); // Stop loading once data is fetched
      } catch (error) {
        console.error("Error fetching employee details:", error);
        setError("Failed to fetch employee details.");
        setLoading(false); // Stop loading even if there is an error
        router.push("/auth"); // Redirect to login if there is an error
      }
    };

    fetchEmployeeDetails();
  }, [router]);

  // Show loading state while data is being fetched
  if (loading) {
    return <div>Loading...</div>;
  }

  // Show error message if there was an issue fetching data
  if (error) {
    return <div>{error}</div>;
  }

  // Render the profile details once they are fetched successfully
  return (
    <div className="container">
      <div className="bg-white shadow-md rounded-lg md:p-8 p-2 w-full my-4 mx-1">
        <div className="flex items-center gap-5">
          <img
            src={userDetails?.basicField?.profilePic || "/default-profile.png"}
            alt="Profile Picture"
            className="md:w-32 md:h-32 w-12 h-12 rounded-full border-4 border-deepblue mb-4"
          />
          <div>
            <h2 className="md:text-2xl font-semibold md:mb-2">
              {userDetails?.basicField?.name}
            </h2>
            <p className="text-gray-600 md:text-lg text-[12px]">
              {userDetails?.basicField?.role}
            </p>
          </div>
        </div>
        <div className="border border-1-gray"></div>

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
            <div className="flex flex-col">
              <strong>Username</strong>
              <span className="text-gray-600">
                {userDetails?.basicField?.username}
              </span>
            </div>
            <div className="flex flex-col">
              <strong>Permissions</strong>
              <span className="text-gray-600">
                {userDetails?.basicField?.permissions?.join(", ") ||
                  "No permissions"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
