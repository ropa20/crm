"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
const data = [
  {
    id: 1,
    name: "Jane Doe",
    role: "Human Resource",
    mobile: "6777667788",
    email: "jane.doe@gmail.com",
    pancardno: "ABCDE1234F",
    aadharno: "123456789012",
    address: "123 Main St, New York",
    username: "janedoe",
    password: "password123", // Should not be displayed in a real app
    gender: "Female",
    adhaardoc: "Aadhaar_doc_1.pdf",
  },
  {
    id: 2,
    name: "John Smith",
    role: "Developer",
    mobile: "1238899778",
    email: "johnsmith22@gmail.com",
    pancardno: "XYZ12345P",
    aadharno: "987654321098",
    address: "456 Oak St, London",
    username: "johnsmith22",
    password: "mypassword456", // Should not be displayed in a real app
    gender: "Male",
    adhaardoc: "Aadhaar_doc_2.pdf",
  },
  // Add more data here if necessary
];

const fields = [
  { label: "Name", value: "name" },
  { label: "Role", value: "role" },
  { label: "Mobile", value: "mobile" },
  { label: "Email", value: "email" },
  { label: "Gender", value: "gender" },
  { label: "Address", value: "address" },
  { label: "Aadhaar number", value: "aadharno" },
  { label: "Pancard number", value: "pancardno" },
  { label: "Username", value: "username" },
  { label: "Password", value: "password" },
];
const EmployeeViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleEdit = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/employee/add`);
  };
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
      <View item={data[0]} fields={fields} handleEdit={handleEdit} />
    </div>
  );
};

export default EmployeeViewPage;
