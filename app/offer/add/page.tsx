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
      type: "number",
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

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      const response = await fetch("/api/offers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: data.name,
          off: Number(data.off),
          startDate: data.startDate,
          endDate: data.endDate,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Form Data Submitted Successfully:", result);
        router.push("/offer");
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

export default OfferAddPage;
