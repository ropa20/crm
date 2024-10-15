// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React from "react";
import { useRouter } from "next/navigation";

const ContactAddPage = () => {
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
      label: "Date",
      name: "date",
      type: "date",
      placeholder: "Date",
      required: true,
    },
    {
      label: "Slot",
      name: "slot",
      type: "select",
      options: [{ value: "45 mins", label: "45 mins" }],
      required: true,
    },
    {
      label: "Address",
      name: "address",
      type: "select",
      options: [
        { value: "BIHAR", label: "Bihar" },
        { value: "DEHRADUN", label: "Dehradun" },
        { value: "GUJRAT", label: "Gujrat" },
      ],
      required: true,
    },
    {
      label: "Action taken",
      name: "action",
      type: "select",
      options: [
        { value: "CONTACTED", label: "Contacted" },
        { value: "PENDING", label: "Pending" },
        { value: "SPAM", label: "Spam" },
      ],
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

export default ContactAddPage;
