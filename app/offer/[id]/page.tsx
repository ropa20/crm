"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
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

const OfferViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const fields = [
    {
      label: "Name",
      value: "name",
    },
    {
      label: "Off",
      value: "off",
    },
    {
      label: "Valid from",
      value: "startDate",
    },
    {
      label: "Valid till",
      value: "endDate",
    },
  ];

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/offer/add`);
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

export default OfferViewPage;
