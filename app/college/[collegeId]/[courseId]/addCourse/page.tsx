"use client";

import { Suspense, useEffect, useState } from "react";
import {  useRouter, useParams } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import axios from "axios";
import { useForm, useFieldArray } from "react-hook-form";

const CollegeAddPageContent = () => {
  const router = useRouter();
  const params = useParams();
  const { collegeId, courseId } = params; // Dynamic College ID from URL
  const [initialData, setInitialData] = useState<any>(null);

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      name: "",
      courses: [{ name: "", eligibility: "", applicationDate: "" }],
    },
  });
  const contactFields = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
      required: true,
    },
    {
      label: "Fees (₹)",
      name: "fee",
      type: "text",
      placeholder: "Fees",
      required: true,
    },
  ];
  const handleAddSubCourse = async ( data : any) => {
    try {
      const url = `/api/college/${collegeId}/course/${courseId}/courses`;
  
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        router.push(`/college/${collegeId}/${courseId}`);
      }
    } catch (error) {
      console.error("Failed to add sub-course:", error);
    }
  };

  // Fetch existing college data
  useEffect(() => {
    // const fetchCollegeData = async () => {
    //   if (collegeId) {
    //     const response = await axios.get(`/api/college?id=${collegeId}`);
    //     setInitialData(response.data);
    //     reset(response.data); // Load initial data into the form
    //   }
    // };
    // fetchCollegeData();
  }, [collegeId, reset]);

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
        <AddEdit
        //@ts-ignore
        fields={contactFields}
        initialData={initialData}
        //@ts-ignore
        onSubmit={handleAddSubCourse} // handleSubmit from react-hook-form
      />
     </div>
  );
};

const CollegeAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CollegeAddPageContent />
    </Suspense>
  );
};

export default CollegeAddPage;
