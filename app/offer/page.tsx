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
    name: "OFF2323",
    off: "600",
    startDate: "11/02/24",
    endDate: "11/03/29",
  },
  {
    id: 2,
    name: "NEW222",
    off: "200",
    startDate: "11/02/24",
    endDate: "11/03/29",
  },
  // Add more data here if necessary
];

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Off", accessor: "off" },
  { header: "Validity from", accessor: "startDate" },
  { header: "Validity till", accessor: "endDate" },
];

const OfferPage = () => {
  const router = useRouter();

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const handleView = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/offer/${item.id}`);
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
        <div className="text-3xl text-deepblue">Offers</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/offer/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Offer
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={data} columns={columns} actions={renderActions} />
      </div>
    </div>
  );
};

export default OfferPage;
