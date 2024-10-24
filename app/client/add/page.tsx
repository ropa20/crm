"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AddEdit from "@/app/components/addedit"; // Make sure AddEdit supports file uploads
import axios from "axios";

const ClientAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);

  // Define all fields for the form
  const clientFields = [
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
    { label: "Passport", name: "passport", type: "file", required: true },
    { label: "CV", name: "cv", type: "file", required: true },
    { label: "LOR", name: "lor", type: "file", required: true },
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
      label: "Applying For",
      name: "applyingFor",
      type: "text",
      required: true,
    },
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

  useEffect(() => {
    const fetchClientData = async () => {
      if (id) {
        const response = await axios.get(`/api/client?id=${id}`);
        setInitialData(response.data);
      }
    };
    fetchClientData();
  }, [id]);

  const handleSubmit = async (formData: any) => {
    try {
      if (id) {
        // Edit client request
        await axios.put(`/api/client?id=${id}`, formData);
      } else {
        // Add client request
        await axios.post("/api/client", formData);
      }
      router.push("/dashboard/clients"); // Redirect to the clients list page after success
    } catch (error) {
      console.error("Failed to save client:", error);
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
      <AddEdit
        //@ts-ignore
        initialValues={null}
        fields={clientFields}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

const ClientAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ClientAddPageContent />
    </Suspense>
  );
};

export default ClientAddPage;
