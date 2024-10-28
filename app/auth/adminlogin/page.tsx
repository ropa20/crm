"use client";
import React, { useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as yup from "yup";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
      .min(6, "Password must be at least 6 characters")
      .required("Password is required"),
  });

  const handleSubmit = async (values: any) => {
    try {
      // Replace with your API call
      console.log(values);
      router.push("/profile");
    } catch (error) {
      console.error(error);
      // Handle error (e.g., show a toast or error message)
    }
  };
  const handleForgotPassword = () => {
    router.push("/forgotpassword");
  };
  return (
    <div className="w-screen h-screen overflow-hidden flex">
      <div className="w-full h-full flex">
        {/* Left Container */}
        <div className="flex-[0.5] flex justify-center items-center bg-deepblue h-full">
          <div className="pb-24">
            <img
              src={
                "https://europassimmigration.s3.amazonaws.com/europass.logo.png"
              }
              alt="App Logo"
              className="object-contain"
              height={180}
              width={500}
            />
          </div>
        </div>
        {/* Right Container */}
        <div className="flex flex-[0.5] h-full justify-center items-center text-deepblue">
          <div className="w-full max-w-md mx-auto mt-10">
            <h1 className="text-2xl font-bold my-5">Log In As Admin</h1>
            <p className="text-gray-600">
              Dont have an account?
              <Link href="/auth/adminsignup" className="underline font-bold">
                Sign Up
              </Link>
            </p>
            <Formik
              initialValues={{ email: "", password: "" }}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ isSubmitting }) => (
                <Form className="space-y-6 mt-4">
                  <div>
                    <Field
                      type="email"
                      name="email"
                      placeholder="Email"
                      className="w-full p-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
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
                      className="w-full p-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
                    />
                    <ErrorMessage
                      name="password"
                      component="div"
                      className="text-bloodred text-sm"
                    />
                    {/* Eye icon for toggling visibility */}
                    <span
                      onClick={() => setShowPassword(!showPassword)} // Toggle visibility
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
                      className="w-full bg-deepblue text-white py-4 rounded-full hover:bg-parrotgreen hover:text-deepblue transition duration-200"
                    >
                      LogIn
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
            <Link
              href="/auth/forgotpassword"
              className="text-deepblue underline font-semibold cursor-pointer"
            >
              Forgot password
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
