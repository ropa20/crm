"use client";

import { Suspense, useEffect, useState } from "react";
import {  useRouter, useParams } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import axios from "axios";
import { useForm, useFieldArray } from "react-hook-form";

const CollegeAddPageContent = () => {
  const router = useRouter();
  const params = useParams();
  const { collegeId } = params; // Dynamic College ID from URL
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
      label: "Eligibility",
      name: "eligibility",
      type: "text",
      placeholder: "Eligibility",
      required: true,
    },
    {
      label: "Application Dtae",
      name: "applicationDate",
      type: "date",
      placeholder: "Date",

    },
  ];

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

  // Handle form submission
  const handleFormSubmit = async (data: any) => {
    try {
      const url = `/api/college/${collegeId}/course`;
  
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
  
      if (response.ok) {
        router.push(`/college/${collegeId}`);
      } else {
        const errorData = await response.json();
        console.error("Error:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };
  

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
        onSubmit={handleFormSubmit} // handleSubmit from react-hook-form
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
