"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";

const EmployeeEditPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(true);  // Loading state for data fetching
  const [formSubmitting, setFormSubmitting] = useState(false);  // Loading state for form submission
  const employeeFields = [
    {
      label: "Name",
      name: "basicField.name",
      type: "text",
      placeholder: "Name",
      required: true,
    },
    {
      label: "Email",
      name: "basicField.email",
      type: "text",
      placeholder: "Email",
      required: true,
    },
    {
      label: "Password",
      name: "basicField.password",
      type: "text",
      placeholder: "Password",
      required: true,
    },
    {
      label: "Mobile",
      name: "basicField.phoneNumber",
      type: "text",
      placeholder: "Mobile",
      required: true,
    },
    {
      label: "Personal email id",
      name: "basicField.personalEmail",
      type: "text",
      placeholder: "Email",
      required: true,
    },
    {
      label: "Dashboard",
      name: "permissions.dashboard",
      type: "multiselect",
      options: [{ value: "view", label: "view" }],
      required: true,
    },
    {
      label: "Employees",
      name: "permissions.employee",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Clients",
      name: "permissions.client",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Database Management",
      name: "permissions.database",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Ground leads",
      name: "permissions.lead",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Enquiry",
      name: "permissions.enquiry",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Invoice",
      name: "permissions.invoice",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Document formats",
      name: "permissions.format",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Salary slip",
      name: "permissions.salary",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Jobs",
      name: "permissions.job",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Forex enquiries",
      name: "permissions.forex",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Loan enquiries",
      name: "permissions.loan",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Offers",
      name: "permissions.offer",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Blogs",
      name: "permissions.blog",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
        { value: "add", label: "add" },
        { value: "edit", label: "edit" },
        { value: "delete", label: "delete" },
      ],
      required: true,
    },
    {
      label: "Job Role",
      name: "basicField.jobRole",
      type: "text",
      placeholder: "Job Role",
      required: true,
    },
    {
      label: "Job Location",
      name: "basicField.jobLocation",
      type: "select",
      placeholder: "Job Location",
      options: [
        { value: "BIHAR", label: "BIHAR" },
        { value: "DEHRADUN", label: "DEHRADUN" },
      ],
      required: true,
    },
    {
      label: "CTC",
      name: "basicField.ctc",
      type: "text",
      placeholder: "CTC",
      required: true,
    },
    {
      label: "PAN Card Number",
      name: "basicField.pan",
      type: "text",
      placeholder: "PAN Card Number",
      required: true,
    },
    {
      label: "Aadhar Card Number",
      name: "basicField.aadhar",
      type: "text",
      placeholder: "Aadhar Card Number",
      required: true,
    },
    {
      label: "Address",
      name: "basicField.address",
      type: "textarea",
      placeholder: "Address",
      required: true,
    },
    {
      label: "Gender",
      name: "basicField.gender",
      type: "select",
      options: [
        { value: "Male", label: "Male" },
        { value: "Female", label: "Female" },
        { value: "Other", label: "Other" },
      ],
      required: true,
    },
    {
      label: "Status",
      name: "basicField.status",
      type: "select",
      options: [
        { value: "ACTIVE", label: "Active" },
        { value: "INACTIVE", label: "Inactive" },
      ],
      required: true,
    },
    {
      label: "Joining Date",
      name: "basicField.doj",
      type: "date",
      placeholder: "Joining Date",
      required: true,
    },
    {
      label: "Last Working Date (if applicable)",
      name: "basicField.lwd",
      type: "date",
      placeholder: "Last Working Date",
      required: false,
    },

    {
      label: "Role",
      name: "basicField.role",
      type: "select",
      options: [
        { value: "ADMIN", label: "admin" },
        { value: "EMPLOYEE", label: "employee" },
      ],
      required: true,
    },
    {
      label: "Profile picture ",
      name: "basicField.profilePic",
      type: "file",
      required: true,
    },

    {
      label: "Bank Account name",
      name: "bankField.bankName",
      type: "text",
      required: true,
    },
    {
      label: "Bank Account number",
      name: "bankField.bankAccountNumber",
      type: "text",
      required: true,
    },
    {
      label: "IFSC code",
      name: "bankField.ifscCode",
      type: "text",
      required: true,
    },
    {
      label: "Bank Passbook",
      name: "bankField.passbook",
      type: "file",
    },
    {
      label: "Aadhar Document ",
      name: "docField.adharDocument",
      type: "file",
      required: true,
    },
    {
      label: "PAN Document ",
      name: "docField.panDocument",
      type: "file",
      required: true,
    },
    {
      label: "10th Marksheet ",
      name: "docField.tenthMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "12th Marksheet ",
      name: "docField.twelvethMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "UG Marksheet ",
      name: "docField.ugMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "PG Marksheet ",
      name: "docField.pgMarksheet",
      type: "file",
      required: true,
    },
    {
      label: "Last Company salary slip ",
      name: "docField.salarySlip",
      type: "file",
      required: true,
    },
    {
      label: "Last Company Experience letter ",
      name: "docField.expLetter",
      type: "file",
      required: true,
    },
    {
      label: "Last Company Offer letter ",
      name: "docField.offerLetter",
      type: "file",
      required: true,
    },
    {
      label: "Last Company Internship Certificate (if applicable)",
      name: "docField.intershipcert",
      type: "file",
    },
    {
      label: "Resume ",
      name: "docField.resume",
      type: "file",
      required: true,
    },
    {
      label: "Other Documents ",
      name: "docField.otherdoc",
      type: "file",
      required: true,
    },
/*     {
      label: "Europass Email address",
      name: "companyField.email",
      type: "text",
      required: true,
    }, */
    {
      label: "Europass Contract",
      name: "companyField.contract",
      type: "file",
      required: true,
    },
    {
      label: "Europass Offer letter",
      name: "companyField.offerLetter",
      type: "file",
      required: true,
    },
    {
      label: "Europass ID",
      name: "companyField.idCard",
      type: "file",
      required: true,
    },
    {
      label: "Europass Relieving letter",
      name: "companyField.relievingLetter",
      type: "file",
      required: true,
    },
    {
      label: "Europass Experience letter",
      name: "companyField.expLetter",
      type: "file",
      required: true,
    },
    {
      label: "Europass Salary slip",
      name: "companyField.salarySlip",
      type: "file",
      required: true,
    },
  ];

  useEffect(() => {
    const fetchEmployeeData = async () => {
      if (id) {
        try {
          const response = await apiClient.get(`/api/employees?id=${id}`);
          setInitialData(response.data);
          setLoading(false); // Set loading to false when data is fetched
        } catch (error) {
          console.error("Error fetching employee data:", error);
          setLoading(false); // Set loading to false if there was an error
        }
      } else {
        setLoading(false); // Set loading to false if no id is found
      }
    };
    fetchEmployeeData();
  }, []);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
    setFormSubmitting(true); 
    try {
      if (id) {
        delete data._id;
      }
      const payload = data;
      const method = "PUT";
      const url = `/api/employees?id=${id}`;
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Form Data Submitted Successfully:", result);
        router.push("/employee");
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };
if(loading){
  return <Loader />
}
  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>

      <AddEdit
        fields={employeeFields}
        initialData={initialData}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
};
const EmployeeEditPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EmployeeEditPageContent />
    </Suspense>
  );
};
export default EmployeeEditPage;
