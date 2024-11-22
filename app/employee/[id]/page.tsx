"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const employeeFields = [
  {
    label: "Name",
    value: "basicField.name",
    type: "text",
  },
  {
    label: "Email",
    value: "basicField.email",
    type: "text",
  },
  {
    label: "Mobile",
    value: "basicField.phoneNumber",
    type: "text",
  },
  {
    label: "Permissions",
    value: "basicField.permissions",
    type: "array",
  },
  {
    label: "Job Role",
    value: "basicField.jobRole",
    type: "text",
  },
  {
    label: "Job Location",
    value: "basicField.jobLocation",
    type: "text",
  },
  {
    label: "CTC",
    value: "basicField.ctc",
    type: "text",
  },
  {
    label: "PAN Card Number",
    value: "basicField.pan",
    type: "text",
  },
  {
    label: "Aadhar Card Number",
    value: "basicField.aadhar",
    type: "text",
  },
  {
    label: "Address",
    value: "basicField.address",
    type: "textarea",
  },
  {
    label: "Gender",
    value: "basicField.gender",
    type: "text",
  },
  {
    label: "status",
    value: "basicField.status",
    type: "text",
  },
  {
    label: "Joining Date",
    value: "basicField.doj",
    type: "text",
  },
  {
    label: "Last Working Date (if application)",
    value: "basicField.lwd",
    type: "text",
  },
  {
    label: "Username",
    value: "basicField.username",
    type: "text",
  },
  {
    label: "Password",
    value: "basicField.password",
    type: "text",
  },
  {
    label: "Role",
    value: "basicField.role",
    type: "text",
  },
  {
    label: "Profile picture ",
    value: "basicField.profilePic",
    type: "file",
  },
  {
    label: "Bank Account name",
    value: "bankField.bankName",
    type: "text",
  },
  {
    label: "Bank Account number",
    value: "bankField.bankAccountNumber",
    type: "text",
  },
  {
    label: "IFSC code",
    value: "bankField.ifscCode",
    type: "text",
  },
  {
    label: "Aadhar Document ",
    value: "docField.adharDocument",
    type: "file",
  },
  {
    label: "PAN Document ",
    value: "docField.panDocument",
    type: "file",
  },
  {
    label: "10th Marksheet ",
    value: "docField.tenthMarksheet",
    type: "file",
  },
  {
    label: "12th Marksheet ",
    value: "docField.twelvethMarksheet",
    type: "file",
  },
  {
    label: "UG Marksheet ",
    value: "docField.ugMarksheet",
    type: "file",
  },
  {
    label: "PG Marksheet ",
    value: "docField.pgMarksheet",
    type: "file",
  },
  {
    label: "Last Company salary slip ",
    value: "docField.salarySlip",
    type: "file",
  },
  {
    label: "Experience letter ",
    value: "docField.expLetter",
    type: "file",
  },
  {
    label: "Resume ",
    value: "docField.resume",
    type: "file",
  },
  {
    label: "Europass Email address",
    value: "companyField.email",
    type: "text",
  },
  {
    label: "Europass Contract",
    value: "companyField.contract",
    type: "file",
  },
  {
    label: "Europass Offer letter",
    value: "companyField.offerLetter",
    type: "file",
  },
  {
    label: "Europass ID",
    value: "companyField.idCard",
    type: "file",
  },
  {
    label: "Europass Relieving letter",
    value: "companyField.relievingLetter",
    type: "file",
  },
  {
    label: "Europass Experience letter",
    value: "companyField.expLetter",
    type: "file",
  },
  {
    label: "Europass Salary slip",
    value: "companyField.salarySlip",
    type: "file",
  },
];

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
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex items-center lg:gap-5 gap-1 pt-5 bg-deepblue text-white px-5 rounded-lg pb-4">
        <img
          src={selectedItem?.basicField?.profilePic}
          alt={selectedItem?.basicField?.name}
          className="lg:w-32 lg:h-32 w-14 h-14 rounded-full border-4 border-deepblue"
        />

        <div className="">
          <h2 className="lg:text-2xl text-white font-semibold mb-2">
            {selectedItem?.basicField?.name}
          </h2>
          <p className="text-gray-300 lg:text-lg text-[10px]">
            {selectedItem?.basicField?.role}
          </p>
        </div>
      </div>
      {selectedItem ? (
        <View
          item={selectedItem}
          // @ts-ignore
          fields={employeeFields}
          handleEdit={handleEdit}
        />
      ) : (
        <p>No employee found</p>
      )}
    </div>
  );
};
export default EmployeeViewPage;
