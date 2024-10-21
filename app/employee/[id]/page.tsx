"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const fields = [
  // { label: "Name", value: "name", type: "text" },
  { label: "Role", value: "jobRole", type: "text" },
  { label: "Mobile", value: "phoneNumber", type: "text" },
  { label: "Email", value: "email", type: "text" },
  { label: "Gender", value: "gender", type: "text" },
  { label: "Address", value: "address", type: "text" },
  { label: "Aadhaar number", value: "aadhar", type: "text" },
  { label: "Pancard number", value: "pan", type: "text" },
  { label: "Username", value: "username", type: "text" },
  { label: "Password", value: "password", type: "text" },
  {
    label: "Aadhar Document",
    value: "adharDocument",
    type: "file",
  },
  {
    label: "PAN Document",
    value: "panDocument",
    type: "file",
  },
  {
    label: "10th Marksheet",
    value: "tenthMarksheet",
    type: "file",
  },
  {
    label: "12th Marksheet",
    value: "twelvethMarksheet",
    type: "file",
  },
  {
    label: "UG Marksheet",
    value: "ugMarksheet",
    type: "file",
  },
  {
    label: "PG Marksheet",
    value: "pgMarksheet",
    type: "file",
  },
  {
    label: "Last Company salary slip",
    value: "salarySlip",
    type: "file",
  },
  {
    label: "Experience letter",
    value: "expLetter",
    type: "file",
  },
  {
    label: "Resume",
    value: "resume",
    type: "file",
  },
];
const EmployeeViewPage = () => {
  const params = useParams();
  const { id } = params;

  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchEmployee = async (id: any) => {
    console.log(id);

    try {
      const response = await axios.get(`/api/employees?id=${id}`);
      setSelectedItem(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching employee data:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchEmployee(id);
    }
  }, [id]);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/employee/add`);
  };

  if (loading) {
    return <p>Loading employee data...</p>;
  }
  console.log(selectedItem?.name);

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex items-center gap-5 pt-5 bg-deepblue text-white px-5 rounded-lg">
        <img
          src={selectedItem?.profilePic}
          alt={selectedItem?.name}
          className="w-32 h-32 rounded-full border-4 border-deepblue mb-4"
        />

        <div className="">
          <h2 className="text-2xl font-semibold mb-2">{selectedItem?.name}</h2>
          <p className="text-gray-300">{selectedItem?.role}</p>
        </div>
      </div>
      {selectedItem ? (
        // @ts-ignore
        <View item={selectedItem} fields={fields} handleEdit={handleEdit} />
      ) : (
        <p>No employee found</p>
      )}
    </div>
  );
};
export default EmployeeViewPage;
