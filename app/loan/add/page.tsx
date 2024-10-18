// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React from "react";
import { useRouter } from "next/navigation";

const LoanAddPage = () => {
  const router = useRouter();

  const loanFields = [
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
      label: "Course",
      name: "course",
      type: "select",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
      ],
      required: true,
    },
  ];

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      // Send a POST request to your API endpoint
      const response = await fetch('/api/loan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          course: data.course,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Loan enquiry submitted successfully:", result);
        router.push('/loan');
      } else {
        const errorData = await response.json();
        console.error('Error submitting loan enquiry:', errorData.error);
      }
    } catch (error) {
      console.error('Error submitting loan enquiry:', error);
    }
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
      <AddEdit fields={loanFields} onSubmit={handleFormSubmit} />
    </div>
  );
};

export default LoanAddPage;
