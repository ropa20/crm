// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React from "react";
import { useRouter } from "next/navigation";

const JobAddPage = () => {
  const router = useRouter();

  const jobFields = [
    {
      label: "Job Title",
      name: "title",
      type: "text",
      placeholder: "Job Title",
      required: true,
    },
    {
      label: "Company",
      name: "company",
      type: "text",
      placeholder: "Company Name",
      required: true,
    },
    {
      label: "Location",
      name: "location",
      type: "text",
      placeholder: "Job Location",
      required: true,
    },
    {
      label: "Salary",
      name: "salary",
      type: "text",
      placeholder: "Salary",
      required: false,
    },
    {
      label: "Job Type",
      name: "jobType",
      type: "select",
      options: [
        { value: "FULL_TIME", label: "Full Time" },
        { value: "PART_TIME", label: "Part Time" },
        { value: "CONTRACT", label: "Contract" },
        { value: "INTERNSHIP", label: "Internship" },
      ],
      required: true,
    },
    {
      label: "Description",
      name: "description",
      type: "textarea",
      placeholder: "Job Description",
      required: true,
    },
    {
      label: "Action Taken",
      name: "action",
      type: "select",
      options: [
        { value: "OPEN", label: "Open" },
        { value: "CLOSED", label: "Closed" },
        { value: "ON_HOLD", label: "On Hold" },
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
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <AddEdit fields={jobFields} onSubmit={handleFormSubmit} />
    </div>
  );
};

export default JobAddPage;
