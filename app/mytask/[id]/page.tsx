"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Loader from "@/app/components/loader";

const TaskViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const taskFields = [
    {
      label: "Name",
      value: "name",
    },
    {
      label: "Description",
      value: "desc",
    },
    {
      label: "Priority",
      value: "priority",
    },
    {
      label: "Status",
      value: "status",
    },
    {
      label: "Assigned to",
      value: "employee.name",
    },
    {
      label: "Assigned at",
      value: "employee.assignedAt",
    },
  ]

  const fetchTask = async (id: any) => {
    try {
      const response = await axios.get(
        `/api/tasks?id=${id}`
      );
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching task data:", error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      fetchTask(id);
    }
  }, [id]);

  if (loading) {
    return <Loader/>;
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
          //@ts-ignore
          fields={taskFields}
        />
      ) : (
        <p>No contact found</p>
      )}
    </div>
  );
};

export default TaskViewPage;
