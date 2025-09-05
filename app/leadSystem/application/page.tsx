"use client";

import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Table from "../../components/table";
import { usePersistentTab } from "../../hooks/usePersistentTab";
import Loader from "../../components/loader";

// Columns for the table (keep same as your example)
const columns = [
  { header: "Title", accessor: "serviceName" },
  { header: "Student Name", accessor: "formData.fullName" },
  { header: "Email", accessor: "email" },
  { header: "Uploaded On", accessor: "uploadedAt" },
];

type Application = {
  id?: string;
  title?: string;
  studentName?: string;
  email?: string;
  uploadedAt?: string;
  serviceName?: string;
  [k: string]: any;
};

const ApplicationsPageContent = () => {
  const [loading, setLoading] = useState(true);
  const [allApps, setAllApps] = useState<Application[]>([]);
  const [tabOptions, setTabOptions] = useState<
    { value: string; label: string }[]
  >([]);

  // usePersistentTab keeps the active tab between reloads. Use a key so it doesn't clash with other pages
  const { activeTab, changeTab } = usePersistentTab("applications:tab");

  useEffect(() => {
    let mounted = true;

    async function fetchApplications() {
      setLoading(true);
      try {
        // Use axios to call your API
        const res = await axios.get("/api/application");
        if (!mounted) return;

        const payload = res.data;
        // try to support both { applications: [...] } and raw array
        const apps: Application[] = Array.isArray(payload)
          ? payload
          : payload?.applications || payload?.data || [];

        // normalize fields and ensure uploadedAt is formatted
        const normalized: Application[] = apps.map((a: any, i: number) => ({
          id: a.id ?? a._id ?? `app_${i}`,
          title: a.title ?? a.name ?? a.documentTitle ?? "-",
          studentName: a.studentName ?? a.student_name ?? a.userName ?? "-",
          email: a.email ?? a.userEmail ?? "-",
          uploadedAt: a.uploadedAt
            ? new Date(a.uploadedAt).toISOString().split("T")[0]
            : a.createdAt
            ? new Date(a.createdAt).toISOString().split("T")[0]
            : "-",
          serviceName: a.serviceName ?? a.service_name ?? a.service ?? "Other",
          ...a,
        }));

        setAllApps(normalized);

        // derive unique service names in order of appearance
        const services = Array.from(
          new Map(
            normalized.map((a) => [a.serviceName, a.serviceName])
          ).values()
        );
        const tabs = services.map((s) => ({ value: s, label: s }));

        // fallback: if no services found, provide a default "All" tab
        if (tabs.length === 0) {
          setTabOptions([{ value: "All", label: "All" }]);
          if (!activeTab) changeTab("All");
        } else {
          //@ts-ignore
          setTabOptions(tabs);
          // initialize activeTab to first service if not set or invalid
          if (!activeTab || !tabs.some((t) => t.value === activeTab)) {
            //@ts-ignore
            changeTab(tabs[0].value);
          }
        }
      } catch (err) {
        console.error("Failed to fetch applications", err);
        // fallback: empty state
        setAllApps([]);
        setTabOptions([{ value: "All", label: "All" }]);
        if (!activeTab) changeTab("All");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchApplications();

    return () => {
      mounted = false;
    };
  }, []); // run once

  // prepare data for current active tab
  const data =
    activeTab === "All" || !activeTab
      ? allApps
      : allApps.filter((a) => a.serviceName === activeTab);

  return (
    <div className="container px-4 mt-10">
      <div className="text-lg md:text-3xl text-deepblue mb-5">Applications</div>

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

const ApplicationsPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ApplicationsPageContent />
    </Suspense>
  );
};

export default ApplicationsPage;
