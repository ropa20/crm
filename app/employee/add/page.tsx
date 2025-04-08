"use client";
import AddEdit from "@/app/components/addedit";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { contacts } from "@/app/utils/validation.utils";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import axios from "axios";
import Loader from "@/app/components/loader";
const EmployeeAddPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [activeAccordion1, setActiveAccordion1] = useState<boolean>(false);
  const [activeAccordion2, setActiveAccordion2] = useState<boolean>(false);
  const [activeAccordion3, setActiveAccordion3] = useState<boolean>(false); 
  const [activeAccordion4, setActiveAccordion4] = useState<boolean>(false); 
  const [activeAccordion5, setActiveAccordion5] = useState<boolean>(false);     
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState<boolean>(false);

  const basicFields = [
    {
      label: "Name",
      name: "basicField.name",
      type: "text",
      placeholder: "Name",
      required: true,
    },

    {
      label: "Employee Id", 
      name: "basicField.empId", 
      type: "text", 
      placeholder: "Employee Id",
      required: true, 
    },
    {
      label: "Company Email",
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
      type: "phoneNumber",
      placeholder: "Mobile",
      required: true,
    },
    {
      label: " Parant's Contact Number",
      name: "basicField.parantNumber",
      type: "phoneNumber",
      placeholder: "Parant's Contact Number",
      required: true,
    },
    {
      label: " Emergency Contact Number",
      name: "basicField.emengencyNumber",
      type: "phoneNumber",
      placeholder: "Emergency Contact Number",
      required: true,
    },
    {
      label: "D.O.B.",
      name: "basicField.dob",
      type: "date",
      placeholder: "D.O.B",
      required: true,
    },
    {
      label: "Designation",
      name: "basicField.jobRole",
      type: "text",
      placeholder: "Designation",
      required: true,
    },
    {
      label: "Department",
      name: "basicField.department",
      type: "text",
      placeholder: "Department",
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
      label: "Personal Email id",
      name: "basicField.personalEmail",
      type: "text",
      placeholder: "Email",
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
      type: "number",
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
        // { value: "ADMIN", label: "admin" },
        { value: "EMPLOYEE", label: "employee" },
        { value: "EMPLOYEE", label: "HR" },

      ],
      required: true,
    },
    {
      label: "Give all permissions",
      name: "all",
      type: "permission",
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
      label: "Task Management",
      name: "permissions.taskmanage",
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
      label: "Ground Leads Management",
      name: "permissions.leadmanage",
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
      label: "Users",
      name: "permissions.user",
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
      label: "Colleges",
      name: "permissions.college",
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
      label: "Ground Leads",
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
      label: "Admission enquiries",
      name: "permissions.admission",
      type: "multiselect",
      options: [
        { value: "view", label: "view" },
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
      label: "Profile picture",
      name: "basicField.profilePic",
      type: "file",
      required: true,
    },
  ];
  const bankFields = [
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
      folder: "Bankpassbook",
    },
  ];
  const docFields = [
    {
      label: "Aadhar Document ",
      name: "docField.adharDocument",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",
    },
    {
      label: "PAN Document ",
      name: "docField.panDocument",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "10th Marksheet ",
      name: "docField.tenthMarksheet",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "12th Marksheet ",
      name: "docField.twelvethMarksheet",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "UG Marksheet ",
      name: "docField.ugMarksheet",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "PG Marksheet ",
      name: "docField.pgMarksheet",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "Resume ",
      name: "docField.resume",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "Last Company salary slip ",
      name: "docField.salarySlip",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "Last Company Experience letter ",
      name: "docField.expLetter",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },
    {
      label: "Last Company Internship Certificate (if applicable) ",
      name: "docField.intershipcert",
      type: "file",
      folder:"EmployeeOnbording",

    },
    {
      label: "Last Company Offer letter",
      name: "docField.offerLetter",
      type: "file",
      required: true,
      folder:"EmployeeOnbording",

    },

    {
      label: "Other Documents ",
      name: "docField.otherdoc",
      type: "file",
      folder:"EmployeeOnbording",

    },
  ];
  const companyFields = [
   
    {
      label: "Company Contract",
      name: "companyField.contract",
      type: "file",
      required: true,
      folder: "EmployeeEuropassDocuments",
    },
    {
      label: "Internship Certificate ",
      name: "docField.intershipcert",
      type: "file",
      folder: "EmployeeEuropassDocuments",

    },
    {
      label: "Company Offer letter",
      name: "companyField.offerLetter",
      type: "file",
      required: true,
      folder: "EmployeeEuropassDocuments",

    },
    {
      label: "Company ID",
      name: "companyField.idCard",
      type: "file",
      folder: "EmployeeEuropassDocuments",

    },
    {
      label: "Relieving letter",
      name: "companyField.relievingLetter",
      type: "file",
      folder: "EmployeeEuropassDocuments",

    },
    {
      label: "Experience letter",
      name: "companyField.expLetter",
      type: "file",
      folder: "EmployeeEuropassDocuments",

    },

    {
      label: "Salary slip",
      name: "companyField.salarySlip",
      type: "file",
      folder: "EmployeeEuropassDocuments",

    },
    {
      label: "Other Documents ",
      name: "docField.otherdoc",
      type: "file",
      folder: "EmployeeEuropassDocuments",

    },
  ];
  const salaryFields = [
    {
      label: "Basic Salary",
      name: "earning.basicSalary",
      type: "number",
      required: true,
    },
    {
      label: "HRA (House Rent Allowance)",
      name: "earning.hra",
      type: "number",
    },
    {
      label: "Telephone Reimbursement",
      name: "earning.telephoneReimbursement",
      type: "number",
    },
    {
      label: "Bonus",
      name: "earning.bonus",
      type: "number",
    },
    {
      label: "LTA (Leave Travel Allowance)",
      name: "earning.lta",
      type: "number",
    },
    {
      label: "Special Allowance / Petrol Allowance",
      name: "earning.specialAllowancePetrolAllowance",
      type: "number",
    },
    {
      label: "Incentive",
      name: "earning.incentive",
      type: "number",
    },
  ];
  const taxFields = [
    {
      label: "Income Tax",
      name: "tax.incomeTax",
      type: "number",
      required: true,
    },
    {
      label: "Provident Fund",
      name: "tax.providentFund",
      type: "number",
    },
    {
      label: "Professional Tax",
      name: "tax.professionalTax",
      type: "number",
    },
  ];
  
  // Setup react-hook-form with Yup validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(contacts), // Use the Yup schema
  });

  useEffect(() => {
    const fetchContactData = async () => {
      if (id) {
        setLoading(true); // Set loading state to true before fetching
        try {
          const response = await axios.get(`/api/employees?id=${id}`);
          setInitialData(response?.data);
          setLoading(false); // Set loading to false after data is fetched
        } catch (error) {
          console.error("Error fetching employee data:", error);
          setLoading(false); // Ensure loading is set to false even on error
        }
      }
    
      
    };
    fetchContactData();
  }, [id, reset]);

  if(loading){
    return <Loader />
  }
  const fetchEmployeeList = async () => {
    try {
      const response = await axios.get('/api/employees');
      const employees = response.data;
      employees.forEach((employee: { basicField: { name: string; employeeId: string } }) => {
        const name = employee.basicField.name;
        const employeeId = employee.basicField.employeeId;
        console.log(`Name: ${name}, Employee ID: ${employeeId}`);
      });
    } catch (error) {
      console.error("Error fetching employee list:", error);
    }
  };
  
  // API call for personal details using POST
  const handleBasicFormSubmit = async (data: any) => {
    try {
      if (id) {
        // Handle update with employeeId if editing
        data.employeeId = employeeId; // Make sure employeeId is part of the payload
        delete data._id;
      }
  
      const payload = data;
      const method = initialData ? "PUT" : "POST"; // Use PUT for editing and POST for creating
      const url = initialData ? `/api/employees?id=${id}` : "/api/employees";
  
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
  
      if (response.ok) {
        const result = await response.json();
        setEmployeeId(result.employeeId); // Store employeeId on successful creation
        alert("Employee details added/updated successfully");
      } else {
        alert("Failed to create/update employee");
      }
    } catch (error) {
      console.error("Error creating/updating employee:", error);
    }
  };

  // API call for bank details using PUT
  const handleBankFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id
    try {
      const url = id
      ? `/api/employees?id=${id}`
      : `/api/employees?id=${employeeId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        console.log("Bank form updated successfully");
        alert("Bank form updated successfully");
        setActiveAccordion2(false);
      } else {
        console.log("Failed to update bank form");
      }
    } catch (error) {
      console.error("Error updating bank form:", error);
    }
  };

  // API call for document details using PUT
  const handleDocFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id
    try {
      const url = id
      ? `/api/employees?id=${id}`
      : `/api/employees?id=${employeeId}`;
      const response = await fetch(url, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        console.log("Documents form updated successfully");
        alert("Documents form updated successfully");
        setActiveAccordion3(false);
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
    }
  };

  // API call for company document details using PUT
  const handleCompDocFormSubmit = async (data: { [key: string]: any }) => {
    delete data._id
    try {
      const url = id
      ? `/api/employees?id=${id}`
      : `/api/employees?id=${employeeId}`;
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        console.log("Company documents form updated successfully");
        alert("Company documents form updated successfully");
        setActiveAccordion4(false);
      } else {
        console.log("Failed to update documents form");
      }
    } catch (error) {
      console.error("Error updating documents form:", error);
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
      {/* Accordion 1: Personal Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion1(true)}
        >
          <span>1. Employee Details</span>
          <span>{activeAccordion1 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion1 && (
          <div className="p-4">
            <AddEdit
              fields={basicFields}
              onSubmit={handleBasicFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 2: Bank Details */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion2(true)}
        >
          <span>2. Bank Details</span>
          <span>{activeAccordion2 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion2 && (
          <div className="p-4">
            <AddEdit
              fields={bankFields}
              onSubmit={handleBankFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 3: Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion3(true)}
        >
          <span>3. Onboarding Documents</span>
          <span>{activeAccordion3 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion3 && (
          <div className="p-4">
            <AddEdit
              fields={docFields}
              onSubmit={handleDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 4: Company Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion4(true)}
        >
          <span>4. Europass Documents</span>
          <span>{activeAccordion4 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion4 && (
          <div className="p-4">
            <AddEdit
              fields={companyFields}
              onSubmit={handleCompDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>

      {/* Accordion 5: Company Documents */}
      <div className="border-b mb-4">
        <button
          className="w-full text-left p-4 bg-gray-100 rounded-full flex items-center justify-between"
          onClick={() => setActiveAccordion5(true)}
        >
          <span>5. Salary Structure</span>
          <span>{activeAccordion5 ? "▲" : "▼"}</span>
        </button>
        {activeAccordion5 && (
          <div className="p-4">
           <span className="py-2 text-lg">Earnings</span> 
            <AddEdit
              fields={salaryFields}
              onSubmit={handleCompDocFormSubmit}
              initialData={initialData}
            />
            <span className="py-2 text-lg">Deductions</span>
            <AddEdit
              fields={taxFields}
              onSubmit={handleCompDocFormSubmit}
              initialData={initialData}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const EmployeePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EmployeeAddPage />
    </Suspense>
  );
};

export default EmployeePage;