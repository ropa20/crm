"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import axios from "axios";
import { useForm } from "react-hook-form";
import AddEditClient from "@/app/components/addeditClient";
import Loader from "@/app/components/loader";
const CollegeAddPageContent = () => {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { collegeId, courseId } = params; // Dynamic College ID and Course ID from URL
  const subCourseId = searchParams.get("subCourseId"); // Retrieve subCourseId from query params
  const [initialData, setInitialData] = useState<any>(null);
  const[loading,setLoading] = useState<boolean>(false);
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
      placeholder: "Stream Name",
      required: true,
    },
    {
      label: "Criteria",
      name: "criteria",
      type: "select",
      options: [
        { value: "UG", label: "BACHAELOR" },
        { value: "PG", label: "MASTERS" },
        { value: "MBA", label: "MBA" },
        { value: "MEDICINE", label: "MEDICINE" },
      ],
    },
    {
      label: "Eligibility",
      name: "eligibility",
      type: "text",
      placeholder: "Eligibility",
      required: true,
    },
    {
      label: "Application Date",
      name: "applicationDate",
      type: "date",
      placeholder: "Date",
    },
    {
      label: "Stream Duration",
      name: "duration",
      type: "text",
      placeholder: "Stream Duration",
    },
    {
      label: "Application Fee",
      name: "applicationFee",
      type: "number",
      placeholder: "Application Fee (in currency)",
    },
    {
      label: "Admission Charges",
      name: "admissionCharges",
      type: "number",
      placeholder: "Admission Charges (in currency)",
    },
    {
      label: "ERP (Per Year)",
      name: "erpFee",
      type: "number",
      placeholder: "ERP Fee (Per Year)",
    },
    {
      label: "Library / Medical Consultation Fee",
      name: "libraryMedicalFee",
      type: "number",
      placeholder: "Library / Medical Consultation Fee",
    },
    {
      label: "Internal Exam Fee",
      name: "internalExamFee",
      type: "number",
      placeholder: "Internal Exam Fee",
    },
    {
      label: "Tuition Fees (Per Year)",
      name: "tuitionFeePerYear",
      type: "number",
      placeholder: "Tuition Fee (Per Year)",
    },
    {
      label: "Total Fees (Per Year)",
      name: "totalFeePerYear",
      type: "number",
      placeholder: "Total Fees (in currency)",
    },
    {
      label: "Registration Fee",
      name: "registrationFee",
      type: "number",
      placeholder: "Registration Fee",
    },
    {
      label: "Academic Fee",
      name: "academicFee",
      type: "number",
      placeholder: "Academic Fee",
    },
    {
      label: "Soft Skills",
      name: "softSkills",
      type: "textarea",
      placeholder: "Soft Skills",
    },
    {
      label: "Unit Fee",
      name: "unitFee",
      type: "number",
      placeholder: "Unit Fee",
    },
    {
      label: "Total Fee (Full Course)",
      name: "totalFeeFullCourse",
      type: "number",
      placeholder: "Total Course Fee",
    },
    { label: "Degree(UG/PG/PHD)", name: "degree", type: "select",  options: [
      { value: "UG", label: "UG" },
      { value: "PG", label: "PG" },
      { value: "PHD", label: "PHD" },
    ], },
    {
      label: "Language",
      name: "language",
      type: "text",
    },
    {
      label: "Stream Applying for",
      name: "streamName",
      type: "text",
    },
    {
      label: "Semester fees",
      name: "semester",
      type: "semester",
    },
  ];
  

  // Handle adding or editing a sub-course
  const handleAddEditSubCourse = async (data: any) => {
    setLoading(true);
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
    }finally{
      setLoading(false);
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
/* if(loading){
  return<Loader />;
} */
  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
      <AddEditClient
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
