"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { usePermissions } from "@/app/contexts/permissionContext";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import apiClient from "@/app/utils/apiClient";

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
    label: "Action taken",
    value: "action",
  },
];

const ForexViewPage = () => {
  const params = useParams();
  const { id } = params;
  const { permissions } = usePermissions();
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch the data by ID when the component loads
  useEffect(() => {
    const fetchForexData = async () => {
      try {
        const response = await apiClient.get(`/api/forex?id=${id}`); // Replace with your API endpoint
        setSelectedItem(response.data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Failed to fetch data.");
        setLoading(false);
      }
    };

    if (id) {
      fetchForexData();
    }
  }, [id]);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/leadSystem/forex/add?id=${item._id}`);
  };

  if (loading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>

      {selectedItem && (
        <View
          item={selectedItem}
          fields={fields}
          handleEdit={
            checkButtonVisibility(permissions, "blog", "edit")
              ? handleEdit
              : undefined
          }
        />
      )}
    </div>
  );
};

export default ForexViewPage;
