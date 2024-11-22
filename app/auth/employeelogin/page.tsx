"use client";
import React, { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as yup from "yup";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";

export default function Auth() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const validationSchema = yup.object().shape({
    email: yup
      .string()
      .email("Invalid email format")
      .required("Email is required"),
    password: yup
      .string()
      .min(5, "Password must be at least 5 characters")
      .required("Password is required"),
  });

  const handleSubmit = async (values: any) => {
    try {
      const response = await fetch("/api/auth/employee/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        // Assuming the token is sent in the response
        const token = data.token;
        const employeeEmail = data.employeeEmail;
        // You can store the token in localStorage or cookies (based on your use case)
        localStorage.setItem("token", token);
        localStorage.setItem("employeeEmail", employeeEmail);

        // Redirect to the profile page after successful login
        router.push("/profile");
      } else {
        // Handle login failure (e.g., invalid credentials)
        console.error("Login failed:", data.error);
        alert(data.error); // You can replace this with a better UI error message
      }
    } catch (error) {
      console.error("An error occurred:", error);
      alert("An error occurred. Please try again later.");
    }
  };

  return (
    <div className="w-screen h-screen overflow-hidden flex flex-col md:flex-row">
      {/* Left Container (hidden on mobile) */}
      <div className="hidden md:flex flex-[0.5] justify-center items-center bg-deepblue h-full">
        <div className="pb-24">
          <img
            src="https://europassimmigration.s3.amazonaws.com/europass.logo.png"
            alt="App Logo"
            className="object-contain"
            height={180}
            width={500}
          />
        </div>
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
      <div className="flex flex-[1] h-full justify-center items-center text-deepblue px-4 md:px-0 py-8 md:py-0 relative">
        {/* Logo in the top-right corner for mobile */}
        <div className="absolute top-4 left-2 md:hidden">
          <img
            src="https://europassimmigration.s3.amazonaws.com/europass.logo.png"
            alt="App Logo"
            className="h-12 w-auto"
          />
        </div>

        <div className="w-full max-w-md mx-auto mt-4 md:mt-10">
          <h1 className="text-xl md:text-2xl font-bold my-3 md:my-5">Log In</h1>
          <p className="text-gray-600 text-sm md:text-base">
            Please fill your information below.
          </p>

          <Formik
            initialValues={{ email: "", password: "" }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({ isSubmitting }) => (
              <Form className="space-y-4 md:space-y-6 mt-4">
                <div>
                  <Field
                    type="text"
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
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Password"
                    className="w-full p-2 md:p-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
                  />
                  <ErrorMessage
                    name="password"
                    component="div"
                    className="text-bloodred text-sm"
                  />
                  {/* Eye icon for toggling visibility */}
                  <span
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 cursor-pointer"
                  >
                    {showPassword ? (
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
                    className="w-full bg-deepblue text-white py-2 md:py-4 rounded-full hover:bg-parrotgreen hover:text-deepblue transition duration-200"
                  >
                    LogIn
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
}
