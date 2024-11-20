"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import axios from "axios";
import { contacts } from "@/app/utils/validation.utils";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";

const CounsellingAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);

  // Define form fields
  const counsellingFields = [
    {
      label: "ID no.",
      name: "studentId",
      type: "text",
      placeholder: "Student Id",
      required: true,
    },
    {
      label: "EUR no.",
      name: "studentEur",
      type: "text",
      placeholder: "Student EUR",
      required: true,
    },
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
      required: true,
    },
    {
      label: "Date",
      name: "date",
      type: "date",
      placeholder: "Date",
      required: true,
    },
    {
      label: "Apply for",
      name: "applyFor",
      type: "text",
      placeholder: "Apply for",
      required: true,
    },
    {
      label: "Adhaar no.",
      name: "aadharNo",
      type: "text",
      placeholder: "Aadhar no.",
      required: true,
    },
    {
      label: "Mobile",
      name: "phoneNumber",
      type: "text",
      placeholder: "Mobile",
      required: true,
    },
    {
      label: "Email",
      name: "email",
      type: "text",
      placeholder: "Email",
      required: true,
    },
    {
      label: "Graduation Marksheet",
      name: "gradMarksheet",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Graduation Marksheet Percentage",
      name: "gradPercent",
      type: "text",
      placeholder: "Percentage",
      required: true,
    },
    {
      label: "Graduation Stream specify",
      name: "gradStream",
      placeholder: "Steam",
      type: "text",
      required: true,
    },

    {
      label: "Intermediate Marksheet",
      name: "intergradMarksheet",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Intermediate Marksheet Percentage",
      name: "intergradPercent",
      type: "text",
      placeholder: "Percentage",

      required: true,
    },
    {
      label: "Intermediate Stream specify",
      placeholder: "Steam",
      name: "intergradStream",
      type: "text",
      required: true,
    },
    {
      label: "Matriculation Marksheet",
      name: "matriMarksheet",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Matriculation Marksheet Percentage",
      name: "matriPercent",
      type: "text",
      placeholder: "Percentage",
      required: true,
    },
    {
      label: "Passport",
      name: "passport",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Aadhar Card",
      name: "aadhar",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Birth Certificate",
      name: "birthCert",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "4 Photographs",
      name: "photos",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Letter of reccomandation",
      name: "letterOfRec",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Curriculam VITAE-EUROPEAN",
      name: "curVeuro",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Registartion Status",
      name: "regStatus",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Application fees status",
      name: "appFeeStatus",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "1st Installment Status",
      name: "installMentStatus1",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "2nd Installment Status",
      name: "installMentStatus2",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "3rd Installment Status",
      name: "installMentStatus3",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Follow up/Counselling again",
      name: "again",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
    {
      label: "Remark",
      name: "remark",
      type: "text",
      required: true,
    },
    {
      label: "Profile picture (Size must be < 30 KB)",
      name: "profilePic",
      type: "file",
      required: true,
    },
    {
      label: "Student signature",
      name: "studentSig",
      type: "file",
      required: true,
    },
    {
      label: "Parent's signature",
      name: "parentSig",
      type: "file",
      required: true,
    },
  ];

  // Setup react-hook-form with Yup validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts), // Use the Yup schema
  });

  useEffect(() => {
    const fetchCounsellingData = async () => {
      if (id) {
        const response = await axios.get(`/api/counselling?id=${id}`);
        setInitialData(response.data);
        reset(response.data); // Reset form with initial data
      }
    };
    fetchCounsellingData();
  }, [id, reset]);

  // Form submit handler
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id;
      }
      const payload = data;
      const method = initialData ? "PUT" : "POST"; // Use PUT for edit, POST for add
      const url = initialData
        ? `/api/counselling?id=${id}`
        : "/api/counselling";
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
        router.push("/counselling"); // Redirect after successful submission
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
        className="text-blue-500 underline hover:text-deepblue mb-4"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>

      {/* Form component (AddEdit) */}
      <AddEdit
        fields={counsellingFields}
        initialData={initialData}
        onSubmit={handleFormSubmit} // handleSubmit from react-hook-form
      />
    </div>
  );
};

const CounsellingAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CounsellingAddPageContent />
    </Suspense>
  );
};

export default CounsellingAddPage;
