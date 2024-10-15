"use client";
import React from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as yup from "yup";
import { useRouter } from "next/navigation";

export default function Auth() {
  const router = useRouter();

  const validationSchema = yup.object().shape({
    role: yup.string().required("Role is required"),
  });

  const handleSubmit = async (values: any) => {
    try {
      if (values.role === "admin") {
        router.push("/auth/adminlogin");
      } else if (values.role === "employee") {
        router.push("/auth/employeelogin");
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="w-screen h-screen overflow-hidden flex">
      <div className="w-full h-full flex">
        {/* Left Container */}
        <div className="flex-[0.5] flex justify-center items-center bg-deepblue h-full">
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
        <div className="flex flex-[0.5] h-full justify-center items-center text-deepblue">
          <div className="w-full max-w-md mx-auto mt-10">
            <h1 className="text-2xl font-bold my-5">Log In As</h1>
            <p className="text-gray-600">Please select role</p>
            <Formik
              initialValues={{ role: "" }}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ isSubmitting, values }) => (
                <Form className="space-y-6 mt-4">
                  <div>
                    <Field
                      as="select"
                      name="role"
                      className="w-full py-4 border border-gray-300 rounded-full focus:outline-none focus:ring focus:ring-deepblue"
                    >
                      <option value="">Select Role</option>
                      {/* Default placeholder */}
                      <option value="admin">Admin</option>
                      <option value="employee">Employee</option>
                    </Field>
                    <ErrorMessage
                      name="role"
                      component="div"
                      className="text-bloodred text-sm"
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-deepblue text-white py-4 rounded-full hover:bg-parrotgreen hover:text-deepblue transition duration-200"
                    >
                      Continue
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
