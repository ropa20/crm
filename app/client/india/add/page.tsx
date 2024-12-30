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
  const [activeAccordion4, setActiveAccordion4] = useState<boolean>(false);
  const [activeAccordion5, setActiveAccordion5] = useState<boolean>(false);
  const [activeAccordion6, setActiveAccordion6] = useState<boolean>(false);
  const [activeAccordion7, setActiveAccordion7] = useState<boolean>(false);
  const [activeAccordion8, setActiveAccordion8] = useState<boolean>(false);
  const [viewFields, setViewFields] = useState<boolean>(false);

  const [clientId, setClientId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [initialData, setInitialData] = useState(null);
  const [employeeData, setEmployeeData] = useState<any[]>([]);
  const [stateData, setStateData] = useState<any[]>([]);
  const [cityData, setCityData] = useState<any[]>([]);

  const studentInfo = [
    { label: "Name", name: "studentReg.studentName", type: "text", required: true },
    { label: "Email", name: "studentReg.studentEmail", type: "email", required: true },
    { label: "Contact Number", name: "studentReg.contact", type: "text", required: true },
    { label: "Parent's Number", name: "studentReg.parentContact", type: "text", required: true },
    {
      label: "D.O.B",
      name: "studentReg.dob",
      type: "date",
    },
    { label: "Registration Number", name: "studentReg.regNo", type: "text", required: true },
    { label: "Registration Date", name: "studentReg.regDate", type: "date", required: true },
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
    { label: "Gender", name: "studentReg.gender", type: "select", required: true, options: [
        { value: "MALE", label: "Male" },
        { value: "FEMALE", label: "Female" }
      ]
    },
    { label: "Degree Applying for (UG/PG/PHD)", name: "studentReg.stream", type: "select", required: true, options: [
      { value: "UG", label: "UG" },
      { value: "PG", label: "PG" },
      { value: "PHD", label: "PHD" },
    ], },
    { label: "Country Applying For", name: "studentReg.countryApplyingFor", type: "country", required: true,  options:[
      { value: "INDIA", label: "INDIA" },
    ],},
    { label: "State Applying For", name: "studentReg.stateApplyingFor", type: "state", options: stateData, required: true },
    { label: "City Applying For", name: "studentReg.cityApplyingFor", type: "city", options: cityData, required: true },
    { label: "College Applying For", name: "studentReg.collegeApplyingFor", type: "text", required: true },  
    { label: "Course Applying For", name: "studentReg.courseApplyingFor", type: "course", required: true,
      options:[
        { label: "B.TECH", value: "B_TECH" },
        { label: "MBA", value: "MBA" },
        { label: "M.TECH", value: "M_TECH" },
        { label: "MBBS", value: "MBBS" },
        { label: "B.COM", value: "B_COM" },
        { label: "B.SC", value: "B_SC" },
        { label: "B.SC (NURSING)", value: "B_SC_NURSING" },
        { label: "BA", value: "BA" },
        { label: "BBA", value: "BBA" },
        { label: "BCA", value: "BCA" },
        { label: "B.ARCH", value: "B_ARCH" },
        { label: "B.ED", value: "B_ED" },
        { label: "B.PHARM", value: "B_PHARM" },
        { label: "B.SC (AGRICULTURE)", value: "B_SC_AGRICULTURE" },
        { label: "BAMS", value: "BAMS" },
        { label: "LLB", value: "LLB" },
        { label: "LLM", value: "LLM" },
        { label: "M.PHARM", value: "M_PHARM" },
        { label: "M.SC", value: "M_SC" },
        { label: "MCA", value: "MCA" },
        { label: "BACHELOR OF PHYSIOTHERAPY", value: "BACHELOR_OF_PHYSIOTHERAPY" },
        { label: "B.DES", value: "B_DES" },
        { label: "M.PLANNING", value: "M_PLANNING" },
        { label: "B.PLANNING", value: "B_PLANNING" },
        { label: "AGRICULTURE", value: "AGRICULTURE" },
        { label: "ARTS", value: "ARTS" },
        { label: "COMMERCE", value: "COMMERCE" },
        { label: "COMPUTER APPLICATIONS", value: "COMPUTER_APPLICATIONS" },
        { label: "DESIGN", value: "DESIGN" },
        { label: "ENGINEERING", value: "ENGINEERING" },
        { label: "LAW", value: "LAW" },
        { label: "MANAGEMENT", value: "MANAGEMENT" },
        { label: "MEDICAL", value: "MEDICAL" },
        { label: "PARAMEDICAL", value: "PARAMEDICAL" },
        { label: "PHARMACY", value: "PHARMACY" },
        { label: "SCIENCE", value: "SCIENCE" },
        { label: "ARCHITECTURE", value: "ARCHITECTURE" },
        { label: "AVIATION", value: "AVIATION" },
        { label: "DENTAL", value: "DENTAL" },
        { label: "EDUCATION", value: "EDUCATION" },
        { label: "HOTEL MANAGEMENT", value: "HOTEL_MANAGEMENT" },
        { label: "MASS COMMUNICATIONS", value: "MASS_COMMUNICATIONS" },
        { label: "VETERINARY SCIENCES", value: "VETERINARY_SCIENCES" },
        { label: "ANIMATION", value: "ANIMATION" }
    ]    
     },
     { label: "Stream Applying For", name: "studentReg.streamApplyingFor", type: "text", required: true },
     {
        label: "Session",
        name: "studentReg.session",
        type: "session",
        options:[
            { value: "2023-2024", label: "2023-2024" },
            { value: "2024-2025", label: "2024-2025" },
            { value: "2025-2026", label: "2025-2026" },
            { value: "2026-2027", label: "2026-2027" },
            { value: "2027-2028", label: "2027-2028" },
            { value: "2028-2029", label: "2028-2029" },
            { value: "2029-2030", label: "2029-2030" },
            { value: "2030-2031", label: "2030-2031" }
        ],
        required: true,
      },
      {
        label: "Entrance Exam",
        name: "studentReg.entrance",
        type: "text",
        required: true
        },
    {
      label: "Relationship Manager",
      name: "studentReg.rm",
      type: "select",
      options: employeeData,
      required: true,
    },
   
        {
            label: "Entrance Exam pdf",
            name: "studentReg.entranceFile",
            type: "file",
            required: true
        },
    {
      label: "Passport Size Photo (Photo size must be < 30KB)",
      name: "academicField.passportSizePhoto",
      type: "file",
      required: true
      },
      {
        label: "Student Agreement",
        name: "studentReg.studentAgreement",
        type: "file",
        required: true,
      },
  ];
  const personalDetails = [
    { label: "Country", name: "studentReg.country", type: "country", required: true, options: [{ value: "INDIA", label: "INDIA" }] },
    { label: "State", name: "studentReg.state", type: "state", options: stateData, required: true },
    { label: "District", name: "studentReg.district", type: "text", required: true },
    { label: "Complete Address", name: "studentReg.address", type: "text", required: true },
    {
      label: "Adhaar Number",
      name: "academicField.adhaar",
      type: "text",
      },
      {
      label: "PAN Number",
      name: "academicField.pan",
      type: "text",
      },
      {
        label: "Adhaar Card",
        name: "academicField.adhaarFile",
        type: "file",
        },
        {
        label: "PAN Card",
        name: "academicField.panFile",
        type: "file",
       },
      {
      label: "Passport Number",
      name: "academicField.passport",
      type: "text",
      },
  ];
  const tenthDetailsDocuments = [
    { label: "10th Percentage", name: "academicField.tenthPercent", type: "text", placeholder: "Percentage", required: true },
    { label: "10th Marksheet", name: "academicField.tenthMarksheet", type: "file", required: true },
    { label: "10th Admit Card", name: "academicField.tenthAdmitCard", type: "file", required: true },
    { label: "10th Migration", name: "academicField.tenthMigration", type: "file", required: true },
    { label: "10th Passing Certificate", name: "academicField.tenthPassingCertificate", type: "file", required: true },
    { label: "10th Character Certificate", name: "academicField.tenthCharacterCertificate", type: "file", required: true },
    { label: "10th Transfer Certificate", name: "academicField.tenthTransferCertificate", type: "file", required: true },
  ];
  const twelfthDetailsDocuments = [
    { label: "12th Percentage", name: "academicField.twelfthPercent", type: "text", placeholder: "Percentage", required: true },
    { label: "12th Marksheet", name: "academicField.twelfthMarksheet", type: "file", required: true },
    { label: "12th Admit Card", name: "academicField.twelfthAdmitCard", type: "file", required: true },
    { label: "12th Migration", name: "academicField.twelfthMigration", type: "file", required: true },
    { label: "12th Passing Certificate", name: "academicField.twelfthPassingCertificate", type: "file", required: true },
    { label: "12th Character Certificate", name: "academicField.twelfthCharacterCertificate", type: "file", required: true },
    { label: "12th Transfer Certificate", name: "academicField.twelfthTransferCertificate", type: "file", required: true },
  ];
  const ugPgDetailsDocuments = [
    { label: "UG Percentage", name: "academicField.ugPercent", type: "text", placeholder: "Percentage" },
    { label: "PG Percentage", name: "academicField.pgPercent", type: "text", placeholder: "Percentage"},
  ];
  const invoices=[
   {
      label: "Invoice",
      name: "invoice",
      type: "invoice",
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
    },
    {
      label: "Total Paid Amount",
      name: "studentReg.paidAmt",
      type: "text",
    },
    {
      label: "First Installment",
      name: "studentReg.firstInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
    },
    {
      label: "Second Installment",
      name: "studentReg.secondInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
    },
    {
      label: "Third Installment",
      name: "studentReg.thirdInstallment",
      type: "select",
      options: [
        { value: "PAID", label: "PAID" },
        { value: "NOT PAID", label: "NOT PAID" },
      ],
    },
  ];
  const otherDocuments = [
    { label: "Other Docs", name: "docField.otherDoc", type: "file" },
  ];
  const expDocuments = [
    { label: "Experience letter", name: "docField.expLetter", type: "file" },
  ];
                    
  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/employees");
      const res= await axios.get("/api/states")
      const resCity= await axios.get("/api/cities")

      // Transform data into label and value format
      const transformedData = response.data.map((item: any) => ({
        value: item?.basicField.email,
        label: item?.basicField.email,
      }));
      setEmployeeData(transformedData);
      setStateData(res?.data)   
      setCityData(resCity?.data?.states)  
console.log(resCity);

      console.log(transformedData);
    } catch (err) {
      setError("Failed to load.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchEmployees();
  },[]);
  // Setup react-hook-form with Yup validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts), // Use the Yup schema
  });
  // API call for student details using PUT
  const handleBasicFormIdCreationSubmit = async (data: { [key: string]: any }) => {
    try {
     if (id || clientId) {
        delete data._id;
      }
      data.clientType="INDIA";
      data.studentReg.countryApplyingFor="INDIA";
      const payload = data;
      const method = initialData ? "PUT" : "POST"; // Use PUT for edit, POST for add
      const payloadId= clientId? clientId : id;
      const url = initialData
        ? `/api/client?id=${payloadId}`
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
        setClientId(result.clientId);
        alert("Student details added successfully");
        setActiveAccordion1(false);
        setActiveAccordion2(false)
        setViewFields(true)
      } else {
        alert("Failed to submit Client data");
      }
    } catch (error) {
      console.error("Error creating Client:", error);
    }
  };
    // API call for personal details using PUT
  const handleBasicPersonalFormSubmit = async (data: { [key: string]: any }) => {
    const refreshClientId = data._id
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
          alert("Personal details updated successfully");
          setActiveAccordion2(false);
          setClientId(refreshClientId)

        } else {
          alert("Failed to update Personal details");
        }
      } catch (error) {
        console.error("Error updating Personal Details form:", error);
      }
  };
  // API call for bank details using PUT
  const handleAcademicFormSubmit = async (data: { [key: string]: any }) => {
    const refreshClientId = data._id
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
        setActiveAccordion3(false);
        setActiveAccordion4(false);
        setActiveAccordion5(false);
        setClientId(refreshClientId)
      } else {
        console.log("Failed to update Academic details");
      }
    } catch (error) {
      console.error("Error updating bank form:", error);
    }
  };
  // API call for document details using PUT
  const handleDocFormSubmit = async (data: { [key: string]: any }) => {
    const refreshClientId = data._id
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
        setActiveAccordion6(false);
        setActiveAccordion7(false);
        setActiveAccordion8(false);
        setClientId(refreshClientId)
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
    }
  };
  const fetchClientData = async () => {
    console.log(clientId);
    
    if (id || clientId) {
      const url = clientId
      ? `/api/client?id=${clientId}`
      : `/api/client?id=${id}`;
      const response = await axios.get(url);
      setInitialData(response?.data)
      reset(response.data); // Reset form with initial data
      setClientId(response?.data?._id)
      console.log(response?.data?._id);
      
      setViewFields(true)
    }
  };
  useEffect(() => { 
    fetchClientData();
  }, [id, reset, clientId]);
  useEffect(() => {
    fetchClientData();
  },[activeAccordion1,activeAccordion2, activeAccordion3, activeAccordion4,activeAccordion5,activeAccordion6,activeAccordion7, activeAccordion8])

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
    <div className="mx-5 my-5 text-lg underline">Indian Client</div>
      {/* Accordion 1: Student Details */}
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
              fields={studentInfo}
              onSubmit={handleBasicFormIdCreationSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>
      {viewFields && <div className="">
        {/* Accordion 2: PERSONAL Details */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion2(true)}
          >
            <span>2. Personal Info</span>
            <span>{activeAccordion2  ? "▲" : "▼"}</span>
          </button>
          {activeAccordion2 && (
            <div className="p-4">
              <AddEditClient
                fields={personalDetails}
                onSubmit={handleBasicPersonalFormSubmit}
                initialData={initialData}
              />
            </div>
          )}
        </div>
        {/* Accordion 3: 10TH */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion3(true)}
          >
            <span>3. 10th Details & Documents</span>
            <span>{activeAccordion3 ? "▲" : "▼"}</span>
          </button>
          {activeAccordion3 && (
            <div className="p-4">
              <AddEditClient
                fields={tenthDetailsDocuments}
                onSubmit={handleAcademicFormSubmit}
                initialData={initialData}
              />
            </div>
          )}
        </div>
        {/* Accordion 4: 12TH */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion4(true)}
          >
            <span>4. 12th Details & Documents</span>
            <span>{activeAccordion4 ? "▲" : "▼"}</span>
          </button>
          {activeAccordion4 && (
            <div className="p-4">
              <AddEditClient
                fields={twelfthDetailsDocuments}
                onSubmit={handleAcademicFormSubmit}
                initialData={initialData}
              />
            </div>
          )}
        </div>
        {/* Accordion 5: UG & PG */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion5(true)}
          >
            <span>5. UG & PG (Details & Documents)</span>
            <span>{activeAccordion5 ? "▲" : "▼"}</span>
          </button>
          {activeAccordion5 && (
            <div className="p-4">
              <AddEditClient
                fields={ugPgDetailsDocuments}
                onSubmit={handleAcademicFormSubmit}
                initialData={initialData}
                //@ts-ignore
                grid={"2"}
                academic={true}
              />
            </div>
          )}
        </div>
        {/* Accordion 6: INVOICES */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion6(true)}
          >
            <span>6. Invoices</span>
            <span>{activeAccordion6 ? "▲" : "▼"}</span>
          </button>
          {activeAccordion6 && (
            <div className="p-4">
              <AddEditClient
                fields={invoices}
                onSubmit={handleDocFormSubmit}
                initialData={initialData}
              />
            </div>
          )}
        </div>
        {/* Accordion 7: EXP LETTER */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion7(true)}
          >
            <span>7. Experience Letter</span>
            <span>{activeAccordion7 ? "▲" : "▼"}</span>
          </button>
          {activeAccordion7 && (
            <div className="p-4">
              <AddEditClient
                fields={expDocuments}
                onSubmit={handleDocFormSubmit}
                initialData={initialData}
              />
            </div>
          )}
        </div>
        {/* Accordion 8: OTHER */}
        <div className="border-b mb-4">
          <button
            className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
            onClick={() => setActiveAccordion8(true)}
          >
            <span>8. Other Documents</span>
            <span>{activeAccordion8 ? "▲" : "▼"}</span>
          </button>
          {activeAccordion8 && (
            <div className="p-4">
              <AddEditClient
                fields={otherDocuments}
                onSubmit={handleDocFormSubmit}
                initialData={initialData}
              />
            </div>
          )}
        </div>
      </div>}  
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