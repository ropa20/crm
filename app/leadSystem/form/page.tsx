"use client";

import { Suspense, useEffect, useState } from "react";
import Table from "../../components/table";
import { usePersistentTab } from "../../hooks/usePersistentTab";
import Loader from "../../components/loader";

const columns = [
  { header: "Title", accessor: "title" },
  { header: "Student Name", accessor: "studentName" },
  { header: "Email", accessor: "email" },
  { header: "Uploaded On", accessor: "uploadedAt" },
];

// Dummy data for demo
const dummyData = {
  SOP: [
    { title: "SOP - MBA", studentName: "Rahul Kumar", email: "rahul@example.com", uploadedAt: "2025-08-21" },
    { title: "SOP - MS CS", studentName: "Priya Singh", email: "priya@example.com", uploadedAt: "2025-08-20" },
  ],
  LOM: [
    { title: "LOM - Finance", studentName: "Aman Verma", email: "aman@example.com", uploadedAt: "2025-08-19" },
  ],
  LOR: [
    { title: "LOR - Professor", studentName: "Neha Sharma", email: "neha@example.com", uploadedAt: "2025-08-18" },
  ],
  CV: [
    { title: "CV - Data Science", studentName: "Arjun Patel", email: "arjun@example.com", uploadedAt: "2025-08-17" },
  ],
};

const tabOptions = [
  { value: "SOP", label: "SOP" },
  { value: "LOM", label: "LOM" },
  { value: "LOR", label: "LOR" },
  { value: "CV", label: "CV" },
];

const FormsPageContent = () => {
  const { activeTab, changeTab } = usePersistentTab("SOP");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      //@ts-ignore
      setData(dummyData[activeTab] || []);
      setLoading(false);
    }, 300); // simulate loading

    return () => clearTimeout(timer);
  }, [activeTab]);

  return (
    <div className="container px-4 mt-10">
      <div className="text-lg md:text-3xl text-deepblue mb-5">Forms</div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 md:gap-5 mb-8">
        {tabOptions.map((tab) => (
          <div
            key={tab.value}
            onClick={() => changeTab(tab.value)}
            className={`cursor-pointer px-3 py-2 md:px-4 md:py-3 rounded-lg shadow-md transition-colors duration-200 text-xs md:text-sm ${
              activeTab === tab.value
                ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
          >
            <span className="font-semibold">{tab.label}</span>
          </div>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <Loader />
      ) : (
        <Table
          data={data}
          columns={columns}
          actions={() => <></>} // no actions
          pagination="none"
        />
      )}
    </div>
  );
};

const FormsPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <FormsPageContent />
    </Suspense>
  );
};

export default FormsPage;
