"use client";
import AddEdit from "@/app/components/addedit";
import React, { useState } from "react";
import { useRouter } from "next/navigation";

const ClientAddPageContent = () => {
  const router = useRouter();
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);

  const studentReg = [
    {
      label: "Student Name",
      name: "studentName",
      type: "text",
      required: true,
    },
    {
      label: "Counselling Form",
      name: "counsellingForm",
      type: "file",
      required: true,
    },
    { label: "Reg No", name: "regNo", type: "text", required: true },
    {
      label: "Agreement Copy",
      name: "agreementCopy",
      type: "file",
      required: true,
    },
    {
      label: "Europass Package",
      name: "europassPackage",
      type: "select",
      options: [
        { value: "Platinum", label: "Platinum" },
        { value: "Gold", label: "Gold" },
        { value: "Silver", label: "Silver" },
      ],
      required: true,
    },
    { label: "RM", name: "rm", type: "text", required: true },
    { label: "First Installment", name: "firstInstallment", type: "checkbox" },
    { label: "Contact", name: "contact", type: "text", required: true },
    {
      label: "Higher Study",
      name: "higherStudy",
      type: "text",
      required: true,
    },
    {
      label: "Apply For",
      name: "applyFor",
      type: "select",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
      ],
      required: true,
    },
    {
      label: "Preferred Course",
      name: "preferredCourse",
      type: "text",
      required: true,
    },
    {
      label: "Country",
      name: "country",
      type: "select",
      options: [
        { value: "Germany", label: "Germany" },
        { value: "UK", label: "UK" },
        { value: "USA", label: "USA" },
        // Add more countries as needed
      ],
      required: true,
    },
    {
      label: "Academic Docs",
      name: "academicDocs",
      type: "file",
      required: true,
    },
    {
      label: "Applying For",
      name: "applyingFor",
      type: "text",
      required: true,
    },
    { label: "Passport", name: "passport", type: "file", required: true },
    { label: "CV", name: "cv", type: "file", required: true },
    { label: "LOR", name: "lor", type: "file", required: true },
  ];
  const inProcess = [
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
    {
      label: "TestAS Registration",
      name: "testasRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "TestAS Admit Card",
      name: "testasAdmitCard",
      type: "select",
      options: [
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "SENT", label: "SENT" },
        { value: "NOT YET", label: "NOT YET" },
      ],
      required: true,
    },
    {
      label: "TestAS Certificate",
      name: "testasCertificate",
      type: "select",
      options: [
        { value: "WAITING", label: "WAITING" },
        { value: "RECEIVED", label: "RECEIVED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
      required: true,
    },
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
      label: "Second Installment",
      name: "secondInstallment",
      type: "checkbox",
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
    { label: "Block Account", name: "blockAccount", type: "checkbox" },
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
    { label: "Third Installment", name: "thirdInstallment", type: "checkbox" },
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
    { label: "Release Form", name: "releaseForm", type: "checkbox" },
  ];

  const handleClientFormSubmit = async (data: { [key: string]: any }) => {
    try {
      const response = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        const result = await response.json();
        console.log("Client created:", result);
        setClientId(result.clientId);
      } else {
        console.log("Failed to create client");
      }
    } catch (error) {
      console.error("Error creating client:", error);
    }
  };

  const handleProcessFormSubmit = async (data: { [key: string]: any }) => {
    data.id = clientId;
    try {
      const response = await fetch("/api/clients", {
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
        Back to Contacts
      </button>
      {/* Accordion 1: Client Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => toggleAccordion(1)}
        >
          <span>1. Student Registration</span>
          <span>{activeAccordion === 1 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 1 && (
          <div className="p-4">
            <AddEdit
              fields={studentReg}
              onSubmit={handleClientFormSubmit}
              initialData={null}
            />
          </div>
        )}
      </div>

      {/* Accordion 2: Billing Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => toggleAccordion(2)}
        >
          <span>2. Process</span>
          <span>{activeAccordion === 2 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 2 && (
          <div className="p-4">
            <AddEdit
              fields={inProcess}
              onSubmit={handleProcessFormSubmit}
              initialData={null}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientAddPageContent;
