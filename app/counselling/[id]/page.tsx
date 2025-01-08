"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import Loader from "@/app/components/loader";
const CounsellingViewPage = () => {
  const params = useParams();
  const { permissions } = usePermissions();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false); // Loading state

  const counsellingFields = [
    { label: "Name", value: "name" },
    { label: "Mobile", value: "phoneNumber" },
    { label: "Email", value: "email" },
    { label: "Date", value: "date" },
    { label: "10th Percentage", value: "tenthPercent" },
    { label: "12th Percentage", value: "twelfthPercent" },
    { label: "UG Percentage", value: "ugPercent" },
    { label: "PG Percentage", value: "pgPercent" },
    { label: "Apply for Course", value: "course" },
    { label: "Apply for Country", value: "country" },
    { label: "Gender", value: "gender" },
    { label: "Counsellor Name", value: "counsellorName" },
    { label: "Address", value: "address" },
    { label: "Remark", value: "remark" },
    {
      label: "Profile Picture",
      value: "profilePic",
      type: "file",
    },
  ];

  const fetchCounselling = async (id: any) => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/counselling?id=${id}`);
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching counselling data:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/counselling/add?id=${item._id}`);
  };
  useEffect(() => {
    if (id) {
      fetchCounselling(id);
    }
  }, [id]);

  if (loading) {
    return <Loader />;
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
      {selectedItem ? (
        <View
          item={selectedItem}
          //@ts-ignore
          fields={counsellingFields}
          handleEdit={
            checkButtonVisibility(permissions, "counselling", "edit")
              ? handleEdit
              : undefined
          }
        />
      ) : (
        <p>No counselling found</p>
      )}
    </div>
  );
};

export default CounsellingViewPage;
