// app/profile/page.tsx (or pages/profile.tsx)
import React from "react";

const Profile = () => {
  const userDetails = {
    name: "Ropa Roy",
    email: "ropa@europass.in",
    role: "Admin",
    phone: "+1234567890",
    username: "Ropa",
    profilePicture: "", // Replace with your actual image path
  };

  return (
    <div className="container">
      <div className="bg-white shadow-md rounded-lg p-8 w-full">
        <div className="flex items-center gap-5">
          <img
            src={userDetails.profilePicture}
            alt=""
            className="w-32 h-32 rounded-full border-4 border-deepblue mb-4"
          />

          <div className="">
            <h2 className="text-2xl font-semibold mb-2">{userDetails.name}</h2>
            <p className="text-gray-600">Admin</p>
          </div>
        </div>
        <div className="border border-1-gray"></div>
        <div className="mt-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col">
              <strong>Email</strong>
              <span className="text-gray-600">{userDetails.email}</span>
            </div>
            <div className="flex flex-col">
              <strong>Mobile</strong>
              <span className="text-gray-600">{userDetails.phone}</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="flex flex-col">
              <strong>Role</strong>
              <span className="text-gray-600">{userDetails.role}</span>
            </div>
            <div className="flex flex-col">
              <strong>Username</strong>
              <span className="text-gray-600">{userDetails.username}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
