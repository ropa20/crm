"use client";
import View from "@/app/components/view";
import { useParams, useSearchParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";
const CollegeViewPage = () => {
  const params = useParams();
  const router = useRouter();
  const { collegeId, courseId, subCourseId } = params;

  const [loading, setLoading] = useState<boolean>(false);
  const [data, setData] = useState<any>(null);

  const collegeFields = [
    {
      label: "Name",
      value: "name",
    },
    {
      label: "Eligibility",
      value: "eligibility",
    },
    {
      label: "Application Date",
      value: "applicationDate",
      type: "date",
    },
    {
      label: "Duration",
      value: "duration",
    },
    {
      label: "Application Fee",
      value: "applicationFee",
    },
    {
      label: "Admission Charges",
      value: "admissionCharges",
    },
    {
      label: "ERP (Per Year)",
      value: "erpFee",
    },
    {
      label: "Library / Medical Consultation Fee",
      value: "libraryMedicalFee",
    },
    {
      label: "Internal Exam Fee",
      value: "internalExamFee",
    },
    {
      label: "Tuition Fees (Per Year)",
      value: "tuitionFeePerYear",
    },
    {
      label: "Total Fees (Per Year)",
      value: "totalFeePerYear",
    },
    {
      label: "Registration Fee",
      value: "registrationFee",
    },
    {
      label: "Academic Fee",
      value: "academicFee",
    },
    {
      label: "Soft Skills",
      value: "softSkills",
    },
    {
      label: "Unit Fee",
      value: "unitFee",
    },
    {
      label: "Total Fee (Full Course)",
      value: "totalFeeFullCourse",
    },
    { label: "Degree Applying for (UG/PG/PHD)", value: "degree" },
    {
      label: "Language",
      value: "language",
    },
    {
      label: "Stream Applying for ",
      value: "streamName",
    },
    {
      label: "Semester Fees",
      value: "semester",
      type: "semester"
    },
  ];
  useEffect(() => {
    const fetchCourseData = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(
          `/api/college/${collegeId}/course/${courseId}/courses?subCourseId=${subCourseId}`
        );
        setData(response.data?.subCourse);
        setLoading(false); // Update loading state
      } catch (error) {
        console.error("Error fetching course data:", error);
        setLoading(false); // Update loading state even if there's an error
      }
    };

    fetchCourseData();
  }, [collegeId, courseId, subCourseId]);

  const handleEdit = (item: any) => {
    router.push(`/college/${collegeId}/${courseId}/addCourse?subCourseId=${item.subCourseId}`);
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
        <View item={data}
        //@ts-ignore
         fields={collegeFields}
        //handleEdit={handleEdit} 
        />
    </div>
  );
};

export default CollegeViewPage;
