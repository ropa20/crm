"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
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

const VisitViewPage = () => {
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
      label: "Email",
      value: "email",
    },
    {
      label: "Mobile",
      value: "mobile",
    },
    {
      label: "Date",
      value: "date",
    },
    {
      label: "Slot",
      value: "slot",
      options: [{ value: "45 mins", label: "45 mins" }],
    },
    {
      label: "Address",
      value: "address",
      options: [
        { value: "BIHAR", label: "Bihar" },
        { value: "DEHRADUN", label: "Dehradun" },
        { value: "GUJRAT", label: "Gujrat" },
      ],
    },
    {
      label: "Action taken",
      value: "action",
      options: [
        { value: "CONTACTED", label: "Contacted" },
        { value: "PENDING", label: "Pending" },
        { value: "SPAM", label: "Spam" },
      ],
    },
  ];

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/visit/add`);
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

export default VisitViewPage;
