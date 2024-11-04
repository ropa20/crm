"use client";
import AddEdit from "@/app/components/addedit";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import AddEditClient from "@/app/components/addeditClient";

const ClientAddPage = () => {
  const router = useRouter();
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);

  const studentReg = [
    {
      label: "Name",
      name: "studentName",
      type: "text",
      required: true,
    },
    {
      label: "Email",
      name: "studentEmail",
      type: "email",
      required: true,
    },
    {
      label: "Contact Number",
      name: "contact",
      type: "text",
      required: true,
    },
    {
      label: "Registration Number",
      name: "regNo",
      type: "text",
      required: true,
    },
    {
      label: "Gender",
      name: "gender",
      required: true,
      type: "select",
      options: [
        { value: "MALE", label: "Male" },
        { value: "FEMALE", label: "Female" },
      ],
    },
    { label: "District", name: "district", type: "text", required: true },
    { label: "State", name: "state", type: "text", required: true },
    { label: "Country", name: "country", type: "text", required: true },
    {
      label: "Complete Address",
      name: "address",
      type: "text",
      required: true,
    },
    {
      label: "Country Applying For",
      name: "countryApplyingFor",
      type: "select",
      options: [
        { value: "GERMANY", label: "Germany" },
        { value: "UK", label: "UK" },
        { value: "USA", label: "USA" },
        // Add more countries as needed
      ],
      required: true,
    },
    {
      label: "Course Applying For",
      name: "courseApplyingFor",
      type: "text",
      required: true,
    },
    {
      label: "Stream (UG/PG)",
      name: "stream",
      required: true,
      type: "select",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
      ],
    },
    {
      label: "Relationship Manager",
      name: "rm",
      type: "text",
      required: true,
    },
    {
      label: "Europass Package",
      name: "europassPackage",
      type: "select",
      options: [
        { value: "3.35 Lakh", label: "3.35 Lakh" },
        { value: "6.5 Lakh", label: "6.5 Lakh" },
      ],
      required: true,
    },
    {
      label: "Registration",
      name: "registration",
      type: "text",
      required: true,
    },
    {
      label: "First Installment",
      name: "firstInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
      required: true,
    },
    {
      label: "Second Installment",
      name: "secondInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
      required: true,
    },
    {
      label: "Third Installment",
      name: "thirdInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
      required: true,
    },

    { label: "Balance Amount", name: "balanceAmount", type: "text" },
    {
      label: "Block Account",
      name: "blockAccount",
      type: "select",
      options: [
        { value: "BLOCK", label: "BLOCK" },
        { value: "OPEN", label: "OPEN" },
      ],
      required: true,
    },
  ];
  const academicFields = [
    {
      label: "Adhaar Number",
      name: "adhaar",
      type: "text",
      required: true,
    },
    {
      label: "PAN Number",
      name: "pan",
      type: "text",
      required: true,
    },
    {
      label: "Passport Number",
      name: "passport",
      type: "text",
      required: true,
    },
    {
      label: "10th Marksheet",
      name: "tenthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "10th Admit Card",
      name: "tenthAdmitCard",
      type: "file",
      required: true,
    },
    {
      label: "10th Migration",
      name: "tenthMigration",
      type: "file",
      required: true,
    },
    {
      label: "10th Passing Certificate",
      name: "tenthPassingCertificate",
      type: "file",
      required: true,
    },
    {
      label: "10th Character Certificate",
      name: "tenthCharacterCertificate",
      type: "file",
      required: true,
    },
    {
      label: "10th Transfer Certificate",
      name: "tenthTransferCertificate",
      type: "file",
      required: true,
    },

    {
      label: "12th Marksheet",
      name: "twelfthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "12th Admit Card",
      name: "twelfthAdmitCard",
      type: "file",
      required: true,
    },
    {
      label: "12th Migration",
      name: "twelfthMigration",
      type: "file",
      required: true,
    },
    {
      label: "12th Passing Certificate",
      name: "twelfthPassingCertificate",
      type: "file",
      required: true,
    },
    {
      label: "12th Character Certificate",
      name: "twelfthCharacterCertificate",
      type: "file",
      required: true,
    },
    {
      label: "12th Transfer Certificate",
      name: "twelfthTransferCertificate",
      type: "file",
      required: true,
    },
    {
      label: "Passport Size Photo",
      name: "passportSizePhoto",
      type: "file",
      required: true,
    },
    // {
    //   label: "UG all semesters marksheet PDF",
    //   name: "ugPdf",
    //   type: "file",
    //   required: true,
    // },
    // {
    //   label: "PG all semesters marksheet PDF",
    //   name: "pgPdf",
    //   type: "file",
    //   required: true,
    // },
  ];
  const docFields = [
    { label: "LOM", name: "lom", type: "file", required: true },
    { label: "SOP", name: "sop", type: "file", required: true },
    {
      label: "TestAS",
      name: "testas",
      type: "select",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
      required: true,
    },
    // {
    //   label: "TestAS Registration",
    //   name: "testasRegistration",
    //   type: "select",
    //   options: [
    //     { value: "PENDING", label: "PENDING" },
    //     { value: "NOT REQUIRED", label: "NOT REQUIRED" },
    //     { value: "DONE", label: "DONE" },
    //   ],
    //   required: true,
    // },
    // {
    //   label: "TestAS Admit Card",
    //   name: "testasAdmitCard",
    //   type: "select",
    //   options: [
    //     { value: "NOT REQUIRED", label: "NOT REQUIRED" },
    //     { value: "SENT", label: "SENT" },
    //     { value: "NOT YET", label: "NOT YET" },
    //   ],
    //   required: true,
    // },
    // {
    //   label: "TestAS Certificate",
    //   name: "testasCertificate",
    //   type: "select",
    //   options: [
    //     { value: "WAITING", label: "WAITING" },
    //     { value: "RECEIVED", label: "RECEIVED" },
    //     { value: "NOT REQUIRED", label: "NOT REQUIRED" },
    //   ],
    //   required: true,
    // },
    {
      label: "APS Document",
      name: "apsDocument",
      type: "file",
      required: true,
    },
    {
      label: "Student Authorization Letter",
      name: "studentAuthorisationLetter",
      type: "file",
      required: true,
    },
    { label: "APS", name: "aps", type: "file", required: true },
    {
      label: "Conditional Offer Letter",
      name: "conditionalOfferLetter",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Offer Letter",
      name: "offerLetter",
      type: "file",
      required: true,
    },
    {
      label: "Visa Appointment Date",
      name: "visaAppointmentDate",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Visa Interview Preparation",
      name: "visaInterviewPreparation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Visa Interview",
      name: "visaInterview",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Visa Arrives",
      name: "visaArrives",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Accommodation Ticket",
      name: "accommodationTicket",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Pre-Departure Counselling",
      name: "preDepartureCounselling",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Airport Pickup",
      name: "airportPickup",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "City Registration",
      name: "cityRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "German Bank Account",
      name: "germanBankAccount",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Agreement Cancellation",
      name: "agreementCancellation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Release Form",
      name: "releaseForm",
      type: "select",
      options: [
        { value: "YES", label: "YES" },
        { value: "NO", label: "NO" },
      ],
      required: true,
    },
  ];

  // API call for personal details using PUT
  const handleBasicFormSubmit = async (data: { [key: string]: any }) => {
    console.log("student");

    try {
      const response = await fetch("/api/client", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Client created:", result);
        setEmployeeId(result.clientId);
        console.log("Client ID stored:", result.clientId);
        alert("Student details added successfully");
        setActiveAccordion(null);
      } else {
        console.log("Failed to create Client");
      }
    } catch (error) {
      console.error("Error creating Client:", error);
    }
  };

  // API call for bank details using PUT
  const handleAcademicFormSubmit = async (data: { [key: string]: any }) => {
    data.id = employeeId;
    try {
      const response = await fetch("/api/client", {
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
      const response = await fetch("/api/client", {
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
          <span>1. Student Info</span>
          <span>{activeAccordion === 1 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 1 && (
          <div className="p-4">
            <AddEditClient
              fields={studentReg}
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
          <span>2. Academic Info</span>
          <span>{activeAccordion === 2 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 2 && (
          <div className="p-4">
            <AddEditClient
              fields={academicFields}
              onSubmit={handleAcademicFormSubmit}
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
            <AddEditClient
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

export default ClientAddPage;
