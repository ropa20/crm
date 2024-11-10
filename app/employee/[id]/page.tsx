"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

/* const fields = [
  // Basic fields
  { label: "Email", value: "personalInfo.email", type: "email" },
  { label: "Mobile", value: "personalInfo.phoneNumber", type: "text" },
  { label: "Job Role", value: "personalInfo.jobRole", type: "text" },
  { label: "CTC", value: "personalInfo.ctc", type: "text" },
  { label: "Joining date", value: "personalInfo.doj", type: "date" },
  { label: "Status", value: "personalInfo.status", type: "string" },
  {
    label: "Last Working Date(if applicable)",
    value: "personalInfo.lwd",
    type: "date",
  },
  { label: "PAN Card Number", value: "personalInfo.pan", type: "text" },
  { label: "Aadhar Card Number", value: "personalInfo.aadhar", type: "text" },
  { label: "Address", value: "personalInfo.address", type: "textarea" },
  { label: "Gender", value: "personalInfo.gender", type: "select" },
  { label: "Username", value: "personalInfo.username", type: "text" },
  { label: "Password", value: "personalInfo.password", type: "password" },

  // Bank fields
  { label: "Bank Account Name", value: "bankInfo.bankName", type: "text" },
  {
    label: "Bank Account Number",
    value: "bankInfo.bankAccountNumber",
    type: "text",
  },
  { label: "IFSC Code", value: "bankInfo.ifscCode", type: "text" },

  // Document fields
  { label: "Aadhar Document", value: "documents.adharDocument", type: "file" },
  { label: "PAN Document", value: "documents.panDocument", type: "file" },
  { label: "10th Marksheet", value: "documents.tenthMarksheet", type: "file" },
  {
    label: "12th Marksheet",
    value: "documents.twelvethMarksheet",
    type: "file",
  },
  { label: "UG Marksheet", value: "documents.ugMarksheet", type: "file" },
  { label: "PG Marksheet", value: "documents.pgMarksheet", type: "file" },
  {
    label: "Last Company Salary Slip",
    value: "documents.salarySlip",
    type: "file",
  },
  { label: "Experience Letter", value: "documents.expLetter", type: "file" },
  { label: "Resume", value: "documents.resume", type: "file" },
]; */

const employeeFields = [
  {
    label : "Name",
    name: "basicField.name",
    type: "text",
   
  },
  {
    label: "Email",
    name: "basicField.email",
    type: "text",

  },
  {
    label: "Mobile",
    name: "basicField.phoneNumber",
    type: "text"
  },
  {
    label: "Job Role",
    name: "basicField.jobRole",
    type: "text"
  }, 
  {
    label: "CTC",
    name: "basicField.ctc",
    type: "text"
  },
  {
    label: "PAN Card Number",
    name: "basicField.pan",
    type: "text"
  },
  {
    label: "Aadhar Card Number",
    name: "basicField.aadhar",
    type: "text",
  },
  {
    label: "Address",
    name: "basicField.address",
    type: "textarea"
  },
  {
    label: "Gender",
    name: "basicField.gender",
    type:"select",
    options: [
      {value: "male", label: "Male"},
      {value: "female", label: "Female"},
      {value: "other", label: "other"},

    ]
  },
  {
    label: "status",
    name: "basicField.status",
    type:"select",
    options: [
      {value: "ACTIVE", label: "Active"},
      {value: "INACTIVE", label: "INactive"},
    ]
  },
  {
    label:"Joining Date",
    name: "basicField.doj",
    type: "date"
  },
  {
    label: "Last Working Date (if application)",
    name: "basicField.lwd",
    type: "date"
  },
  {
    label: "Username",
    name: "basicField.username",
    type:"text"
  },
  {
    label: "Password",
    name: "basicField.password",
    type:"text"
  },
  {
    label: "Role",
      name: "basicField.role",
      type: "select",
      options: [
        { value: "ADMIN", label: "admin" },
        { value: "EMPLOYEE", label: "employee" },
      ],
  },
  {
    label: "Profile picture ",
    name: "basicField.profilePic",
    type: "file",
  },
  {
    label: "Bank Account name",
      name: "bankField.bankName",
      type: "text",
  },
  {
    label: "Bank Account number",
      name: "bankField.bankAccountNumber",
      type: "text",
  },
  {
    label: "IFSC code", 
      name: "bankField.ifscCode", 
      type: "text",
  },
  {
    label: "Aadhar Document ",
      name: "docField.adharDocument",
      type: "file",
  },
  {
      label: "PAN Document ",
      name: "docField.panDocument",
      type: "file",
  },
  {
    label: "10th Marksheet ",
    name: "docField.tenthMarksheet",
    type: "file",
  },
  {
      label: "12th Marksheet ",
      name: "docField.twelvethMarksheet",
      type: "file",
  },
  {
      label: "UG Marksheet ",
      name: "docField.ugMarksheet",
      type: "file",
  },
  {
    label: "PG Marksheet ",
    name: "docField.pgMarksheet",
    type: "file",
  },
  {
      label: "Last Company salary slip ",
      name: "docField.salarySlip",
      type: "file",
  },
  {
      label: "Experience letter ",
      name: "docField.expLetter",
      type: "file",
  },
  {
    label: "Resume ",
      name: "docField.resume",
      type: "file",
  }

]

const EmployeeViewPage = () => {
  const params = useParams();
  const { id } = params;

  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchEmployee = async (id: any) => {
    console.log(id);

    try {
      const response = await axios.get(`/api/employees?id=${id}`);
      setSelectedItem(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching employee data:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchEmployee(id);
    }
  }, [id]);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/employee/edit?id=${item._id}`);
  };

  if (loading) {
    return <p>Loading employee data...</p>;
  }
  console.log(selectedItem?.name);

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex items-center gap-5 pt-5 bg-deepblue text-white px-5 rounded-lg">
        <img
          src={selectedItem?.profilePic}
          alt={selectedItem?.name}
          className="w-32 h-32 rounded-full border-4 border-deepblue mb-4"
        />

        <div className="">
          <h2 className="text-2xl font-semibold mb-2">{selectedItem?.name}</h2>
          <p className="text-gray-300">{selectedItem?.role}</p>
        </div>
      </div>
      {selectedItem ? (
        // @ts-ignore
        <View item={selectedItem} fields={employeeFields} handleEdit={handleEdit} />
      ) : (
        <p>No employee found</p>
      )}
    </div>
  );
};
export default EmployeeViewPage;
