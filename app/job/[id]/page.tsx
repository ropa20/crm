"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
const fields = [
  {
    label: "Job Title",
    value: "title",
  },
  {
    label: "Company",
    value: "company",
  },
  {
    label: "Location",
    value: "location",
  },
  {
    label: "Salary",
    value: "salary",
  },
  {
    label: "Job Type",
    value: "jobType",
  },
  {
    label: "Description",
    value: "description",
  },
  {
    label: "Action Taken",
    value: "action",
  },
];
const data = [
  {
    id: 1,
    title: "Software Engineer",
    jobType: "Remote",
    description: "Lorem Ipsum",
    company: "Tech Solutions",
    location: "New York, NY",
    salary: "$120,000",
    action: "Applied",
  },
  {
    id: 2,
    title: "Product Manager",
    company: "Innovate Corp",
    location: "San Francisco, CA",
    salary: "$130,000",
    action: "Interview Scheduled",
  },
  {
    id: 3,
    title: "UI/UX Designer",
    company: "Creative Minds",
    location: "Remote",
    salary: "$90,000",
    action: "Contacted",
  },
  {
    id: 4,
    title: "Data Analyst",
    company: "Data Wizards",
    location: "Austin, TX",
    salary: "$85,000",
    action: "Rejected",
  },
  {
    id: 5,
    title: "DevOps Engineer",
    company: "CloudTech",
    location: "Seattle, WA",
    salary: "$115,000",
    action: "Offer Received",
  },
  // Add more jobs data here if necessary
];
const JobViewPage = () => {
  const { permissions } = usePermissions();
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/job/add`);
  };
  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <View
        item={data[0]}
        fields={fields}
        handleEdit={
          checkButtonVisibility(permissions, "job", "edit")
            ? handleEdit
            : undefined
        }
      />
    </div>
  );
};

export default JobViewPage;
