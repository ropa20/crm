"use client";
import React, { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as yup from "yup";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const validationSchema = yup.object().shape({
    email: yup.string().required("Email is required"),
    oldpass: yup.string().required("Old password is required"),
    newpass: yup
      .string()
      .required("New password is required")
      .min(8, "Password must be at least 8 characters") // Optional: Password length validation
      .matches(/[A-Z]/, "Must contain at least one uppercase letter") // Optional: Uppercase letter validation
      .matches(/[0-9]/, "Must contain at least one number"), // Optional: Number validation
  });

  const handleSubmit = async (values: any) => {
    try {
      const response = await fetch("/api/auth/admin/forgot_password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: values.email,
          oldPassword: values.oldpass,
          newPassword: values.newpass,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        alert("Password changed successfully");
        router.back();
      } else {
        console.error("Login failed:", data.error);
        alert(data.error);
      }
    } catch (error) {
      console.error(error);
      // Handle error (e.g., show a toast or error message)
    }
  };

  return (
    <div className="w-screen h-screen flex overflow-hidden">
      <div className="flex-1 flex">
        {/* Left Container */}
        <div className="flex-1 flex justify-center items-center bg-deepblue">
          <img
            src="https://europassimmigration.s3.amazonaws.com/europass.logo.png"
            alt="App Logo"
            className="object-contain"
            height={180}
            width={500}
          />
        </div>
        {/* Right Container */}
        <div
          className="h-[50px] text-blue-500 underline hover:text-deepblue p-5 cursor-pointer"
          onClick={() => {
            router.back();
          }}
        >
          Back
        </div>

        <div className="flex-1 flex justify-center items-center text-deepblue">
          <div className="w-full max-w-md mx-auto mt-10">
            <h1 className="text-2xl font-bold my-5">Forgot Password</h1>
            <p className="text-gray-600">Please fill your information below.</p>
            <Formik
              initialValues={{ oldpass: "", newpass: "" }}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ isSubmitting }) => (
                <Form className="space-y-6 mt-4">
                  <div className="relative">
                    <Field
                      type="email"
                      name="email"
                      placeholder="Email"
                      className="w-full p-2 md:p-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
                    />
                    <ErrorMessage
                      name="email"
                      component="div"
                      className="text-bloodred text-sm"
                    />
                  </div>
                  <div className="relative">
                    <Field
                      type={showOldPassword ? "text" : "password"}
                      name="oldpass"
                      placeholder="Old Password"
                      className="w-full p-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
                    />
                    <ErrorMessage
                      name="oldpass"
                      component="div"
                      className="text-bloodred text-sm"
                    />
                    {/* Eye icon for toggling visibility */}
                    <span
                      onClick={() => setShowOldPassword(!showOldPassword)} // Toggle visibility
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 cursor-pointer"
                    >
                      {showOldPassword ? (
                        <FontAwesomeIcon icon={faEye} />
                      ) : (
                        <FontAwesomeIcon icon={faEyeSlash} />
                      )}
                    </span>
                  </div>
                  <div className="relative">
                    <Field
                      type={showNewPassword ? "text" : "password"}
                      name="newpass"
                      placeholder="New Password"
                      className="w-full p-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
                    />
                    <ErrorMessage
                      name="newpass"
                      component="div"
                      className="text-bloodred text-sm"
                    />
                    {/* Eye icon for toggling visibility */}
                    <span
                      onClick={() => setShowNewPassword(!showNewPassword)} // Toggle visibility
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 cursor-pointer"
                    >
                      {showNewPassword ? (
                        <FontAwesomeIcon icon={faEye} />
                      ) : (
                        <FontAwesomeIcon icon={faEyeSlash} />
                      )}
                    </span>
                  </div>
                  <div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-deepblue text-white py-4 rounded-full hover:bg-parrotgreen hover:text-deepblue transition duration-200"
                    >
                      Reset Password
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      </div>
    </div>
  );
}
