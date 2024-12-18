"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import axios from "axios";
import { useForm } from "react-hook-form";

const CollegeAddPageContent = () => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { collegeId, courseId } = params; // Dynamic College ID and Course ID from URL
  const subCourseId = searchParams.get("subCourseId"); // Retrieve subCourseId from query params
  const [initialData, setInitialData] = useState<any>(null);

  // Initialize react-hook-form
  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      name: "",
      fee: "",
    },
  });

  const contactFields = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Enter Sub-Course Name",
      required: true,
    },
    {
      label: "Fees (₹)",
      name: "fee",
      type: "text",
      placeholder: "Enter Fees",
      required: true,
    },
  ];

  // Handle adding or editing a sub-course
  const handleAddEditSubCourse = async (data: any) => {
    try {
      const url = `/api/college/${collegeId}/course/${courseId}/courses`;
      const method = subCourseId ? "PUT" : "POST"; // Use PUT for editing and POST for adding
      const endpoint = url;

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        router.push(`/college/${collegeId}/${courseId}`);
      } else {
        console.error("Failed to save sub-course:", await response.json());
      }
    } catch (error) {
      console.error("Error saving sub-course:", error);
    }
  };

  // Fetch existing sub-course data for editing
  useEffect(() => {
    const fetchSubCourseData = async () => {
      if (subCourseId) {
        try {
          const response = await axios.get(
            `/api/college/${collegeId}/course/${courseId}/courses?subCourseId=${subCourseId}`
          );
          setInitialData(response?.data?.subCourse);
        } catch (error) {
          console.error("Error fetching sub-course data:", error);
        }
      }
    };

    fetchSubCourseData();
  }, [collegeId, courseId, subCourseId, reset]);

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
        onSubmit={handleAddEditSubCourse}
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
