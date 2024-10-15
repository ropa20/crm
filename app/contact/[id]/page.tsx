"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { useRouter } from "next/navigation";

const ContactViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const data = [
    {
      id: 1,
      name: "Jane Doe",
      mobile: "6777667788",
      email: "jane.doe@gmail.com",
      action: "Contacted",
    },
    {
      id: 2,
      name: "John Smith",
      mobile: "1238899778",
      email: "johnsmith22@gmail.com",
      action: "Spam",
    },
    // Add more data here if necessary
  ];
  const contactFields = [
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
    router.push(`/contact/add`);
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
      <View item={data[0]} fields={contactFields} handleEdit={handleEdit} />
    </div>
  );
};

export default ContactViewPage;
