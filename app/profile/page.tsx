"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

const Profile = () => {
  const [userDetails, setUserDetails] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true); // To manage loading state
  const [error, setError] = useState<string | null>(null); // To manage error state
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    // Ensure localStorage access happens on the client side
    if (typeof window !== "undefined") {
      setToken(localStorage.getItem("token"));
      setRole(localStorage.getItem("role"));
      setEmail(localStorage.getItem("email"));
    }
  }, []);

  useEffect(() => {
    const fetchEmployeeDetails = async () => {
      if (!token) {
        router.push("/auth");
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
  console.log(userDetails);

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
              {userDetails?.basicField?.name || userDetails?.email}
            </h2>
            <p className="text-gray-600 md:text-lg text-[12px]">{role}</p>
          </div>
        </div>
        <div className="border border-1-gray"></div>

        {role === "EMPLOYEE" && (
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
            </div>
          </div>
        )}
        <div className="flex flex-col">
          <strong>Permissions</strong>
          <span className="text-gray-600">
            {userDetails?.basicField?.permissions?.join(", ") ||
              userDetails?.permissions ||
              "No permissions"}
          </span>
        </div>
      </div>
    </div>
  );
};

export default Profile;
