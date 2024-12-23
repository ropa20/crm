"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";

const ClientViewPage = () => {
  const params = useParams();
  const { id } = params;
  const { permissions } = usePermissions();

  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

    //Student Info
    const studentInfo=[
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
        label: "Parent's Number",
        value: "studentReg.parentContact",
        type: "text",
        },
        {
        label: "Registration Number",
        value: "studentReg.regNo",
        type: "text",
        },
        {
        label: "Registration Date",
        value: "studentReg.regDate",
        type: "date",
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
        label: "D.O.B",
        value: "academicField.dob",
        type: "date",
        },
        {
        label: "Passport Size Photo",
        value: "academicField.passportSizePhoto",
        type: "file",
        },
        { label: "Passport", value: "docField.passport", type: "file" },
        ]
    //Europass Immigration Info
        const companyInfo =[
        {
        label: "Europass Package",
        value: "studentReg.europassPackage",
        type: "text",
        },
        {
        label: "Customise Package",
        value: "studentReg.customise",
        type: "text",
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
        { label: "Block Account", value: "studentReg.blockAccount", type: "text" },
        {
        label: "Student Agreement",
        value: "studentReg.studentAgreement",
        type: "file",
        required: true,
        },
        {
        label: "European CV ",
        value: "docField.europeanCV",
        type: "file",
        },
        { label: "LOR", value: "docField.lor", type: "file"},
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
        type: "text",
        },
        {
        label: "TestAS Admit Card",
        value: "docField.testasAdmitCard",
        type: "file",
        },
        {
        label: "TestAS Certificate",
        value: "docField.testasCertificate",
        type: "file",
        },
        {
        label: "APS",
        value: "docField.aps",
        type: "text",
        },
        {
        label: "APS Receipt",
        value: "docField.apsReceipt",
        type: "file",
        },
        {
        label: "APS Student Authorization Letter",
        value: "docField.apsStudentAuthLetter",
        type: "file",
        },
        {
        label: "APS Student Consent Letter",
        value: "docField.apsConsentLetter",
        type: "file",
        },
        {
        label: "APS Certificate",
        value: "docField.apsCertificate",
        type: "file",
        },
        {
        label: "German Language",
        value: "docField.germanLanguage",
        type: "text",
        },
        {
        label: "German Language Receipt",
        value: "docField.germanLanguageReceipt",
        type: "file",
        },
        {
        label: "Conditional Offer Letter",
        value: "docField.conditionalOfferLetter",
        type: "file",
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
        { label: "Release Form", value: "docField.releaseForm", type: "file" },
        {
        label: "Other Docs",
        value: "docField.otherDoc",
        type: "file",
        },
        ]

        //Academic Details

        const academicFields= [
        {
        label: "10th Percentage",
        value: "academicField.tenthPercent",
        type: "text",
        },
        {
        label: "12th Percentage",
        value: "academicField.twelfthPercent",
        type: "text",
        },
        {
        label: "UG Percentage",
        value: "academicField.ugPercent",
        type: "text",
        },
        {
        label: "PG Percentage",
        value: "academicField.pgPercent",
        type: "text",
        },
        {
        label: "UG Transcript",
        value: "academicField.ug_transcript",
        type: "file",
        },
        {
        label: "UG Provisional Degree",
        value: "academicField.ug_provisionalDegree",
        type: "file",
        },
        {
        label: "UG Complete Degree",
        value: "academicField.ug_completeDegree",
        type: "file",
        },
        {
        label: "UG Duration",
        value: "academicField.ugDuration",
        type: "text",
        },
        { label: "UG Semester 1", value: "academicField.ugFile1", type: "file" },
        { label: "UG Semester 2", value: "academicField.ugFile2", type: "file" },
        { label: "UG Semester 3", value: "academicField.ugFile3", type: "file" },
        { label: "UG Semester 4", value: "academicField.ugFile4", type: "file" },
        { label: "UG Semester 5", value: "academicField.ugFile5", type: "file" },
        { label: "UG Semester 6", value: "academicField.ugFile6", type: "file" },
        { label: "UG Semester 7", value: "academicField.ugFile7", type: "file" },
        { label: "UG Semester 8", value: "academicField.ugFile8", type: "file" },
        {
        label: "PG Transcript",
        value: "academicField.pg_transcript",
        type: "file",
        },
        {
        label: "PG Provisional Degree",
        value: "academicField.pg_provisionalDegree",
        type: "file",
        },
        {
        label: "PG Complete Degree",
        value: "academicField.pg_completeDegree",
        type: "file",
        },
        {
        label: "PG Duration",
        value: "academicField.pgDuration",
        type: "text",
        },
        { label: "PG Semester 1", value: "academicField.pgFile1", type: "file" },
        { label: "PG Semester 2", value: "academicField.pgFile2", type: "file" },
        { label: "PG Semester 3", value: "academicField.pgFile3", type: "file" },
        { label: "PG Semester 4", value: "academicField.pgFile4", type: "file" },
        { label: "PG Semester 5", value: "academicField.pgFile5", type: "file" },
        { label: "PG Semester 6", value: "academicField.pgFile6", type: "file" },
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
        label: "UG all semesters marksheet PDF",
        value: "academicField.ugPdf",
        type: "file",
        },
        ]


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
        <div className="">
          <View
          item={selectedItem}
          //@ts-ignore
          fields={studentInfo}
          handleEdit={
            checkButtonVisibility(permissions, "client", "edit")
              ? handleEdit
              : undefined
          }
        />
        <div className="mt-5">Academic Data</div>
        <View
          item={selectedItem}
          //@ts-ignore
          fields={academicFields}
        />
        <div className="mt-5">Europass Immigration</div>
        <View
          item={selectedItem}
          //@ts-ignore
          fields={companyInfo}
        />
        </div>
      ) : (
        <p>No client found</p>
      )}
    </div>
  );
};

export default ClientViewPage;
