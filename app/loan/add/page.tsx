// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";

const LoanAddPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  console.log(id);
  const [initialData, setInitialData] = useState(null);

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
      name: "phoneNumber",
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

  useEffect(() => {
    const fetchLoanData = async () => {
      if (id) {
        const response = await axios.get(`/api/loan?id=${id}`);
        setInitialData(response.data);
        console.log(response.data);
      }
    };
    fetchLoanData();
  }, [id]);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id; // If editing, remove the _id field
      }

      const payload = data;
      const method = id ? "PUT" : "POST";
      const url = id ? `/api/loan?id=${id}` : "/api/loan";
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Loan enquiry submitted successfully:", result);
        router.push("/loan");
      } else {
        const errorData = await response.json();
        console.error("Error submitting loan enquiry:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting loan enquiry:", error);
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
      <AddEdit
        fields={loanFields}
        initialData={initialData} // Pre-fill the form with data if editing
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};

export default LoanAddPage;
