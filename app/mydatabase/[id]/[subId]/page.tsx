"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const ContactViewPage = () => {
  const params = useParams();
  const { id, subId } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state
  const [permission, setPermission] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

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
      value: "phoneNumber",
    },
    {
      label: "State",
      value: "state",
    },
    {
      label: "Date",
      value: "date",
    },
    {
      label: "Time",
      value: "time",
    },
    {
      label: "Status",
      value: "status",
    },
    {
      label: "Looking for",
      value: "course",
    },
    {
      label: "Remark",
      value: "remark",
    },
  ];
  useEffect(() => {
    if (id) {
      fetchDatabase();
    }
  }, [id]);
  const fetchDatabase = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/database?id=${id}`);
      setPermission(response?.data?.employee?.permissions);
      console.log("database", response?.data?.employee?.permissions);
    } catch (err) {
      setError("Failed to load student database.");
    } finally {
      setLoading(false);
    }
  };
  const fetchContact = async (id: any) => {
    try {
      const response = await axios.get(
        `/api/database/student-database?id=${subId}`
      );
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching contact data:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = (item: any) => {
    setSelectedItem(item);
    router.push(`/mydatabase/${id}/edit/?id=${item._id}`);
  };
  useEffect(() => {
    if (id) {
      fetchContact(id);
    }
  }, [id]);

  if (loading) {
    return <p>Loading contact data...</p>;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      {selectedItem ? (
        <View
          item={selectedItem}
          fields={contactFields}
          handleEdit={permission.includes("edit") ? handleEdit : undefined}
        />
      ) : (
        <p>No contact found</p>
      )}
    </div>
  );
};

export default ContactViewPage;
