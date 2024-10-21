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
      name: "phoneNumber",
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

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      const response = await fetch("/api/visit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          date: data.date,
          time: data.slot, // sending slot as time
          address: data.address,
          action: data.action,
        }),
      });
      if (response.ok) {
        const result = await response.json();
        console.log("Form Data Submitted Successfully:", result);
        router.push("/visit");
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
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
