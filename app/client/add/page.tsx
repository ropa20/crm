"use client";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AddEditClient from "@/app/components/addeditClient";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { contacts } from "@/app/utils/validation.utils";
import axios from "axios";

const ClientAddPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [activeAccordion1, setActiveAccordion1] = useState<boolean>(false);
  const [activeAccordion2, setActiveAccordion2] = useState<boolean>(false);
  const [activeAccordion3, setActiveAccordion3] = useState<boolean>(false);
  const [clientId, setClientId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [initialData, setInitialData] = useState(null);
  const [employeeData, setEmployeeData] = useState<any[]>([]);
  const [stateData, setStateData] = useState<any[]>([]);

  const studentReg = [
    {
      label: "Name",
      name: "studentReg.studentName",
      type: "text",
      required: true,
    },
    {
      label: "Email",
      name: "studentReg.studentEmail",
      type: "email",
      required: true,
    },
    {
      label: "Contact Number",
      name: "studentReg.contact",
      type: "text",
      required: true,
    },
    {
      label: "Parent's Number",
      name: "studentReg.parentContact",
      type: "text",
      required: true,
    },
    {
      label: "Registration Number",
      name: "studentReg.regNo",
      type: "text",
      required: true,
    },
    {
      label: "Registration Date",
      name: "studentReg.regDate",
      type: "date",
      required: true,
    },
    {
      label: "Gender",
      name: "studentReg.gender",
      required: true,
      type: "select",
      options: [
        { value: "MALE", label: "Male" },
        { value: "FEMALE", label: "Female" },
      ],
    },
    {
      label: "Country",
      name: "studentReg.country",
      type: "country",
      options: [
        { value: "INDIA", label: "INDIA" },
      ],
      required: true,
    },
    { label: "State", 
      name: "studentReg.state", 
      type: "state",
      options:stateData, 
      required: true },
    {
      label: "District",
      name: "studentReg.district",
      type: "text",
      required: true,
    },
    {
      label: "Complete Address",
      name: "studentReg.address",
      type: "text",
      required: true,
    },
    {
      label: "Registration Office",
      name: "studentReg.regOffice",
      type: "select",
      options: [
        { value: "BIHAR", label: "BIHAR" },
        { value: "DEHRADUN", label: "DEHRADUN" },
      ],
      required: true,
    },
    {
      label: "Country Applying For",
      name: "studentReg.countryApplyingFor",
      type: "select",
      options:[
        { value: "USA", label: "USA" },
        { value: "CANADA", label: "CANADA" },
        { value: "UK", label: "UK" },
        { value: "FINLAND", label: "FINLAND" },
        { value: "MALTA", label: "MALTA" },
        { value: "LUXEMBOURG", label: "LUXEMBOURG" },
        { value: "CHINA", label: "CHINA" },
        { value: "NEPAL", label: "NEPAL" },
        { value: "BANGLADESH", label: "BANGLADESH" },
        { value: "BHUTAN", label: "BHUTAN" },
        { value: "NEW ZEALAND", label: "NEW ZEALAND" },
        { value: "SINGAPORE", label: "SINGAPORE" },
        { value: "SWITZERLAND", label: "SWITZERLAND" },
        { value: "SWEDEN", label: "SWEDEN" },
        { value: "GERMANY", label: "GERMANY" },
        { value: "GEORGIA", label: "GEORGIA" },
        { value: "AUSTRIA", label: "AUSTRIA" },
        { value: "AUSTRALIA", label: "AUSTRALIA" },
        { value: "RUSSIA", label: "RUSSIA" },
        { value: "ITALY", label: "ITALY" }
      ],      
      required: true,
    },
    {
      label: "Course Applying For",
      name: "studentReg.courseApplyingFor",
      type: "text",
      required: true,
    },
    {
      label: "Stream (UG/PG)",
      name: "studentReg.stream",
      required: true,
      type: "select",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
        { value: "PHD", label: "PHD" },
      ],
    },
    {
      label: "Relationship Manager",
      name: "studentReg.rm",
      type: "select",
      options: employeeData,
      required: true,
    },
    {
      label: "Europass Package",
      name: "studentReg.europassPackage",
      type: "package",
      options: [
        { value: "335000", label: "3.35 Lakh" },
        { value: "650000", label: "6.5 Lakh" },
      ],
    },
    {
      label: "Registration Amount",
      name: "studentReg.registration",
      type: "text",
      required: true,
    },
    {
      label: "Total Paid Amount",
      name: "studentReg.paidAmt",
      type: "text",
      required: true,
    },
    {
      label: "First Installment",
      name: "studentReg.firstInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
      required: true,
    },
    {
      label: "Second Installment",
      name: "studentReg.secondInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
      required: true,
    },
    {
      label: "Third Installment",
      name: "studentReg.thirdInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
      required: true,
    },

    // { label: "Balance Amount", name: "studentReg.balanceAmount", type: "text" },
    {
      label: "Block Account",
      name: "studentReg.blockAccount",
      type: "select",
      options: [
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "OPEN", label: "OPEN" },
        { value: "PENDING", label: "PENDING" },
      ],
      required: true,
    },
    {
      label: "Student Agreement",
      name: "studentReg.studentAgreement",
      type: "file",
      required: true,
    },

    {
      label: "Invoice",
      name: "invoice",
      type: "invoice",
    },
  ];
  const academicFields = [
    {
      label: "Adhaar Number",
      name: "academicField.adhaar",
      type: "text",
      required: true,
    },
    {
      label: "PAN Number",
      name: "academicField.pan",
      type: "text",
      required: true,
    },
    {
      label: "Passport Number",
      name: "academicField.passport",
      type: "text",
      required: true,
    },
    {
      label: "D.O.B",
      name: "academicField.dob",
      type: "date",
      required: true,
    },
    {
      label: "10th Percentage",
      name: "academicField.tenthPercent",
      type: "text",
      placeholder: "Percentage",
      required: true,
    },
    {
      label: "12th Percentage",
      name: "academicField.twelfthPercent",
      type: "text",
      placeholder: "Percentage",
      required: true,
    },
    {
      label: "UG Percentage",
      name: "academicField.ugPercent",
      type: "text",
      placeholder: "Percentage",
      required: true,
    },
    {
      label: "PG Percentage",
      name: "academicField.pgPercent",
      type: "text",
      placeholder: "Percentage",
      required: true,
    },
    {
      label: "10th Marksheet",
      name: "academicField.tenthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "10th Admit Card",
      name: "academicField.tenthAdmitCard",
      type: "file",
      required: true,
    },
    {
      label: "10th Migration",
      name: "academicField.tenthMigration",
      type: "file",
      required: true,
    },
    {
      label: "10th Passing Certificate",
      name: "academicField.tenthPassingCertificate",
      type: "file",
      required: true,
    },
    {
      label: "10th Character Certificate",
      name: "academicField.tenthCharacterCertificate",
      type: "file",
      required: true,
    },
    {
      label: "10th Transfer Certificate",
      name: "academicField.tenthTransferCertificate",
      type: "file",
      required: true,
    },

    {
      label: "12th Marksheet",
      name: "academicField.twelfthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "12th Admit Card",
      name: "academicField.twelfthAdmitCard",
      type: "file",
      required: true,
    },
    {
      label: "12th Migration",
      name: "academicField.twelfthMigration",
      type: "file",
      required: true,
    },
    {
      label: "12th Passing Certificate",
      name: "academicField.twelfthPassingCertificate",
      type: "file",
      required: true,
    },
    {
      label: "12th Character Certificate",
      name: "academicField.twelfthCharacterCertificate",
      type: "file",
      required: true,
    },
    {
      label: "12th Transfer Certificate",
      name: "academicField.twelfthTransferCertificate",
      type: "file",
      required: true,
    },
    {
      label: "Passport Size Photo (Size must be < 30 KB)",
      name: "academicField.passportSizePhoto",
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
    {
      label: "Passport",
      name: "docField.passport",
      type: "file",
      required: true,
    },
    {
      label: "TestAS",
      name: "docField.testas",
      type: "testas",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "APS",
      name: "docField.aps",
      type: "aps",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },

    {
      label: "European CV ",
      name: "docField.europeanCV",
      type: "file",
      required: true,
    },
    { label: "LOR", name: "docField.lor", type: "file", required: true },
    { label: "LOM", name: "docField.lom", type: "file", required: true },
    { label: "SOP", name: "docField.sop", type: "file", required: true },
    {
      label: "German Language",
      name: "docField.germanLanguage",
      type: "language",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
      required: true,
    },
    {
      label: "Application for University/College",
      name: "docField.applicationForUniversity",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Conditional Offer Letter ",
      name: "docField.conditionalOfferLetter",
      type: "file",
      required: true,
    },
    {
      label: "Offer Letter",
      name: "docField.offerLetter",
      type: "file",
      required: true,
    },
    {
      label: "Visa Appointment Date",
      name: "docField.visaAppointmentDate",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Visa Interview Preparation",
      name: "docField.visaInterviewPreparation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Visa Interview",
      name: "docField.visaInterview",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Visa Arrives",
      name: "docField.visaArrives",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Ticket",
      name: "docField.ticket",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Accommodation",
      name: "docField.accommodation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Pre-Departure Counselling",
      name: "docField.preDepartureCounselling",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Airport Pickup",
      name: "docField.airportPickup",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "City Registration",
      name: "docField.cityRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "German Bank Account",
      name: "docField.germanBankAccount",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Agreement Cancellation",
      name: "docField.agreementCancellation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
      required: true,
    },
    {
      label: "Release Form ",
      name: "docField.releaseForm",
      type: "file",
      required: true,
    },
    { label: "Other Docs", name: "docField.otherDoc", type: "file" },
  ];
  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/employees");
      const res= await axios.get("/api/states")
      // Transform data into label and value format
      const transformedData = response.data.map((item: any) => ({
        value: item?.basicField.email,
        label: item?.basicField.email,
      }));
    
      setEmployeeData(transformedData);
      setStateData(res?.data)
      console.log(res?.data);
      
      console.log(transformedData);
    } catch (err) {
      setError("Failed to load.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchEmployees();
  }, []);
  // Setup react-hook-form with Yup validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts), // Use the Yup schema
  });
  // API call for personal details using PUT
  const handleBasicFormSubmit = async (data: { [key: string]: any }) => {
    try {
     if (id) {
        delete data._id;
      }
      const payload = data;
      const method = initialData ? "PUT" : "POST"; // Use PUT for edit, POST for add
      const url = initialData
        ? `/api/client?id=${id}`
        : "/api/client";
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const result = await response.json();
        console.log("Client created:", result);
        setClientId(result.clientId);
        console.log("Client ID stored:", result.clientId);
        alert("Student details added successfully");
        setActiveAccordion1(false);
      } else {
        console.log("Failed to create Client");
      }
    } catch (error) {
      console.error("Error creating Client:", error);
    }
  };
  // API call for bank details using PUT
  const handleAcademicFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id
    try {
      const url = id
      ? `/api/client?id=${id}`
      : `/api/client?id=${clientId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        alert("Academic details updated successfully");
        setActiveAccordion2(false);
      } else {
        console.log("Failed to update Academic details");
      }
    } catch (error) {
      console.error("Error updating bank form:", error);
    }
  };
  // API call for document details using PUT
  const handleDocFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id
    try {
      const url = id
      ? `/api/client?id=${id}`
      : `/api/client?id=${clientId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        alert("Documents form updated successfully");
        setActiveAccordion3(false);
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
    }
  };
  useEffect(() => {
    const fetchClientData = async () => {
      if (id) {
        const response = await axios.get(`/api/client?id=${id}`);
        setInitialData(response?.data)
        reset(response.data); // Reset form with initial data
      }
    };
    fetchClientData();
  }, [id, activeAccordion1,activeAccordion2, activeAccordion3, reset]);

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>

      {/* Accordion 1: Personal Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion1(true)}
        >
          <span>1. Student Info</span>
          <span>{activeAccordion1  ? "▲" : "▼"}</span>
        </button>
        {activeAccordion1 && (
          <div className="p-4">
            <AddEditClient
              fields={studentReg}
              onSubmit={handleBasicFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 2: Bank Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion2(true)}
        >
          <span>2. Academic Info</span>
          <span>{activeAccordion2  ? "▲" : "▼"}</span>
        </button>
        {activeAccordion2 && (
          <div className="p-4">
            <AddEditClient
              fields={academicFields}
              onSubmit={handleAcademicFormSubmit}
              initialData={initialData}
              //@ts-ignore
              academic={true}
            />
          </div>
        )}
      </div>

      {/* Accordion 3: Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion3(true)}
        >
          <span>3. Admission Process Documents</span>
          <span>{activeAccordion3 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion3 && (
          <div className="p-4">
            <AddEditClient
              fields={docFields}
              onSubmit={handleDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>
    </div>
  );
};


const ClientPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ClientAddPage />
    </Suspense>
  );
};

export default ClientPage;