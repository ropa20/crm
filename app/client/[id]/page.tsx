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
    { label: "Student Name", value: "studentName", type: "text" },
    { label: "Counselling Form", value: "counsellingForm", type: "file" },
    { label: "Reg No", value: "regNo", type: "text" },
    { label: "Agreement Copy", value: "agreementCopy", type: "file" },
    {
      label: "Europass Package",
      value: "europassPackage",
      type: "text",
      options: [
        { value: "Platinum", label: "Platinum" },
        { value: "Gold", label: "Gold" },
        { value: "Silver", label: "Silver" },
      ],
    },
    { label: "RM", value: "rm", type: "text" },
    { label: "First Installment", value: "firstInstallment", type: "boolean" },
    { label: "Contact", value: "contact", type: "text" },
    { label: "Higher Study", value: "higherStudy", type: "text" },
    {
      label: "Apply For",
      value: "applyFor",
      type: "text",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
      ],
    },
    { label: "Preferred Course", value: "preferredCourse" },
    {
      label: "Country",
      value: "country",
      options: [
        { value: "Germany", label: "Germany" },
        { value: "UK", label: "UK" },
        { value: "USA", label: "USA" },
        // Add more countries as needed
      ],
    },
    { label: "Academic Docs", value: "academicDocs", type: "file" },
    { label: "Applying For", value: "applyingFor" },
    { label: "Passport", value: "passport", type: "file" },
    { label: "CV", value: "cv", type: "file" },
    { label: "LOR", value: "lor", type: "file" },
    { label: "LOM", value: "lom" },
    { label: "SOP", value: "sop" },
    {
      label: "TestAS",
      value: "testas",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "TestAS Registration",
      value: "testasRegistration",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "TestAS Admit Card",
      value: "testasAdmitCard",
      options: [
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "SENT", label: "SENT" },
        { value: "NOT YET", label: "NOT YET" },
      ],
    },
    {
      label: "TestAS Certificate",
      value: "testasCertificate",
      options: [
        { value: "WAITING", label: "WAITING" },
        { value: "RECEIVED", label: "RECEIVED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    { label: "APS Document", value: "apsDocument" },
    {
      label: "Student Authorization Letter",
      value: "studentAuthorisationLetter",
    },
    { label: "APS", value: "aps" },
    {
      label: "Conditional Offer Letter",
      value: "conditionalOfferLetter",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    { label: "Offer Letter", value: "offerLetter" },
    {
      label: "Second Installment",
      value: "secondInstallment",
      type: "boolean",
    },
    {
      label: "Visa Appointment Date",
      value: "visaAppointmentDate",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Interview Preparation",
      value: "visaInterviewPreparation",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    { label: "Block Account", value: "blockAccount", type: "boolean" },
    {
      label: "Visa Interview",
      value: "visaInterview",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    { label: "Third Installment", value: "thirdInstallment", type: "boolean" },
    {
      label: "Visa Arrives",
      value: "visaArrives",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Accommodation Ticket",
      value: "accommodationTicket",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Pre-Departure Counselling",
      value: "preDepartureCounselling",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Airport Pickup",
      value: "airportPickup",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "City Registration",
      value: "cityRegistration",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "German Bank Account",
      value: "germanBankAccount",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Agreement Cancellation",
      value: "agreementCancellation",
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
