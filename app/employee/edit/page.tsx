"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";

const EmployeeEditPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);

  const employeeFields = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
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
      label: "Mobile",
      name: "phoneNumber",
      type: "text",
      placeholder: "Mobile",
      required: true,
    },
    {
      label: "Job Role",
      name: "jobRole",
      type: "text",
      placeholder: "Job Role",
      required: true,
    },
    {
      label: "CTC",
      name: "ctc",
      type: "text",
      placeholder: "CTC",
      required: true,
    },
    {
      label: "PAN Card Number",
      name: "pan",
      type: "text",
      placeholder: "PAN Card Number",
      required: true,
    },
    {
      label: "Aadhar Card Number",
      name: "aadhar",
      type: "text",
      placeholder: "Aadhar Card Number",
      required: true,
    },
    {
      label: "Address",
      name: "address",
      type: "textarea",
      placeholder: "Address",
      required: true,
    },
    {
      label: "Gender",
      name: "gender",
      type: "select",
      options: [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "other", label: "Other" },
      ],
      required: true,
    },
    {
      label: "Status",
      name: "status",
      type: "select",
      options: [
        { value: "ACTIVE", label: "Active" },
        { value: "INACTIVE", label: "Inactive" },
      ],
      required: true,
    },
    {
      label: "Joining Date",
      name: "doj",
      type: "date",
      placeholder: "Joining Date",
      required: true,
    },
    {
      label: "Last Working Date (if applicable)",
      name: "lwd",
      type: "date",
      placeholder: "Last Working Date",
      required: true,
    },
    {
      label: "Username",
      name: "username",
      type: "text",
      placeholder: "Username",
      required: true,
    },
    {
      label: "Password",
      name: "password",
      type: "password",
      placeholder: "Password",
      required: true,
    },
    {
      label: "Role",
      name: "role",
      type: "select",
      options: [
        { value: "ADMIN", label: "admin" },
        { value: "EMPLOYEE", label: "employee" },
      ],
      required: true,
    },
    // Add fields for file uploads with proper size validation
    {
      label: "Profile picture (PDF, JPG, PNG, Max 1 MB)",
      name: "profilePic",
      type: "file",
      required: true,
    },
    {
      label: "Bank Account name",
      name: "bankName",
      type: "text",
      required: true,
    },
    {
      label: "Bank Account number",
      name: "bankAccountNumber",
      type: "text",
      required: true,
    },
    { label: "IFSC code", name: "ifscCode", type: "text", required: true },
    {
      label: "Aadhar Document (PDF, JPG, PNG, Max 1 MB)",
      name: "adharDocument",
      type: "file",
      required: true,
    },
    {
      label: "PAN Document (PDF, JPG, PNG, Max 1 MB)",
      name: "panDocument",
      type: "file",
      required: true,
    },
    {
      label: "10th Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "tenthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "12th Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "twelvethMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "UG Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "ugMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "PG Marksheet (PDF, JPG, PNG, Max 1 MB)",
      name: "pgMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "Last Company salary slip (PDF, JPG, PNG, Max 1 MB)",
      name: "salarySlip",
      type: "file",
      required: true,
    },
    {
      label: "Experience letter (PDF, JPG, PNG, Max 1 MB)",
      name: "expLetter",
      type: "file",
      required: true,
    },
    {
      label: "Resume (PDF, JPG, PNG, Max 1 MB)",
      name: "resume",
      type: "file",
      required: true,
    },
  ];

  useEffect(() => {
    const fetchEmployeeData = async () => {
      if (id) {
        const response = await axios.get(`/api/employees?id=${id}`);
        setInitialData(response.data);
        console.log(response.data);
      }
    };
    fetchEmployeeData();
  }, []);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (id) {
        delete data._id;
      }
      const payload = data;
      const method = "PUT";
      const url = `/api/employees?id=${id}`;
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
        router.push("/employees");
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
        onClick={() => router.back()}
      >
        Back
      </button>

      <AddEdit
        fields={employeeFields}
        initialData={initialData}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};
const EmployeeEditPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EmployeeEditPageContent />
    </Suspense>
  );
};
export default EmployeeEditPage;
