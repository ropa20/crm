"use client";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import ViewClient from "@/app/components/viewClient";

const ClientViewPage = () => {
  const params = useParams();
  const { id } = params;
  const { permissions } = usePermissions();

  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const studentInfo = [
    { label: "Name", value: "studentReg.studentName", type: "text" },
    { label: "Email", value: "studentReg.studentEmail", type: "email" },
    { label: "Contact Number", value: "studentReg.contact", type: "text" },
    { label: "Parent's Number", value: "studentReg.parentContact", type: "text" },
    {
      label: "D.O.B",
      value: "studentReg.dob",
      type: "date",
    },
    { label: "Registration Number", value: "studentReg.regNo", type: "text" },
    { label: "Registration Date", value: "studentReg.regDate", type: "date" },
    {
      label: "Registration Office",
      value: "studentReg.regOffice",
    },
    { label: "Gender", value: "studentReg.gender", type: "text"},
    { label: "Stream Applying for (UG/PG/PHD)", value: "studentReg.stream" },
    { label: "Country Applying For", value: "studentReg.countryApplyingFor" },
    { label: "Course Applying For", value: "studentReg.courseApplyingFor", type: "text" },
    {
      label: "Relationship Manager",
      value: "studentReg.rm",
    },
    {
      label: "Passport Size Photo (Photo size must be < 30KB",
      value: "academicField.passportSizePhoto",
      type: "file",
      required: true
      },
      {
        label: "Student Agreement",
        value: "studentReg.studentAgreement",
        type: "file",
        required: true,
      },
  ];
  const personalDetails = [
    { label: "Country", value: "studentReg.country" },
    { label: "State", value: "studentReg.state" },
    { label: "District", value: "studentReg.district", type: "text" },
    { label: "Complete Address", value: "studentReg.address", type: "text" },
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
        label: "Adhaar Card",
        value: "academicField.adhaarFile",
        type: "file",
        },
        {
        label: "PAN Card",
        value: "academicField.panFile",
        type: "file",
        },
      {
      label: "Passport Number",
      value: "academicField.passport",
      type: "text",
      },
  ];
  const tenthDetailsDocuments = [
    { label: "10th Percentage", value: "academicField.tenthPercent", type: "text", placeholder: "Percentage" },
    { label: "10th Marksheet", value: "academicField.tenthMarksheet", type: "file" },
    { label: "10th Admit Card", value: "academicField.tenthAdmitCard", type: "file" },
    { label: "10th Migration", value: "academicField.tenthMigration", type: "file" },
    { label: "10th Passing Certificate", value: "academicField.tenthPassingCertificate", type: "file" },
    { label: "10th Character Certificate", value: "academicField.tenthCharacterCertificate", type: "file" },
    { label: "10th Transfer Certificate", value: "academicField.tenthTransferCertificate", type: "file" },
  ];
  const twelfthDetailsDocuments = [
    { label: "12th Percentage", value: "academicField.twelfthPercent", type: "text", placeholder: "Percentage" },
    { label: "12th Marksheet", value: "academicField.twelfthMarksheet", type: "file" },
    { label: "12th Admit Card", value: "academicField.twelfthAdmitCard", type: "file" },
    { label: "12th Migration", value: "academicField.twelfthMigration", type: "file" },
    { label: "12th Passing Certificate", value: "academicField.twelfthPassingCertificate", type: "file" },
    { label: "12th Character Certificate", value: "academicField.twelfthCharacterCertificate", type: "file" },
    { label: "12th Transfer Certificate", value: "academicField.twelfthTransferCertificate", type: "file" },
  ];
  const ugPgDetailsDocuments = [
    { label: "UG Percentage", value: "academicField.ugPercent", type: "text" },
    { label: "UG Duration", value: "academicField.ugDuration", type: "text" },
    { label: "UG Complete Degree", value: "academicField.ug_completeDegree", type: "file" },
    { label: "UG Transcript", value: "academicField.ug_transcript", type: "file" },
    { label: "UG Provisional Degree", value: "academicField.ug_provisionalDegree", type: "file" },
    { label: "PG Percentage", value: "academicField.pgPercent", type: "text", placeholder: "Percentage" },
    { label: "PG Duration", value: "academicField.pgDuration", type: "text" },
    { label: "PG Complete Degree", value: "academicField.pg_completeDegree", type: "file" },
    { label: "PG Transcript", value: "academicField.pg_transcript", type: "file" },
    { label: "PG Provisional Degree", value: "academicField.pg_provisionalDegree", type: "file" },
    { label: "UG Sem 1", value: "academicField.ugFile1", type: "file" },
    { label: "UG Sem 2", value: "academicField.ugFile2", type: "file" },
    { label: "UG Sem 3", value: "academicField.ugFile3", type: "file" },
    { label: "UG Sem 4", value: "academicField.ugFile4", type: "file" },
    { label: "UG Sem 5", value: "academicField.ugFile5", type: "file" },
    { label: "UG Sem 6", value: "academicField.ugFile6", type: "file" },
    { label: "UG Sem 7", value: "academicField.ugFile7", type: "file" },
    { label: "UG Sem 8", value: "academicField.ugFile8", type: "file" },
    { label: "PG Sem 1", value: "academicField.pgFile1", type: "file" },
    { label: "PG Sem 2", value: "academicField.pgFile2", type: "file" },
    { label: "PG Sem 3", value: "academicField.pgFile3", type: "file" },
    { label: "PG Sem 4", value: "academicField.pgFile4", type: "file" },
    { label: "PG Sem 5", value: "academicField.pgFile5", type: "file" },
    { label: "PG Sem 6", value: "academicField.pgFile6", type: "file" },

  ];
  const testasDetailsDocuments = [
    { label: "TestAS", value: "docField.testas", type:"text" },
    { label: "TestAS Admit Card", value: "docField.testasAdmitCard", type:"file" },
    { label: "TestAS Certificate", value: "docField.testasCertificate", type:"file"},
    { label: "TestAS Registration", value: "docField.testasRegistration", type:"text" },

  ];
  const apsDetailsDocuments = [
    { label: "APS", value: "docField.aps", type: "text" },
    { label: "APS Auth", value: "docField.apsAuthLetter", type:"file" },
    { label: "APS Certificate", value: "docField.apsCertificate", type:"file" },
    { label: "APS Consent", value: "docField.apsConsentLetter", type:"file" },
    { label: "APS Receipt", value: "docField.apsReceipt", type:"file" },
  ];
  const ieltsDetailsDocuments = [
    { label: "IELTS", value: "docField.ielts", type: "text" },
    { label: "IELTS Certificate", value: "docField.ieltsCertificate", type:"file" },
    { label: "IELTS Receipt", value: "docField.ieltsReceipt", type:"file" },
  ];
  const docFields = [
    {
      label: "Passport",
      value: "docField.passport",
      type: "file",
      required: true,
    },
    {
      label: "European CV ",
      value: "docField.europeanCV",
      type: "file",
      required: true,
    },
    {
      label: "German Language",
      value: "docField.germanLanguage",
    },
    {
      label: "German Language Certificate",
      value: "docField.germanLanguageReceipt",
      type: "file"
    },
    { 
      label: "Application for University/College",
      value: "docField.applicationForUniversity",
    },
    {
      label: "Conditional Offer Letter ",
      value: "docField.conditionalOfferLetter",
      type: "file",
      required: true,
    },
    {
      label: "Offer Letter",
      value: "docField.offerLetter",
      type: "file",
      required: true,
    },
    {
      label: "Visa Appointment Date",
      value: "docField.visaAppointmentDate",
    },
    {
      label: "Visa Interview Preparation",
      value: "docField.visaInterviewPreparation",
    },
    {
      label: "Visa Interview",
      value: "docField.visaInterview",
    },
    {
      label: "Visa Arrives",
      value: "docField.visaArrives",
    },
    {
      label: "Ticket",
      value: "docField.ticket",
    },
    {
      label: "Accommodation",
      value: "docField.accommodation",
    },
    {
      label: "Pre-Departure Counselling",
      value: "docField.preDepartureCounselling",
    },
    {
      label: "Airport Pickup",
      value: "docField.airportPickup",
    },
    {
      label: "City Registration",
      value: "docField.cityRegistration",
    },
    {
      label: "German Bank Account",
      value: "docField.germanBankAccount",
    },
    {
      label: "Agreement Cancellation",
      value: "docField.agreementCancellation",
    },
    {
      label: "Release Form ",
      value: "docField.releaseForm",
      type: "file",
      required: true,
    },
    { label: "LOR", value: "docField.lor", type: "lor" },
    { label: "LOM", value: "docField.lom", type: "lom" },
    { label: "SOP", value: "docField.sop", type: "sop" },
    { label: "Block Account", value: "studentReg.blockAccount" },
  ];
  const invoices=[
   {
      label: "Invoice",
      type: "invoice",
    },
    {
      label: "Europass Package",
      value: "studentReg.europassPackage"
    },
    {
      label: "Registration Amount",
      value: "studentReg.registration",
      type: "text",
    },
    {
      label: "Total Paid Amount",
      value: "studentReg.paidAmt",
      type: "text",
    },
    {
      label: "First Installment",
      value: "studentReg.firstInstallment",
    },
    {
      label: "Second Installment",
      value: "studentReg.secondInstallment",
    },
    {
      label: "Third Installment",
      value: "studentReg.thirdInstallment",
    },
  ];
  const otherDocuments = [
    { label: "Other Docs", value: "docField.otherDoc", type: "file" },
  ];
  const expDocuments = [
    { label: "Experience letter", value: "docField.expLetter", type: "file" },
  ];

  const sections = [
    { title: "Student Info", fields: studentInfo },
    { title: "Personal Details", fields: personalDetails },
    { title: "10th Documents", fields: tenthDetailsDocuments },
    { title: "12th Documents", fields: twelfthDetailsDocuments },
    { title: "UG & PG Documents", fields: ugPgDetailsDocuments },
    { title: "Testas Details", fields: testasDetailsDocuments },
    { title: "APS Details", fields: apsDetailsDocuments },
    { title: "IELTS Details", fields: ieltsDetailsDocuments },
    { title: "Invoices", fields: invoices },
    { title: "Admission Process Details", fields: docFields },
    { title: "Experience Details", fields: expDocuments },
    { title: "Other Documents", fields: otherDocuments },
  ];
  
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const toggleAccordion = (index: number) => {
    setActiveIndex((prev) => (prev === index ? null : index));
  };

  const checkEditPermission = (key: string) =>
    checkButtonVisibility(permissions, key, "edit") ? handleEdit : undefined;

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
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <div className="flex items-center gap-5 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r rounded-lg py-2 px-2">
        <img
          src={selectedItem?.academicField?.passportSizePhoto || "/profilepic.png"}
          alt="Profile Picture"
          className="md:w-32 md:h-32 w-12 h-12 rounded-full mb-4"
        />
        <div className="text-white">
          <h2 className="md:text-2xl font-semibold md:mb-2">
            {selectedItem?.studentReg?.studentName}
          </h2>
          <p className="md:text-lg text-[12px]">
            Balance Amount = ₹
            {selectedItem?.studentReg?.europassPackage === "Others"
              ? selectedItem?.studentReg?.customise -
                selectedItem?.studentReg?.paidAmt
              : selectedItem?.studentReg?.europassPackage -
                selectedItem?.studentReg?.paidAmt}
          </p>
          <p className="text-[10px] text-gray-400">
            Balance Amount= Package Selected - Amount Paid
          </p>
        </div>
      </div>
      {selectedItem ? (
      <div className="my-4">
      {sections.map((section, index) => (
      <div key={index} className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => toggleAccordion(index)}
        >
          <span>
            {index + 1}. {section.title}
          </span>
          <span>{activeIndex === index ? "▲" : "▼"}</span> {/* Correct arrow logic */}
        </button>
        {activeIndex === index && (
          <div className="accordion-content p-4 bg-deepblue rounded-lg">
            <ViewClient
              item={selectedItem}
              //@ts-ignore
              fields={section.fields}
              handleEdit={
                section.title === "Student Info"
                  ? checkEditPermission("client")
                  : undefined
              }
              multiple={section?.title}
            />
          </div>
        )}
      </div>
    ))}
  </div>
      ) : (
        <p>No client found</p>
      )}
    </div>
  );
};

export default ClientViewPage;

