"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const CounsellingViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const counsellingFields = [
    { label: "ID no.", value: "studentId" },
    { label: "EUR no.", value: "studentEur" },
    { label: "Name", value: "name" },
    { label: "Date", value: "date" },
    { label: "Apply for", value: "applyFor" },
    { label: "Adhaar no.", value: "aadharNo" },
    { label: "Mobile", value: "phoneNumber" },
    { label: "Email", value: "email" },
    { label: "Graduation Marksheet", value: "gradMarksheet" },
    { label: "Graduation Marksheet Percentage", value: "gradPercent" },
    { label: "Graduation Stream specify", value: "gradStream" },
    { label: "Intermediate Marksheet", value: "intergradMarksheet" },
    { label: "Intermediate Marksheet Percentage", value: "intergradPercent" },
    { label: "Intermediate Stream specify", value: "intergradStream" },
    { label: "Matriculation Marksheet", value: "matriMarksheet" },
    { label: "Matriculation Marksheet Percentage", value: "matriPercent" },
    { label: "Passport", value: "passport" },
    { label: "Aadhar Card", value: "aadhar" },
    { label: "Birth Certificate", value: "birthCert" },
    { label: "4 Photographs", value: "photos" },
    { label: "Letter of recommendation", value: "letterOfRec" },
    { label: "Curriculum VITAE-EUROPEAN", value: "curVeuro" },
    { label: "Registration Status", value: "regStatus" },
    { label: "Application fees status", value: "appFeeStatus" },
    { label: "1st Installment Status", value: "installMentStatus1" },
    { label: "2nd Installment Status", value: "installMentStatus2" },
    { label: "3rd Installment Status", value: "installMentStatus3" },
    { label: "Follow up/Counselling again", value: "again" },
    { label: "Remark", value: "remark" },
    {
      label: "Profile picture (Size must be < 30 KB)",
      value: "profilePic",
      type: "file",
    },
    { label: "Student signature", value: "studentSig", type: "file" },
    { label: "Parent's signature", value: "parentSig", type: "file" },
  ];

  const fetchCounselling = async (id: any) => {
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
    return <p>Loading counselling data...</p>;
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
        <View
          item={selectedItem}
          //@ts-ignore
          fields={counsellingFields}
          handleEdit={handleEdit}
        />
      ) : (
        <p>No counselling found</p>
      )}
    </div>
  );
};

export default CounsellingViewPage;
