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
    { label: "Name", value: "studentReg.studentName" },
    { label: "Email", value: "studentReg.studentEmail" },
    { label: "Contact Number", value: "studentReg.contact" },
    { label: "Parent's Number", value: "studentReg.parentContact" },
    {
      label: "D.O.B",
      value: "studentReg.dob",
      type: "date",
    },
    { label: "Registration Number", value: "studentReg.regNo" },
    { label: "Registration Date", value: "studentReg.regDate" },
    {
      label: "Registration Office",
      value: "studentReg.regOffice",
    },
    { label: "Gender", value: "studentReg.gender" },
    { label: "Degree Applying for (UG/PG/PHD)", value: "studentReg.stream" },
    { label: "Country Applying For", value: "studentReg.countryApplyingFor" },
    { label: "State Applying For", value: "studentReg.stateApplyingFor" },
    { label: "City Applying For", value: "studentReg.cityApplyingFor" },
    { label: "College Applying For", value: "studentReg.collegeApplyingFor" },  
    { label: "Course Applying For", value: "studentReg.courseApplyingFor" },
    { label: "Stream Applying For", value: "studentReg.streamApplyingFor" },
    {
        label: "Session",
        value: "studentReg.session",
    },
    {
        label: "Entrance Exam",
        value: "studentReg.entrance",
        type: "text",
        required: true
    },
    {
      label: "Relationship Manager",
      value: "studentReg.rm",
    },
   
    {
        label: "Entrance Exam pdf",
        value: "studentReg.entranceFile",
        type: "file",
    },
    {
      label: "Passport Size Photo (Photo size must be < 30KB)",
      value: "academicField.passportSizePhoto",
      type: "file",
      },
      {
        label: "Student Agreement",
        value: "studentReg.studentAgreement",
        type: "file",
      },
  ];
  const personalDetails = [
    { label: "Country", value: "studentReg.country" },
    { label: "State", value: "studentReg.state" },
    { label: "District", value: "studentReg.district" },
    { label: "Complete Address", value: "studentReg.address" },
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
    { label: "10th Percentage", value: "academicField.tenthPercent", type: "text", placeholder: "Percentage", required: true },
    { label: "10th Marksheet", value: "academicField.tenthMarksheet", type: "file", required: true },
    { label: "10th Admit Card", value: "academicField.tenthAdmitCard", type: "file", required: true },
    { label: "10th Migration", value: "academicField.tenthMigration", type: "file", required: true },
    { label: "10th Passing Certificate", value: "academicField.tenthPassingCertificate", type: "file", required: true },
    { label: "10th Character Certificate", value: "academicField.tenthCharacterCertificate", type: "file", required: true },
    { label: "10th Transfer Certificate", value: "academicField.tenthTransferCertificate", type: "file", required: true },
  ];
  const twelfthDetailsDocuments = [
    { label: "12th Percentage", value: "academicField.twelfthPercent", type: "text", placeholder: "Percentage", required: true },
    { label: "12th Marksheet", value: "academicField.twelfthMarksheet", type: "file", required: true },
    { label: "12th Admit Card", value: "academicField.twelfthAdmitCard", type: "file", required: true },
    { label: "12th Migration", value: "academicField.twelfthMigration", type: "file", required: true },
    { label: "12th Passing Certificate", value: "academicField.twelfthPassingCertificate", type: "file", required: true },
    { label: "12th Character Certificate", value: "academicField.twelfthCharacterCertificate", type: "file", required: true },
    { label: "12th Transfer Certificate", value: "academicField.twelfthTransferCertificate", type: "file", required: true },
  ];
  const ugPgDetailsDocuments = [
    { label: "UG Percentage", value: "academicField.ugPercent", type: "text", placeholder: "Percentage", required: true },
    { label: "PG Percentage", value: "academicField.pgPercent", type: "text", placeholder: "Percentage", required: true },
  ];
  const invoices=[
   {
      label: "Invoice",
      value: "invoice",
      type: "invoice",
    },
    {
      label: "Europass Package",
      value: "studentReg.europassPackage",
      type: "package",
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
    { title: "Invoices", fields: invoices },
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
    return <p className="container">Loading client data...</p>;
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
              handleEdit={checkEditPermission("client")}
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

