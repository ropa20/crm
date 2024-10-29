"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const ClientViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const clientFields = [
    {
      label: "Name",
      value: "studentName",
      type: "text",
    },
    {
      label: "Email",
      value: "studentEmail",
      type: "email",
    },
    {
      label: "Contact Number",
      value: "contact",
      type: "text",
    },
    {
      label: "Registration Number",
      value: "regNo",
      type: "text",
    },
    {
      label: "Gender",
      value: "gender",
      type: "select",
      options: [
        { value: "MALE", label: "Male" },
        { value: "FEMALE", label: "Female" },
      ],
    },
    { label: "District", value: "district", type: "text" },
    { label: "State", value: "state", type: "text" },
    { label: "Country", value: "country", type: "text" },
    {
      label: "Complete Address",
      value: "address",
      type: "text",
    },
    {
      label: "Country Applying For",
      value: "countryApplyingFor",
      type: "select",
      options: [
        { value: "GERMANY", label: "Germany" },
        { value: "UK", label: "UK" },
        { value: "USA", label: "USA" },
        // Add more countries as needed
      ],
    },
    {
      label: "Course Applying For",
      value: "courseApplyingFor",
      type: "text",
    },
    {
      label: "Stream (UG/PG)",
      value: "stream",

      type: "select",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
      ],
    },
    {
      label: "Relationship Manager",
      value: "rm",
      type: "text",
    },
    {
      label: "Europass Package",
      value: "europassPackage",
      type: "select",
      options: [
        { value: "3.35 Lakh", label: "3.35 Lakh" },
        { value: "6.5 Lakh", label: "6.5 Lakh" },
      ],
    },
    {
      label: "Registration",
      value: "registration",
      type: "text",
    },
    { label: "First Installment", value: "firstInstallment", type: "boolean" },
    {
      label: "Second Installment",
      value: "secondInstallment",
      type: "boolean",
    },
    { label: "Third Installment", value: "thirdInstallment", type: "boolean" },

    { label: "Balance Amount", value: "balanceAmount", type: "text" },
    { label: "Block Account", value: "blockAccount", type: "boolean" },
    {
      label: "Adhaar Number",
      value: "adhaar",
      type: "text",
    },
    {
      label: "PAN Number",
      value: "pan",
      type: "text",
    },
    {
      label: "Passport Number",
      value: "passport",
      type: "text",
    },
    {
      label: "10th Marksheet",
      value: "tenthMarksheet",
      type: "file",
    },
    {
      label: "10th Admit Card",
      value: "tenthAdmitCard",
      type: "file",
    },
    {
      label: "10th Migration",
      value: "tenthMigration",
      type: "file",
    },
    {
      label: "10th Passing Certificate",
      value: "tenthPassingCertificate",
      type: "file",
    },
    {
      label: "10th Character Certificate",
      value: "tenthCharacterCertificate",
      type: "file",
    },
    {
      label: "10th Transfer Certificate",
      value: "tenthTransferCertificate",
      type: "file",
    },

    {
      label: "12th Marksheet",
      value: "twelfthMarksheet",
      type: "file",
    },
    {
      label: "12th Admit Card",
      value: "twelfthAdmitCard",
      type: "file",
    },
    {
      label: "12th Migration",
      value: "twelfthMigration",
      type: "file",
    },
    {
      label: "12th Passing Certificate",
      value: "twelfthPassingCertificate",
      type: "file",
    },
    {
      label: "12th Character Certificate",
      value: "twelfthCharacterCertificate",
      type: "file",
    },
    {
      label: "12th Transfer Certificate",
      value: "twelfthTransferCertificate",
      type: "file",
    },
    {
      label: "Passport Size Photo",
      value: "passportSizePhoto",
      type: "file",
    },
    {
      label: "UG all semesters marksheet PDF",
      value: "ugPdf",
      type: "file",
    },
    {
      label: "PG all semesters marksheet PDF",
      value: "pgPdf",
      type: "file",
    },
    { label: "LOM", value: "lom", type: "file" },
    { label: "SOP", value: "sop", type: "file" },
    {
      label: "TestAS",
      value: "testas",
      type: "select",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "TestAS Registration",
      value: "testasRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "TestAS Admit Card",
      value: "testasAdmitCard",
      type: "select",
      options: [
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "SENT", label: "SENT" },
        { value: "NOT YET", label: "NOT YET" },
      ],
    },
    {
      label: "TestAS Certificate",
      value: "testasCertificate",
      type: "select",
      options: [
        { value: "WAITING", label: "WAITING" },
        { value: "RECEIVED", label: "RECEIVED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "APS Document",
      value: "apsDocument",
      type: "file",
    },
    {
      label: "Student Authorization Letter",
      value: "studentAuthorisationLetter",
      type: "file",
    },
    { label: "APS", value: "aps", type: "file" },
    {
      label: "Conditional Offer Letter",
      value: "conditionalOfferLetter",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Offer Letter",
      value: "offerLetter",
      type: "file",
    },
    {
      label: "Visa Appointment Date",
      value: "visaAppointmentDate",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Interview Preparation",
      value: "visaInterviewPreparation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Interview",
      value: "visaInterview",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Arrives",
      value: "visaArrives",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Accommodation Ticket",
      value: "accommodationTicket",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Pre-Departure Counselling",
      value: "preDepartureCounselling",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Airport Pickup",
      value: "airportPickup",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "City Registration",
      value: "cityRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "German Bank Account",
      value: "germanBankAccount",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Agreement Cancellation",
      value: "agreementCancellation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    { label: "Release Form", value: "releaseForm", type: "boolean" },
  ];

  const fetchContact = async (id: any) => {
    try {
      const response = await axios.get(`/api/client?id=${id}`);
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching client data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchContact(id);
    }
  }, [id]);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/client/add?id=${item._id}`);
  };

  if (loading) {
    return <p>Loading client data...</p>;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      {selectedItem ? (
        <View
          item={selectedItem}
          //@ts-ignore
          fields={clientFields}
          handleEdit={handleEdit}
        />
      ) : (
        <p>No client found</p>
      )}
    </div>
  );
};

export default ClientViewPage;
