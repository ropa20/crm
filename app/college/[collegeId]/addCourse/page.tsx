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
  const { collegeId } = params;
  const courseId = searchParams.get("courseId");
  const [initialData, setInitialData] = useState<any>(null);
  const[loading, setLoading] = useState<boolean>(false);
  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      name: "",
      eligibility: "",
      applicationDate: "",
    },
  });

  const contactFields = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Course Name",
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
      label: "Course Duration",
      name: "duration",
      type: "text",
      placeholder: "Course Duration",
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
      name: "erpFeePerYear",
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
    { label: "Degree (UG/PG/PHD)", name: "degree", type: "select",  options: [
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
      label: "Streams",
      name: "stream",
      type: "select",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "Stream Applying for ",
      name: "streamName",
      type: "text",
    },
    {
      label: "Semester fees",
      name: "semester",
      type: "semester",
    },
  ];
  

  // Fetch existing data if editing
  useEffect(() => {
    const fetchCourseData = async () => {
      setLoading(true);
      if (courseId) {
        try {
          const response = await axios.get(`/api/college/${collegeId}/course?courseId=${courseId}`);
          setInitialData(response.data.course);
          console.log(response.data);
          
          reset(response.data); // Load data into the form
        } catch (error) {
          console.error("Error fetching course data:", error);
        }finally{
          setLoading(false);
        }
      }
    };

    fetchCourseData();
  }, [collegeId, courseId, reset]);
/* if(loading){
  return<Loader />
} */
  // Handle form submission
  const handleFormSubmit = async (data: any) => {
    try {
      const url = courseId
        ? `/api/college/${collegeId}/course` // Update existing course
        : `/api/college/${collegeId}/course`; // Create new course

      const method = courseId ? "PUT" : "POST"; // Determine request type
      const response = await fetch(url, {
        method,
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
      <AddEditClient
        //@ts-ignore
        fields={contactFields}
        initialData={initialData}
        //@ts-ignore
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
