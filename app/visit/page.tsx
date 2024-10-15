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
    mobile: "6777667788",
    email: "jane.doe@gmail.com",
    date: "11/02/24",
    slot: "45 mins",
    address: "Dehradun",
    action: "Contacted",
  },
  {
    id: 2,
    name: "John Smith",
    mobile: "1238899778",
    email: "johnsmith22@gmail.com",
    date: "11/02/24",
    slot: "45 mins",
    address: "Bihar",
    action: "Pending",
  },
  // Add more data here if necessary
];

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Mobile", accessor: "mobile" },
  { header: "Email", accessor: "email" },
  { header: "Date", accessor: "date" },
  { header: "Slot", accessor: "slot" },
  { header: "Address", accessor: "address" },
  { header: "Action", accessor: "action" },
];

const VisitPage = () => {
  const router = useRouter();

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleView = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/visit/${item.id}`);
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
        <div className="text-3xl text-deepblue">Visit Enqueries</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/visit/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Visit
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={data} columns={columns} actions={renderActions} />
      </div>
    </div>
  );
};

export default VisitPage;
