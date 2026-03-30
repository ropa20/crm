"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import {
  Trash2,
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
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [appAttachment, setAppAttachment] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // ---------------- FETCH ----------------
  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get(`/api/users/${id}/summary`);
        setUser(res.data.user);
        setApplications(res.data.applications || []);
        setPaidOrders(res.data.pendindOrders || []);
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

  // ---------------- ADD REMARK ----------------
  const addRemark = async (appId: string, remark: string) => {
    if (!remark.trim()) return;

    try {
      await apiClient.put(`/api/application/${appId}`, {
        remark,
      });

      setApplications((prev) =>
        prev.map((app) =>
          app._id === appId
            ? {
                ...app,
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
  const addAttachment = async (appId: string) => {
    if (!appAttachment.trim()) return;

    try {
      await apiClient.put(`/api/application/${appId}`, {
        attachment: appAttachment,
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

      // ✅ File uploaded successfully - no SMS needed
      console.log("✅ File uploaded:", url);
    } catch (err: any) {
      console.error("Failed to upload:", err);
      setError(err.message || "Upload failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // ---------------- DELETE ----------------
  const deleteApplication = async (appId: string) => {
    if (!confirm("Delete this application?")) return;

    try {
      await apiClient.delete(`/api/application?id=${appId}`);
      setApplications((prev) => prev.filter((a) => a._id !== appId));
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- FILTER ONLY PAID APPLICATIONS ----------------
  //   const paidApplications = useMemo(() => {
  //     return applications.filter((app) =>
  //       paidOrders.some((o) => o._id === app.orderId),
  //     );
  //   }, [applications, paidOrders]);

  if (loading)
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="container">
      {/* USER HEADER */}
      <button
        onClick={() => router.back()}
        className="flex items-center text-slate-500 hover:text-slate-800 transition-colors text-sm font-medium"
      >
        <ArrowLeft size={16} className="mr-2 my-5" /> Back to User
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
            className="bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition"
          >
            {/* HEADER */}
            <div className="flex justify-between items-start">
              <div>
                <h2 className="font-semibold text-slate-800">
                  {getProductTitle(app)}
                </h2>
                <p className="text-xs text-slate-400 mt-1">{app.status}</p>
              </div>

              <button
                onClick={() => deleteApplication(app._id)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
              >
                <Trash2 size={18} />
              </button>
            </div>

            {/* FORM DATA PREVIEW */}
            <div className="mt-4 text-sm text-slate-600 space-y-1">
              {Object.entries(app.data || {})
                .slice(0, 4)
                .map(([k, v]) => (
                  <div key={k}>
                    <span className="font-medium capitalize">{k}: </span>
                    {String(v)}
                  </div>
                ))}
            </div>

            {/* FILE UPLOAD */}
            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1">
                <Upload size={14} /> Upload Files
              </p>

              <input
                type="file"
                onChange={(e) => handleFileSelect(e)}
                className="text-sm"
              />

              {uploadingId === app._id && (
                <Loader2 className="animate-spin mt-2" size={16} />
              )}

              <div className="mt-3 space-y-1">
                {app.files?.map((f: any, i: number) => (
                  <a
                    key={i}
                    href={f.url}
                    target="_blank"
                    className="flex items-center gap-2 text-blue-600 text-sm"
                  >
                    <FileText size={14} /> {f.name}
                  </a>
                ))}
              </div>
              <button
                className="bg-deepblue text-white px-4 py-2 rounded-lg text-sm"
                onClick={() => addAttachment(app._id)}
              >
                Save
              </button>
            </div>

            {/* REMARKS */}
            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1">
                <MessageSquare size={14} /> Remarks
              </p>

              <RemarkBox onAdd={(text) => addRemark(app._id, text)} />

              <div className="mt-3 space-y-2">
                {app?.remarks?.map((r: any, i: number) => (
                  <div
                    key={i}
                    className="text-sm bg-slate-50 border px-3 py-2 rounded-lg"
                  >
                    {r?.text} -{formatDateTime(r?.createdAt)}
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
        className="flex-1 border rounded-lg px-3 py-2 text-sm"
      />
      <button
        onClick={() => {
          if (!text.trim()) return;
          onAdd(text);
          setText("");
        }}
        className="bg-deepblue text-white px-4 rounded-lg text-sm"
      >
        Add
      </button>
    </div>
  );
}
