// app/coachingSystem/batch/add/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faPlus } from "@fortawesome/free-solid-svg-icons";
import apiClient from "@/app/utils/apiClient";
import Loader from "@/app/components/loader";
import RouteGuard from "@/app/components/routegaurd";

const ALLOWED_BATCHES = [
  { name: "German A1",   course: "German" },
  { name: "German A2",   course: "German" },
  { name: "German B1",   course: "German" },
  { name: "German Demo", course: "German" },
  { name: "IELTS",       course: "IELTS"  },
  // { name: "IELTS Demo",  course: "IELTS"  }  ← add this if you want separate demo batch
];

export default function AddBatchPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [existingBatches, setExistingBatches] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  // Check which batches already exist
  useEffect(() => {
    const fetchExisting = async () => {
      try {
        const res = await apiClient.get("/api/scheduling?type=batches");
        const names = res.data.map((b: any) => b.name.trim());
        setExistingBatches(names);
      } catch (err) {
        console.error("Failed to load existing batches", err);
      }
    };
    fetchExisting();
  }, []);

  const createBatch = async (batch: { name: string; course: string }) => {
    if (existingBatches.includes(batch.name)) {
      setMessage(`Batch "${batch.name}" already exists.`);
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      await apiClient.post("/api/batch", {
        name: batch.name,
        course: batch.course,
        classType: "Online",   // default – you can change later
        capacity: 25,          // default
        facultyId: null,
      });

      setMessage(`Successfully created batch: ${batch.name}`);
      // Refresh list
      setExistingBatches([...existingBatches, batch.name]);
    } catch (err: any) {
      console.error(err);
      setMessage(err.response?.data?.error || "Failed to create batch");
    } finally {
      setLoading(false);
    }
  };

  const isAllCreated = ALLOWED_BATCHES.every((b) =>
    existingBatches.includes(b.name)
  );

  return (
    <RouteGuard requiredPermission="batch">
      <div className="h-[calc(100vh-64px)] overflow-y-auto bg-gray-50 py-10 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={() => router.back()}
              className="p-3 bg-white rounded-full shadow hover:bg-gray-100 transition"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="text-gray-700" />
            </button>
            <h1 className="text-3xl font-bold text-gray-900">
              Create Initial Batches
            </h1>
          </div>

          <div className="bg-white rounded-2xl shadow border p-8">
            {message && (
              <div
                className={`p-4 rounded-xl mb-6 ${
                  message.includes("Successfully")
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {message}
              </div>
            )}

            {isAllCreated ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">🎉</div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-3">
                  All batches are already created!
                </h2>
                <p className="text-gray-600 mb-6">
                  You can now add slots to these batches from the slot management page.
                </p>
                <button
                  onClick={() => router.push("/coachingSystem/batch")}
                  className="inline-flex items-center px-6 py-3 bg-deepblue text-white rounded-xl font-medium hover:bg-deepblue/90 transition"
                >
                  Go to Batch List
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-gray-600">
                  Click the buttons below to create the required batches. You can only create each batch once.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {ALLOWED_BATCHES.map((batch) => {
                    const alreadyExists = existingBatches.includes(batch.name);
                    return (
                      <button
                        key={batch.name}
                        onClick={() => createBatch(batch)}
                        disabled={alreadyExists || loading}
                        className={`
                          p-6 rounded-xl border-2 text-left transition-all
                          ${
                            alreadyExists
                              ? "bg-green-50 border-green-200 cursor-default"
                              : "border-gray-200 hover:border-deepblue hover:shadow-md active:scale-[0.98]"
                          }
                        `}
                      >
                        <div className="font-semibold text-lg mb-1">
                          {batch.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          {alreadyExists ? "✓ Already created" : "Click to create"}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4">
                  {loading && (
                    <div className="flex items-center justify-center gap-3 text-gray-600">
                      <Loader  />
                      <span>Creating batch...</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}