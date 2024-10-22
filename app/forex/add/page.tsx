// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";

const ForexAddPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  console.log(id);
  const [initialData, setInitialData] = useState(null);

  const forexFields = [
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
    const fetchForexData = async () => {
      if (id) {
        const response = await axios.get(`/api/forex?id=${id}`);
        setInitialData(response.data);
        console.log(response.data);
      }
    };
    fetchForexData();
  }, [id]);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id;
      }

      const payload = data;
      const method = id ? "PUT" : "POST";
      const url = id ? `/api/forex?id=${id}` : "/api/forex";
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Form Data Submitted Successfully:", result);
        router.push("/forex");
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
      <AddEdit
        fields={forexFields}
        initialData={initialData}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};

export default ForexAddPage;
