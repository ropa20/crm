// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";

const OfferAddPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  console.log(id);
  const [initialData, setInitialData] = useState(null);
  const offerFields = [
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
  useEffect(() => {
    const fetchOfferData = async () => {
      if (id) {
        const response = await axios.get(`/api/offers?id=${id}`);
        setInitialData(response.data);
        console.log(response.data);
      }
    };
    fetchOfferData();
  }, []);
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id;
      }

      const payload = data;
      const method = id ? "PUT" : "POST"; // Use PUT for edit, POST for add
      const url = id ? `/api/offers?id=${id}` : "/api/offers";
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
        router.push("/offer"); // Redirect after successful submission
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
        fields={offerFields}
        initialData={initialData}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};

export default OfferAddPage;
