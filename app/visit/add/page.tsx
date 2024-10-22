// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";

const VisitAddPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  console.log(id);
  const [initialData, setInitialData] = useState(null);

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
      name: "time",
      type: "select",
      options: [
        { value: "10:00 AM", label: "10:00 AM" },
        { value: "11:00 AM", label: "11:00 AM" },
        { value: "12:00 AM", label: "12:00 AM" },
        { value: "1:00 AM", label: "1:00 AM" },
        { value: "2:00 AM", label: "2:00 AM" },
        { value: "3:00 AM", label: "3:00 AM" },
        { value: "4:00 AM", label: "4:00 AM" },
        { value: "5:00 AM", label: "5:00 AM" },
        { value: "6:00 AM", label: "6:00 AM" },
      ],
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

  useEffect(() => {
    const fetchVisitData = async () => {
      if (id) {
        const response = await axios.get(`/api/visit?id=${id}`);
        setInitialData(response.data);
        console.log(response.data);
      }
    };
    fetchVisitData();
  }, [id]);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id;
      }

      const payload = data;
      const method = id ? "PUT" : "POST";
      const url = id ? `/api/visit?id=${id}` : "/api/visit";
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
      <AddEdit
        fields={employeeFields}
        initialData={initialData}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};

export default VisitAddPage;
