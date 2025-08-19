// pages/employee/add.tsx
"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import apiClient from "@/app/utils/apiClient";

const StudentPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState({});

  const studentFields = [
    {
      label: "Name",
      name: "name",
      type: "text",
      required: true,
    },
    {
      label: "Mobile",
      name: "phoneNumber",
      type: "phoneNumber",
      required: true,
    },
    {
      label: "Email",
      name: "email",
      type: "text",
    },
    {
      label: "D.O.B.",
      name: "dob",
      type: "date",
      required: true,
    },
    {
      label: "Address",
      name: "address",
      type: "text",
      required: true,
    },
    {
      label: "Parent's mobile",
      name: "parentPhoneNumber",
      type: "phoneNumber",
    },
    {
      label: "Reg. Date",
      name: "regDate",
      type: "date",
      required: true,
    },
    {
      label: "Aadhaar Card",
      name: "aadhar",
      type: "file",
      folder: "CoachingManagementSystem/StudentDetails"
    },
  ];
  
useEffect(() => {
  const fetchStudentData = async () => {
    if (id) {
      const response = await apiClient.get(`/api/students?id=${id}`);
      const student = Array.isArray(response.data) ? response.data[0] : response.data;
      setInitialData(student);
    }
  };
  fetchStudentData();
}, [id]);

  const handleFormSubmit = async (data : any) => {
    try {
      if (id) {
        delete data._id;
      }
      console.log("data", data);
      
      const payload = data;
      const method = id ? "PUT" : "POST"; // Use PUT for edit, POST for add
      const url = id ? `/api/students?id=${id}` : "/api/students";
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
        router.push("/coachingSystem/student"); // Redirect after successful submission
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
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      {/* @ts-ignore */}
      <AddEdit fields={studentFields} onSubmit={handleFormSubmit} initialData={initialData}/>
    </div>
  );
};

const StudentAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <StudentPage />
    </Suspense>
  );
};

export default StudentAddPage;
