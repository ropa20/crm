"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import {
  Upload,
  Loader2,
  FileText,
  MessageSquare,
  ArrowLeft,
} from "lucide-react";
import { formatDateTime } from "@/app/utils/helperFunc";
import { uploadS3FilePrivate } from "@/app/utils/methods";

export default function UserEditPage() {
  const { id } = useParams();
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [paidOrders, setPaidOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [appAttachment, setAppAttachment] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // ---------------- FETCH ----------------
  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get(`/api/users/${id}/summary`);

        setUser(res.data.user);
        setPaidOrders(res.data.pendindOrders || []);

        // 🔥 NORMALIZE STATUS
        const normalizedApps = (res.data.applications || []).map((app: any) => {
          if (!app.status) {
            if (!app.data || Object.keys(app.data).length === 0) {
              app.status = "draft";
            } else {
              app.status = "in_progress";
            }
          }
          return app;
        });

        setApplications(normalizedApps);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // ---------------- MAP PRODUCT TITLE ----------------
  const getProductTitle = (app: any) => {
    const order = paidOrders.find((o) => o._id === app.orderId);
    const item = order?.items?.find((i: any) => i._id === app.itemId);
    return item?.title || app.productId;
  };

  // ---------------- UPDATE STATUS ----------------
  const updateStatus = async (appId: string, status: string) => {
    try {
      await apiClient.put(`/api/application/${appId}`, { status });

      setApplications((prev) =>
        prev.map((app) => (app._id === appId ? { ...app, status } : app)),
      );
    } catch (err) {
      console.error("Status update failed", err);
    }
  };

  // ---------------- ADD REMARK ----------------
  const addRemark = async (appId: string, remark: string) => {
    if (!remark.trim()) return;

    try {
      await apiClient.put(`/api/application/${appId}`, {
        remark,
        status: "in_progress",
      });

      setApplications((prev) =>
        prev.map((app) =>
          app._id === appId
            ? {
                ...app,
                status: "in_progress",
                remarks: [
                  ...(app.remarks || []),
                  {
                    text: remark,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : app,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- ADD ATTACHMENT ----------------
  const addAttachment = async (appId: string) => {
    if (!appAttachment.trim()) return;

    try {
      await apiClient.put(`/api/application/${appId}`, {
        attachment: appAttachment,
        status: "in_progress",
      });
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- FILE UPLOAD ----------------
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const url = await uploadS3FilePrivate(file);
      if (!url) throw new Error("File upload failed");

      setAppAttachment(url);
    } catch (err: any) {
      console.error("Failed to upload:", err);
      setError(err.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="container">
      {/* HEADER */}
      <button
        onClick={() => router.back()}
        className="flex items-center text-slate-500 hover:text-slate-800 text-sm font-medium"
      >
        <ArrowLeft size={16} className="mr-2 my-5" /> Back
      </button>

      <div className="bg-white rounded-2xl p-6 shadow-sm border">
        <h1 className="text-2xl font-bold text-slate-900">
          {user?.name || "User"}
        </h1>
        <p className="text-sm text-slate-500">{user?.phoneNumber}</p>
      </div>

      {/* APPLICATIONS */}
      <div className="space-y-5 my-5">
        {applications.map((app) => (
          <div
            key={app._id}
            className="bg-white border rounded-2xl p-5 shadow-sm"
          >
            {/* HEADER */}
            <div className="flex justify-between items-start gap-4">
              <div>
                <h2 className="font-semibold text-slate-800">
                  {getProductTitle(app)}
                </h2>

                <span
                  className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase ${
                    app.status === "processed"
                      ? "bg-emerald-100 text-emerald-600"
                      : app.status === "in_progress"
                        ? "bg-blue-100 text-blue-600"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {app.status}
                </span>
              </div>

              {/* STATUS DROPDOWN */}
              <select
                value={app.status}
                onChange={(e) => updateStatus(app._id, e.target.value)}
                className="text-xs border rounded-lg px-2 py-1"
              >
                <option value="draft">Draft</option>
                <option value="in_progress">In Progress</option>
                <option value="processed">Processed</option>
              </select>
            </div>

            {/* FORM DATA */}
            <div className="mt-4 text-sm text-slate-600">
              {Object.entries(app.data || {})
                .slice(0, 4)
                .map(([k, v]) => (
                  <div key={k}>
                    <span className="font-medium">{k}: </span>
                    {String(v)}
                  </div>
                ))}
            </div>

            {/* FILE UPLOAD */}
            <div className="mt-5">
              <p className="text-xs text-slate-400 mb-2 flex gap-1">
                <Upload size={14} /> Upload File
              </p>

              <input type="file" onChange={handleFileSelect} />

              <button
                className="bg-deepblue text-white px-3 py-1 mt-2 rounded"
                onClick={() => addAttachment(app._id)}
              >
                Save
              </button>
            </div>

            {/* REMARKS */}
            <div className="mt-5">
              <p className="text-xs text-slate-400 mb-2 flex gap-1">
                <MessageSquare size={14} /> Remarks
              </p>

              <RemarkBox onAdd={(text) => addRemark(app._id, text)} />

              <div className="mt-3 space-y-2">
                {app?.remarks?.map((r: any, i: number) => (
                  <div
                    key={i}
                    className="text-sm bg-slate-50 border px-3 py-2 rounded"
                  >
                    {r.text} - {formatDateTime(r.createdAt)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RemarkBox({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState("");

  return (
    <div className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add remark..."
        className="flex-1 border rounded px-3 py-1 text-sm"
      />
      <button
        onClick={() => {
          if (!text.trim()) return;
          onAdd(text);
          setText("");
        }}
        className="bg-deepblue text-white px-3 rounded text-sm"
      >
        Add
      </button>
    </div>
  );
}
