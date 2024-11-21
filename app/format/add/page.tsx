"use client";
import AddEdit from "@/app/components/addedit";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { contacts } from "@/app/utils/validation.utils";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import axios from "axios";

const FormatAddPage = () => {
  const router = useRouter();
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  const [formatId, setFormatId] = useState<string | null>(null);

  const companyFields = [
    {
      label: "Company Contract Drive Link",
      name: "contractLink",
      type: "text",
      placeholder: "Drive link for Company Contract",
      required: true,
    },
    {
      label: "Company Contract Format",
      name: "contractFile",
      type: "file",
      placeholder: "Upload Company Contract Format",
      required: true,
    },
    {
      label: "Officer Letter Drive Link",
      name: "offerLetterLink",
      type: "text",
      placeholder: "Drive link for Officer Letter",
      required: true,
    },
    {
      label: "Company Officer Letter",
      name: "offerLetterFile",
      type: "file",
      placeholder: "Upload Company Officer Letter",
      required: true,
    },
    {
      label: "Experience Letter Drive Link",
      name: "experienceLetterLink",
      type: "text",
      placeholder: "Drive link for Experience Letter",
      required: true,
    },
    {
      label: "Company Experience Letter",
      name: "experienceLetterFile",
      type: "file",
      placeholder: "Upload Company Experience Letter",
      required: true,
    },
    {
      label: "Relieving Letter Drive Link",
      name: "relievingLetterLink",
      type: "text",
      placeholder: "Drive link for Relieving Letter",
      required: true,
    },
    {
      label: "Company Relieving Letter",
      name: "relievingLetterFile",
      type: "file",
      placeholder: "Upload Company Relieving Letter",
      required: true,
    },
    {
      label: "Invoice Drive Link",
      name: "invoiceLink",
      type: "text",
      placeholder: "Drive link for Invoice",
      required: true,
    },
    {
      label: "Company Invoice",
      name: "invoiceFile",
      type: "file",
      placeholder: "Upload Company Invoice",
      required: true,
    },
    {
      label: "Internship Certificate Drive Link",
      name: "internshipCertificateLink",
      type: "text",
      placeholder: "Drive link for Internship Certificate",
      required: true,
    },
    {
      label: "Company Internship Certificate",
      name: "internshipCertificateFile",
      type: "file",
      placeholder: "Upload Company Internship Certificate",
      required: true,
    },
    {
      label: "Letter Head Drive Link",
      name: "letterHeadLink",
      type: "text",
      placeholder: "Drive link for Letter Head",
      required: true,
    },
    {
      label: "Company Letter Head",
      name: "letterHeadFile",
      type: "file",
      placeholder: "Upload Company Letter Head",
      required: true,
    },
    {
      label: "ID Card Drive Link",
      name: "idCardLink",
      type: "text",
      placeholder: "Drive link for ID Card",
      required: true,
    },
    {
      label: "Company ID Card",
      name: "idCardFile",
      type: "file",
      placeholder: "Upload Company ID Card",
      required: true,
    },
    {
      label: "Salary Slip Drive Link",
      name: "salarySlipLink",
      type: "text",
      placeholder: "Drive link for Salary Slip",
      required: true,
    },
    {
      label: "Company Salary Slip",
      name: "salarySlipFile",
      type: "file",
      placeholder: "Upload Company Salary Slip",
      required: true,
    },
    {
      label: "Terms and Conditions Drive Link",
      name: "termsAndConditionsLink",
      type: "text",
      placeholder: "Drive link for Terms and Conditions",
      required: true,
    },
    {
      label: "Company Terms and Conditions",
      name: "termsAndConditionsFile",
      type: "file",
      placeholder: "Upload Company Terms and Conditions",
      required: true,
    },
    {
      label: "Refund Policy Drive Link",
      name: "refundPolicyLink",
      type: "text",
      placeholder: "Drive link for Refund Policy",
      required: true,
    },
    {
      label: "Company Refund Policy",
      name: "refundPolicyFile",
      type: "file",
      placeholder: "Upload Company Refund Policy",
      required: true,
    },
    {
      label: "Policy or Guidelines Drive Link",
      name: "policyGuidelinesLink",
      type: "text",
      placeholder: "Drive link for Policy or Guidelines",
      required: true,
    },
    {
      label: "Company Policy or Guidelines",
      name: "policyGuidelinesFile",
      type: "file",
      placeholder: "Upload Company Policy or Guidelines",
      required: true,
    },
  ];

  const additionalFields = [
    {
      label: "MOU Format for B2B Drive Link",
      name: "mouFormatLink",
      type: "text",
      placeholder: "Drive link for MOU Format for B2B",
      required: true,
    },
    {
      label: "MOU Format for B2B",
      name: "mouFormatFile",
      type: "file",
      placeholder: "Upload MOU Format for B2B",
      required: true,
    },
    {
      label: "Brochures Drive Link",
      name: "brochuresLink",
      type: "text",
      placeholder: "Drive link for Brochures",
      required: true,
    },
    {
      label: "Company Brochures",
      name: "brochuresFile",
      type: "file",
      placeholder: "Upload Company Brochures",
      required: true,
    },
    {
      label: "Package Drive Link",
      name: "packageLink",
      type: "text",
      placeholder: "Drive link for Package",
      required: true,
    },
    {
      label: "Company Package",
      name: "packageFile",
      type: "file",
      placeholder: "Upload Company Package",
      required: true,
    },
    {
      label: "Admission Process Drive Link",
      name: "admissionProcessLink",
      type: "text",
      placeholder: "Drive link for Admission Process",
      required: true,
    },
    {
      label: "Company Admission Process",
      name: "admissionProcessFile",
      type: "file",
      placeholder: "Upload Company Admission Process",
      required: true,
    },
    {
      label: "Booklet Drive Link",
      name: "bookletLink",
      type: "text",
      placeholder: "Drive link for Booklet",
      required: true,
    },
    {
      label: "Company Booklet",
      name: "bookletFile",
      type: "file",
      placeholder: "Upload Company Booklet",
      required: true,
    },
    {
      label: "Marketing Documents Drive Link",
      name: "marketingDocumentsLink",
      type: "text",
      placeholder: "Drive link for Marketing Documents",
      required: true,
    },
    {
      label: "Company Marketing Documents",
      name: "marketingDocumentsFile",
      type: "file",
      placeholder: "Upload Company Marketing Documents",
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
    const fetchFormatData = async () => {
      if (formatId) {
        const response = await axios.get(`/api/format?id=${formatId}`);

        reset(response.data); // Reset form with initial data
      }
    };
    fetchFormatData();
  }, [formatId, reset]);

  // API call for personal details using POST
  const handleBasicFormSubmit = async (data: { [key: string]: any }) => {
    console.log("student");

    try {
      const response = await fetch("/api/format", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Format created:", result);
        setFormatId(result.formatId);
        console.log("Format ID stored:", result.formatId);
        alert("Format details added successfully");
        setActiveAccordion(null);
      } else {
        console.log("Failed to create Format");
      }
    } catch (error) {
      console.error("Error creating Format:", error);
    }
  };

  // API call for bank details using PUT
  const handleBankFormSubmit = async (data: { [key: string]: any }) => {
    data.id = formatId;
    try {
      const response = await fetch("/api/format", {
        method: formatId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        console.log("Bank form updated successfully");
        alert("Bank form updated successfully");
        setActiveAccordion(null);
      } else {
        console.log("Failed to update bank form");
      }
    } catch (error) {
      console.error("Error updating bank form:", error);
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
          <span>1. Comapny Details 1/2</span>
          <span>{activeAccordion === 1 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 1 && (
          <div className="p-4">
            <AddEdit
              fields={companyFields}
              onSubmit={handleBasicFormSubmit}
              initialData={null}
              grid="2"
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
          <span>2. Company Details 2/2</span>
          <span>{activeAccordion === 2 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion === 2 && (
          <div className="p-4">
            <AddEdit
              fields={additionalFields}
              onSubmit={handleBankFormSubmit}
              initialData={null}
              grid="2"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default FormatAddPage;
