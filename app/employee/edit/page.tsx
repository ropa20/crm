"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";

const EmployeeEditPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState(null);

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
      label: "Mobile",
      name: "basicField.phoneNumber",
      type: "text",
      placeholder: "Mobile",
      required: true,
    },
    {
      label: "Permissions",
      name: "basicField.permissions",
      type: "multiselect",
      options: [
        { value: "dashboard", label: "Dashboard" },
        { value: "employee", label: "Employees" },
        { value: "client", label: "Clients" },
        { value: "enquiry", label: "Enquiries" },
        { value: "database", label: "Database" },
        { value: "offer", label: "Offers" },
        { value: "job", label: "Jobs" },
        { value: "forex", label: "Forex" },
        { value: "loan", label: "Loan" },
        { value: "paid", label: "Paid" },
        { value: "blog", label: "Blogs" },
        { value: "counselling", label: "Counselling" },
        { value: "format", label: "Formats" },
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
      label: "Username",
      name: "basicField.username",
      type: "text",
      placeholder: "Username",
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
      label: "Experience letter ",
      name: "docField.expLetter",
      type: "file",
      required: true,
    },
    {
      label: "Resume ",
      name: "docField.resume",
      type: "file",
      required: true,
    },
    {
      label: "Europass Email address",
      name: "companyField.email",
      type: "text",
      required: true,
    },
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
        const response = await axios.get(`/api/employees?id=${id}`);
        setInitialData(response.data);
        console.log(response.data);
      }
    };
    fetchEmployeeData();
  }, []);

  const handleFormSubmit = async (data: { [key: string]: any }) => {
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
