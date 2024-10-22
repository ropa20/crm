"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const VisitViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const fields = [
    {
      label: "Name",
      value: "name",
    },
    {
      label: "Email",
      value: "email",
    },
    {
      label: "Mobile",
      value: "phoneNumber",
    },
    {
      label: "Date",
      value: "date",
    },
    {
      label: "Slot",
      value: "time",
      options: [{ value: "45 mins", label: "45 mins" }],
    },
    {
      label: "Address",
      value: "address",
      options: [
        { value: "BIHAR", label: "Bihar" },
        { value: "DEHRADUN", label: "Dehradun" },
        { value: "GUJRAT", label: "Gujrat" },
      ],
    },
    {
      label: "Action taken",
      value: "action",
      options: [
        { value: "CONTACTED", label: "Contacted" },
        { value: "PENDING", label: "Pending" },
        { value: "SPAM", label: "Spam" },
      ],
    },
  ];

  // Function to fetch visit data by ID
  const fetchVisit = async (id: any) => {
    try {
      const response = await axios.get(`/api/visit?id=${id}`); // Adjust the API endpoint as needed
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching visit data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchVisit(id); // Fetch visit data when the component mounts
    }
  }, [id]);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/visit/add?id=${item._id}`);
  };

  // Show a loading message while fetching data
  if (loading) {
    return <p>Loading visit data...</p>;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      {selectedItem ? (
        <View item={selectedItem} fields={fields} handleEdit={handleEdit} />
      ) : (
        <p>No visit found</p>
      )}
    </div>
  );
};

export default VisitViewPage;
