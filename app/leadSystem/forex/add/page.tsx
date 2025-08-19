// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { useForm } from "react-hook-form";
import { contacts } from "@/app/utils/validation.utils";
import { yupResolver } from "@hookform/resolvers/yup";
import apiClient from "@/app/utils/apiClient";

const ForedAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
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
      type: "text",
      placeholder: "Email",
      required: true,
    },
    {
      label: "Mobile",
      name: "phoneNumber",
      type: "text",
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
  //react-hook-form
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts),
  });

  useEffect(() => {
    const fetchForexData = async () => {
      if (id) {
        const response = await apiClient.get(`/api/forex?id=${id}`);
        setInitialData(response.data);
        reset(response.data);
      }
    };
    fetchForexData();
  }, [id, reset]);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id; // Remove the _id field before submission if it exists
      }

      const payload = data;
      const method = id ? "PUT" : "POST"; // Use PUT for updates, POST for new entries
      const url = id ? `/api/forex?id=${id}` : "/api/forex"; // Adjust the URL based on id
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
        router.push("/leadSystem/forex"); // Navigate back to forex list after success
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
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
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
const ForexAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ForedAddPageContent />
    </Suspense>
  );
};
export default ForexAddPage;
