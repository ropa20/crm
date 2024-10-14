"use client";
import { useState } from "react";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";

const data = [
  {
    id: 1,
    name: "Jane Doe",
    mobile: "6777667788",
    email: "jane.doe@gmail.com",
    office: "Bihar",
    time: "5 pm",
    action: "Spam",
  },
  {
    id: 2,
    name: "John Smith",
    mobile: "1238899778",
    email: "johnsmith22@gmail.com",
    office: "Dehradun",
    time: "5 pm",
    action: "Spam",
  },
  // Add more data here if necessary
];

const EmployeePage = () => {
  const router = useRouter();

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleView = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/employee/${item.id}`);
  };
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
        <Table handleView={handleView} data={data} />
      </div>
    </div>
  );
};

export default EmployeePage;
