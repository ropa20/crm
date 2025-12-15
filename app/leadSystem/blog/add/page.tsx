// app/blog/add/page.tsx
"use client";

import React, { useState, useEffect, ChangeEvent, Suspense } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import "react-quill/dist/quill.snow.css";
import axios from "axios";
import apiClient from "@/app/utils/apiClient";

const ReactQuill = dynamic(() => import("react-quill"), { ssr: false });

const BlogAddPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const blogId = searchParams.get("id");

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [date, setDate] = useState("");
  const [pictureUrl, setPictureUrl] = useState<string>("");
  const [previewSrc, setPreviewSrc] = useState<string>("");
  const [metaDesc, setMetaDesc] = useState("");
  const [category, setCategory] = useState("");
  const [desc, setDesc] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!blogId);
  const [error, setError] = useState<string | null>(null);
  const [publish, setPublish] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<string>(""); // NEW (datetime-local value)


  function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    // Convert to local, then format yyyy-MM-ddTHH:mm
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  } catch {
    return "";
  }
}

  // Fetch existing blog if editing
  useEffect(() => {
    if (!blogId) return;
    setFetching(true);
    axios
      .get(`/api/blogs?id=${blogId}`)
      .then((res) => {
        const b = res.data;
        setTitle(b.title);
        setAuthor(b.author);
        setDate(b.date.slice(0, 10));
        setPictureUrl(b.picture);
        setPreviewSrc(b.picture);
        setMetaDesc(b.metaDesc);
        setCategory(b.category);
        setDesc(b.desc);
        setContent(b.content);
        setPublish(!!b.publish);
        setScheduledAt(toDatetimeLocalValue(b.scheduledAt)); // NEW
      })
      .catch(() => setError("Failed to load blog."))
      .finally(() => setFetching(false));
  }, [blogId]);

  // File picker → S3 sign → upload → URL
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewSrc(URL.createObjectURL(file));
    try {
      const signRes = await apiClient.post("/api/auth/sign_s3", {
        fileName: file.name,
        fileType: file.type,
        folderName: "blog-images",
      });
      const { uploadURL, fileURL } = signRes.data;
      await fetch(uploadURL, { method: "PUT", body: file });
      setPictureUrl(fileURL);
    } catch {
      setError("Image upload failed.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pictureUrl) {
      setError("Please upload a featured image.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Convert datetime-local to ISO string or null
      const scheduledIso =
        scheduledAt && scheduledAt.trim()
          ? new Date(scheduledAt).toISOString()
          : null;

      const payload = { title, author, date, picture: pictureUrl, metaDesc, category, desc, content,  publish, scheduledAt: scheduledIso,  };
      if (blogId) {
        await apiClient.put(`/api/blogs?id=${blogId}`, payload);
      } else {
        await apiClient.post("/api/blogs", payload);
      }
      router.push("/leadSystem/blog");
    } catch {
      setError("Save failed.");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="text-center py-20">Loading…</div>;

  return (
    <div className="container py-8 px-4">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center text-blue-600 mb-6 hover:text-blue-800 underline"
      >
        Back
      </button>

      {/* Form Panel */}
      <div className="mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden border-2 border-naranga">
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && <p className="text-center text-red-600 font-medium">{error}</p>}

          {/* Title */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue"
              placeholder="Enter blog title"
            />
          </div>

          {/* Author & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1 text-deepblue">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue"
                placeholder="Author name"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-deepblue">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue"
              />
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">Featured Image</label>
            <div className="flex items-center gap-4">
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt="Preview"
                  className="w-24 h-24 object-cover rounded-md border-2 border-gray-200"
                />
              ) : (
                <div className="w-24 h-24 bg-gray-100 rounded-md flex items-center justify-center text-gray-400">
                  JPG/PNG
                </div>
              )}
              <label className="cursor-pointer bg-deepblue hover:bg-parrotgreen text-white px-4 py-2 rounded-lg transition">
                Upload…
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">
              Category
            </label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              required
              className="w-full border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue bg-white"
            >
              <option value="" disabled>
                Select Category
              </option>
              <option value="Test Prep & Visa">Test Prep & Visa</option>
              <option value="Admission">Admission</option>
              <option value="Scholarships">Scholarships</option>
              <option value="Latest News">Latest News</option>
              {/* add any more as needed */}
            </select>
          </div>


{/* Schedule Publish */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">
              Schedule Publish (optional)
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue"
            />
            <p className="text-xs text-slate-500 mt-1">
              Set a future date & time to auto‑publish. If this is in the future, the post stays unpublished until that time.
            </p>
          </div>

          {/* Meta Description */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">Meta Description</label>
            <textarea
              value={metaDesc}
              onChange={(e) => setMetaDesc(e.target.value)}
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue"
            />
          </div>

          {/* Short Description */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">Short Description</label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-deepblue focus:border-deepblue"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block font-semibold mb-1 text-deepblue">Content</label>
            <ReactQuill
              value={content}
              onChange={setContent}
              modules={{
                toolbar: [
                  [{ header: [1, 2, 3, false] }],
                  ["bold", "italic", "underline", "strike"],
                  [{ color: [] }, { background: [] }],
                  [{ list: "ordered" }, { list: "bullet" }],
                  ["blockquote", "code-block"],
                  [{ align: [] }],
                  ["link", "image"],
                  ["clean"],
                ],
              }}
              formats={[
                "header",
                "bold","italic","underline","strike",
                "color","background",
                "list","bullet",
                "blockquote","code-block",
                "align",
                "link","image",
              ]}
              theme="snow"
              style={{ minHeight: "300px" }}
              className="bg-white rounded-lg border border-gray-200"
            />
          </div>


          {/* Publish on Website */}
<div className="flex items-center mb-2">
  <label
    htmlFor="publish"
    className="flex items-center cursor-pointer"
  >
    <div className="relative">
      <input
        id="publish"
        type="checkbox"
        name="publish"
        checked={publish}
        onChange={(e) => setPublish(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-14 h-8 bg-gray-300 rounded-full peer peer-checked:bg-deepblue transition-colors duration-200"></div>
      <div className="dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform duration-200 peer-checked:translate-x-6"></div>
    </div>
    <span className="ml-3 text-sm font-medium text-gray-700">
      Publish on Website
    </span>
  </label>
</div>


          {/* Submit */}
          <div className="text-center">
            <button
              type="submit"
              disabled={loading}
              className="inline-block bg-deepblue text-white font-semibold px-8 py-3 rounded-full hover:bg-parrotgreen transition disabled:opacity-50"
            >
              {loading ? "Saving…" : blogId ? "Update Blog" : "Create Blog"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
const BlogAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <BlogAddPageContent />
    </Suspense>
  );
};

export default BlogAddPage;
