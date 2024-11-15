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
      value: "studentReg.studentName",
      type: "text",
    },
    {
      label: "Email",
      value: "studentReg.studentEmail",
      type: "email",
    },
    {
      label: "Contact Number",
      value: "studentReg.contact",
      type: "text",
    },
    {
      label: "Registration Number",
      value: "studentReg.regNo",
      type: "text",
    },
    {
      label: "Gender",
      value: "studentReg.gender",
      type: "select",
      options: [
        { value: "MALE", label: "Male" },
        { value: "FEMALE", label: "Female" },
      ],
    },
    { label: "District", value: "studentReg.district", type: "text" },
    { label: "State", value: "studentReg.state", type: "text" },
    { label: "Country", value: "studentReg.country", type: "text" },
    {
      label: "Complete Address",
      value: "studentReg.address",
      type: "text",
    },
    {
      label: "Country Applying For",
      value: "studentReg.countryApplyingFor",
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
      value: "studentReg.courseApplyingFor",
      type: "text",
    },
    {
      label: "Stream (UG/PG)",
      value: "studentReg.stream",
      type: "select",
      options: [
        { value: "UG", label: "UG" },
        { value: "PG", label: "PG" },
      ],
    },
    {
      label: "Relationship Manager",
      value: "studentReg.rm",
      type: "text",
    },
    {
      label: "Europass Package",
      value: "studentReg.europassPackage",
      type: "select",
      options: [
        { value: "3.35 Lakh", label: "3.35 Lakh" },
        { value: "6.5 Lakh", label: "6.5 Lakh" },
      ],
    },
    {
      label: "Registration",
      value: "studentReg.registration",
      type: "text",
    },
    {
      label: "First Installment",
      value: "studentReg.firstInstallment",
      type: "text",
    },
    {
      label: "Second Installment",
      value: "studentReg.secondInstallment",
      type: "text",
    },
    {
      label: "Third Installment",
      value: "studentReg.thirdInstallment",
      type: "text",
    },

    {
      label: "Balance Amount",
      value: "studentReg.balanceAmount",
      type: "text",
    },
    { label: "Block Account", value: "studentReg.blockAccount", type: "text" },
    {
      label: "Adhaar Number",
      value: "academicField.adhaar",
      type: "text",
    },
    {
      label: "PAN Number",
      value: "academicField.pan",
      type: "text",
    },
    {
      label: "Passport Number",
      value: "academicField.passport",
      type: "text",
    },
    {
      label: "10th Marksheet",
      value: "academicField.ug_transcript",
      type: "file",
    },
    {
      label: "10th Marksheet",
      value: "academicField.tenthMarksheet",
      type: "file",
    },
    {
      label: "10th Admit Card",
      value: "academicField.tenthAdmitCard",
      type: "file",
    },
    {
      label: "10th Migration",
      value: "academicField.tenthMigration",
      type: "file",
    },
    {
      label: "10th Passing Certificate",
      value: "academicField.tenthPassingCertificate",
      type: "file",
    },
    {
      label: "10th Character Certificate",
      value: "academicField.tenthCharacterCertificate",
      type: "file",
    },
    {
      label: "10th Transfer Certificate",
      value: "academicField.tenthTransferCertificate",
      type: "file",
    },

    {
      label: "12th Marksheet",
      value: "academicField.twelfthMarksheet",
      type: "file",
    },
    {
      label: "12th Admit Card",
      value: "academicField.twelfthAdmitCard",
      type: "file",
    },
    {
      label: "12th Migration",
      value: "academicField.twelfthMigration",
      type: "file",
    },
    {
      label: "12th Passing Certificate",
      value: "academicField.twelfthPassingCertificate",
      type: "file",
    },
    {
      label: "12th Character Certificate",
      value: "academicField.twelfthCharacterCertificate",
      type: "file",
    },
    {
      label: "12th Transfer Certificate",
      value: "academicField.twelfthTransferCertificate",
      type: "file",
    },
    {
      label: "Passport Size Photo",
      value: "academicField.passportSizePhoto",
      type: "file",
    },
    {
      label: "UG all semesters marksheet PDF",
      value: "academicField.ugPdf",
      type: "file",
    },
    { label: "LOM", value: "docField.lom", type: "file" },
    { label: "SOP", value: "docField.sop", type: "file" },
    {
      label: "TestAS",
      value: "docField.testas",
      type: "select",
      options: [
        { value: "REQUIRED", label: "REQUIRED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "TestAS Registration",
      value: "docField.testasRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "TestAS Admit Card",
      value: "docField.testasAdmitCard",
      type: "select",
      options: [
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
        { value: "SENT", label: "SENT" },
        { value: "NOT YET", label: "NOT YET" },
      ],
    },
    {
      label: "TestAS Certificate",
      value: "docField.testasCertificate",
      type: "select",
      options: [
        { value: "WAITING", label: "WAITING" },
        { value: "RECEIVED", label: "RECEIVED" },
        { value: "NOT REQUIRED", label: "NOT REQUIRED" },
      ],
    },
    {
      label: "APS Document",
      value: "docField.apsDocument",
      type: "file",
    },
    {
      label: "Student Authorization Letter",
      value: "docField.studentAuthorisationLetter",
      type: "file",
    },
    { label: "APS", value: "docField.aps", type: "file" },
    {
      label: "Conditional Offer Letter",
      value: "docField.conditionalOfferLetter",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Offer Letter",
      value: "docField.offerLetter",
      type: "file",
    },
    {
      label: "Visa Appointment Date",
      value: "docField.visaAppointmentDate",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Interview Preparation",
      value: "docField.visaInterviewPreparation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Interview",
      value: "docField.visaInterview",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Visa Arrives",
      value: "docField.visaArrives",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Accommodation Ticket",
      value: "docField.accommodationTicket",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Pre-Departure Counselling",
      value: "docField.preDepartureCounselling",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Airport Pickup",
      value: "docField.airportPickup",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "City Registration",
      value: "docField.cityRegistration",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "German Bank Account",
      value: "docField.germanBankAccount",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    {
      label: "Agreement Cancellation",
      value: "docField.agreementCancellation",
      type: "select",
      options: [
        { value: "PENDING", label: "PENDING" },
        { value: "DONE", label: "DONE" },
      ],
    },
    { label: "Release Form", value: "docField.releaseForm", type: "text" },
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
    router.push(`/client/edit?id=${item._id}`);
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
