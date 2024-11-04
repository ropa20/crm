"use client";
import AddEdit from "@/app/components/addedit";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {contacts} from "@/app/utils/validation.utils";
import {useForm} from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import axios from "axios";

const EmployeeAddPage = () => {
  const router = useRouter();
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const basicFields = [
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
      required: true ,
    },
    {
      label: "Mobile", 
      name: "phoneNumber", 
      type: "text", 
      placeholder: "Mobile", 
      required: true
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
      type: "text",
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
    {
      label: "Profile picture (PDF, JPG, PNG, Max 1 MB)",
      name: "profilePic",
      type: "file",
      required: true,
    },
  ];

  const bankFields = [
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
  ];

  const docFields = [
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
  const fetchContactData = async () => {
    if (employeeId) {
      const response = await axios.get(`/api/emplooyees?id=${employeeId}`);
      setInitialData(response.data);
      reset(response.data); // Reset form with initial data
    }
  };
  fetchContactData();
}, [employeeId, reset]);
  // API call for personal details using PUT
  const handleBasicFormSubmit = async (data: { [key: string]: any }) => {
    try {
      const response = await fetch("/api/employees", {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Employee created:", result);
        setEmployeeId(result.employeeId);
        console.log("Employee ID stored:", result.employeeId);
      } else {
        console.log("Failed to create employee");
      }
    } catch (error) {
      console.error("Error creating employee:", error);
    }
  };

  // API call for bank details using PUT
  const handleBankFormSubmit = async (data: { [key: string]: any }) => {
    data.id = employeeId;
    try {
      const response = await fetch("/api/employees", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        console.log("Bank form updated successfully");
      } else {
        console.log("Failed to update bank form");
      }
    } catch (error) {
      console.error("Error updating bank form:", error);
    }
  };

  // API call for document details using PUT
  const handleDocFormSubmit = async (data: { [key: string]: any }) => {
    data.id = employeeId;
    try {
      const response = await fetch("/api/employees", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        console.log("Documents form updated successfully");
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
    }
  };

  const toggleAccordion = (index: number) => {
    setActiveAccordion(activeAccordion === index ? null : index);
  };

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4"
        onClick={() => router.back()}
      >
        Back
      </button>

      {/* Accordion 1: Personal Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => toggleAccordion(1)}
        >
          <span>1. Personal Details</span>
          <span>{activeAccordion === 1 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 1 && (
          <div className="p-4">
            <AddEdit
              fields={basicFields}
              onSubmit={handleBasicFormSubmit}
              initialData={null}
            />
          </div>
        )}
      </div>

      {/* Accordion 2: Bank Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => toggleAccordion(2)}
        >
          <span>2. Bank Details</span>
          <span>{activeAccordion === 2 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 2 && (
          <div className="p-4">
            <AddEdit
              fields={bankFields}
              onSubmit={handleBankFormSubmit}
              initialData={null}
            />
          </div>
        )}
      </div>

      {/* Accordion 3: Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => toggleAccordion(3)}
        >
          <span>3. Documents</span>
          <span>{activeAccordion === 3 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 3 && (
          <div className="p-4">
            <AddEdit
              fields={docFields}
              onSubmit={handleDocFormSubmit}
              initialData={null}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeAddPage;
function setInitialData(data: any) {
  throw new Error("Function not implemented.");
}

