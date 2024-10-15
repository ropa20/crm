// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React from "react";
import { useRouter } from "next/navigation";

const EmployeeAddPage = () => {
  const router = useRouter();

  const employeeFields = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
      required: true,
    },
    {
      label: "Email",
      name: "email",
      type: "email",
      placeholder: "Email",
      required: true,
    },
    {
      label: "Mobile",
      name: "mobile",
      type: "tel",
      placeholder: "Mobile",
      required: true,
    },
    {
      label: "PAN Card Number",
      name: "pan",
      type: "text",
      placeholder: "PAN Card Number",
      required: true,
    },
    {
      label: "Aadhar Card Number",
      name: "aadhar",
      type: "text",
      placeholder: "Aadhar Card Number",
      required: true,
    },
    {
      label: "Address",
      name: "address",
      type: "textarea",
      placeholder: "Address",
      required: true,
    },
    {
      label: "Gender",
      name: "gender",
      type: "select",
      options: [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "other", label: "Other" },
      ],
      required: true,
    },
    {
      label: "Username",
      name: "username",
      type: "text",
      placeholder: "Username",
      required: true,
    },
    {
      label: "Password",
      name: "password",
      type: "password",
      placeholder: "Password",
      required: true,
    },
    {
      label: "Bank Account number",
      name: "bankAccountNumber",
      type: "text",
      required: true,
    },
    {
      label: "IFSC code",
      name: "ifscCode",
      type: "text",
      required: true,
    },
    {
      label: "Aadhar Document (PDF, JPG, PNG, Max 1 MB)",
      name: "adharDocument",
      type: "file",
      required: true,
    },
    {
      label: "PAN Document (PDF, JPG, PNG, Max 1 MB)",
      name: "panDocument",
      type: "file",
      required: true,
    },
    {
      label: "10th Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "tenthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "12th Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "twelvethMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "UG Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "ugMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "PG Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "pgMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "Last Company salary slip (PDF, JPG, PNG, Max 1 MB)",
      name: "salarySlip",
      type: "file",
      required: true,
    },
    {
      label: "Experience letter (PDF, JPG, PNG, Max 1 MB)",
      name: "expLetter",
      type: "file",
      required: true,
    },
  ];

  const handleFormSubmit = (data: { [key: string]: any }) => {
    // Handle form submission
    console.log("Form Data:", data);
    // Implement your logic here, like calling an API endpoint
  };

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <AddEdit fields={employeeFields} onSubmit={handleFormSubmit} />
    </div>
  );
};

export default EmployeeAddPage;
