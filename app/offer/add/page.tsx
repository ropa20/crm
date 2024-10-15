// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React from "react";
import { useRouter } from "next/navigation";

const OfferAddPage = () => {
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
      label: "Off",
      name: "off",
      type: "text",
      placeholder: "Off",
      required: true,
    },
    {
      label: "Valid from",
      name: "startDate",
      type: "date",
      placeholder: "Valid from",
      required: true,
    },
    {
      label: "Valid till",
      name: "endDate",
      type: "date",
      placeholder: "Valid till",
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

export default OfferAddPage;
