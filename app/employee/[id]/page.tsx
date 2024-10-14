"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React from "react";
import { useRouter } from "next/navigation";

const EmployeeViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();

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
      <View />
    </div>
  );
};

export default EmployeeViewPage;
