"use client";
import { useState } from "react";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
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

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Role", accessor: "role" },
  { header: "Mobile", accessor: "mobile" },
  { header: "Email", accessor: "email" },
  { header: "Gender", accessor: "gender" },
];

const EmployeePage = () => {
  const router = useRouter();

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleView = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/employee/${item.id}`);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button className="h-4 w-4">
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Employees</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/employee/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Employee
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={data} columns={columns} actions={renderActions} />
      </div>
    </div>
  );
};

export default EmployeePage;
