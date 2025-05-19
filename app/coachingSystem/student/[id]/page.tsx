"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import axios from "axios";
import apiClient from "@/app/utils/apiClient";
const fields = [
    {
      label: "Name",
      value: "name",
    },
    {
      label: "Mobile",
      value: "phoneNumber",
    },
    {
      label: "Email",
      value: "email",
    },
    {
      label: "D.O.B.",
      value: "dob",
    },
    {
      label: "Address",
      value: "address",
    },
    {
      label: "Parent's mobile",
      value: "parentPhoneNumber",
    },
    {
      label: "Reg. Date",
      value: "regDate",
      type: "date",
    },
    {
      label: "Batch",
      value: "batch",
    },
    {
      label: "Aadhaar Card",
      value: "aadhar",
      type: "file",
    },
];

const StudentViewPage = () => {
  const { permissions } = usePermissions();
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const fetchStudents = async (id: any) => {
    try {
      const response = await apiClient.get(`/api/students?id=${id}`);
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching formatdata:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/coachingSystem/student/add?id=${item._id}`);
  };
  useEffect(() => {
    if (id) {
      fetchStudents(id);
    }
  }, [id]);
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
      <View
        item={selectedItem}
        fields={fields}
        handleEdit={
          checkButtonVisibility(permissions, "student", "edit")
            ? handleEdit
            : undefined
        }
      />
    </div>
  );
};

export default StudentViewPage;
