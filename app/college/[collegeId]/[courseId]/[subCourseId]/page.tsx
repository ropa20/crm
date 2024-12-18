"use client";
import View from "@/app/components/view";
import { useParams, useSearchParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const CollegeViewPage = () => {
  const params = useParams();
  const router = useRouter();
  const { collegeId, courseId, subCourseId } = params;

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<any>(null);

  const collegeFields = [
    { label: "Name", value: "name" },
    { label: "Fees", value: "fee" },
  ];

  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        const response = await axios.get(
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
    return <p>Loading college data...</p>;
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
         fields={collegeFields}
         handleEdit={handleEdit} />
    </div>
  );
};

export default CollegeViewPage;
