// app/college/[collegeId]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Loader from "@/app/components/loader";

const CollegeTable = () => {
  const { collegeId } = useParams();
  const router = useRouter();
  const [college, setCollege] = useState<any>({});
  const [loading, setLoading] = useState(false);

  // search + filter
  const [searchTerm, setSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState("");

  // accordion state
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [expandedSubCourse, setExpandedSubCourse] = useState<string | null>(null);

  useEffect(() => {
    const fetchCollege = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/college?id=${collegeId}`);
        const data = await res.json();
        setCollege(data.colleges?.[0] || {});
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchCollege();
  }, [collegeId]);

  if (loading) return <Loader />;

  const allCourses = college.courses || [];
  const filteredCourses = allCourses.filter((c: any) =>
    (!courseFilter || c.name === courseFilter) &&
    (searchTerm === "" ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.subcourses || []).some((sc: any) =>
        sc.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    )
  );

  const toggleCourse = (cid: string) =>
    setExpandedCourse(expandedCourse === cid ? null : cid);
  const toggleSubCourse = (scid: string) =>
    setExpandedSubCourse(expandedSubCourse === scid ? null : scid);

  function convertToSpaceSeparated(input: string) {
    return input.replace(/([a-z])([A-Z])/g, "$1 $2");
  }

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-6"
        onClick={() => router.back()}
      >
        Back
      </button>

      {/* Search + Filter */}
      <div className="flex flex-wrap gap-4 mb-6">
        <input
          type="text"
          placeholder="Search courses or subcourses…"
          className="border p-2 rounded-lg flex-1"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select
          className="border p-2 rounded-lg"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All Courses</option>
          {allCourses.map((c: any) => (
            <option key={c.courseId} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* College Header */}
      <div className="border rounded-lg p-4 shadow-sm bg-white space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <img
            className="md:w-1/3 rounded"
            src={college?.img || "/university.png"}
            alt={`${college?.name} Logo`}
          />
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              {college?.name}
            </h2>
            <p className="text-sm text-gray-500">{college?.country}</p>
            <p className="text-sm text-gray-500">
              {college?.state}, {college?.city}
            </p>
          </div>
        </div>
      </div>

      {/* Courses Accordion */}
      <div className="space-y-6 mt-6">
        {filteredCourses.length > 0 ? (
          filteredCourses.map((course: any) => (
            <div key={course.courseId} className="space-y-4">
              <div
                className="p-4 border text-white bg-green-600 rounded-lg cursor-pointer flex justify-between"
                onClick={() => toggleCourse(course.courseId)}
              >
                <h3 className="text-lg font-medium">{course.name}</h3>
                <span>{expandedCourse === course.courseId ? "▼" : "▶"}</span>
              </div>

              {expandedCourse === course.courseId && (
                <div className="p-4 rounded-lg bg-gray-50">
                  <table className="w-full text-left border-collapse">
                    <tbody>
                    {Object.entries(course)
                    .filter(
                      ([key]) =>
                        !["courseId", "name", "subcourses"].includes(key) &&
                        !key.endsWith("_publish")
                    )
                    .map(([key, val]) => {
                      const label = key.startsWith("semester")
                        ? `Semester Fee`
                        : convertToSpaceSeparated(key);

                      const isPublished = Boolean((course as any)[`${key}_publish`]);

                      // Format values
                      let displayValue: string = "";

                      if (Array.isArray(val)) {
                        if (val.length === 0) {
                          displayValue = "-";
                        } else if (key === "semester" && val.every(v => typeof v === "string")) {
                          // ⬅️ special case for semester array
                          displayValue = val
                            .map((s, i) => `Semester ${i + 1}: ${s}`)
                            .join(", ");
                        } else if (typeof val[0] === "object" && val[0] !== null) {
                          // Format credit/duration: [{label, value}]
                          if ("label" in val[0] && "value" in val[0]) {
                            displayValue = val.map((v: any) => v.label).join(", ");
                          }
                          // Format branches: [{location, enrollmentFee, ...}]
                          else if ("location" in val[0]) {
                            displayValue = val
                              .map((b: any) =>
                                `${b.location} (Enroll: ₹${b.enrollmentFee}, Yearly: ₹${b.totalFeePerYear}, Total: ₹${b.totalCourseFee})`
                              )
                              .join(" | ");
                          } else {
                            displayValue = val.map((v) => JSON.stringify(v)).join(", ");
                          }
                        } else {
                          displayValue = val.join(", ");
                        }
                      } else {
                        displayValue = String(val);
                      }

                      return (
                        <tr key={key}>
                          <td className="border-b p-2 font-medium text-gray-700 capitalize flex items-center gap-2">
                            <span>{label}</span>
                            {isPublished && (
                              <span
                                className="inline-block w-2 h-2 bg-green-500 rounded-full"
                                title="Published"
                              />
                            )}
                          </td>
                          <td className="border-b p-2 text-gray-600">{displayValue}</td>
                        </tr>
                      );
                    })}
                    </tbody>
                  </table>

                  {Array.isArray(course.subcourses) && course.subcourses.length > 0 && (
                    <div className="mt-4 space-y-4">
                      {course.subcourses.map((sc: any) => (
                        <div key={sc.subCourseId} className="space-y-2">
                          <div
                            className="p-3 border bg-gray-200 rounded-lg cursor-pointer flex justify-between"
                            onClick={() => toggleSubCourse(sc.subCourseId)}
                          >
                            <h4 className="font-medium">{sc.name}</h4>
                            <span>
                              {expandedSubCourse === sc.subCourseId
                                ? "▼"
                                : "▶"}
                            </span>
                          </div>

                          {expandedSubCourse === sc.subCourseId && (
                            <div className="p-3 bg-white rounded-lg">
                              <table className="w-full text-left border-collapse">
                                <tbody>
                                  {Object.entries(sc)
                                    .filter(
                                      ([k]) =>
                                        !["subCourseId", "name"].includes(k)
                                    )
                                    .map(([k, v]) => (
                                      <tr key={k}>
                                        <td className="border-b p-2 font-medium text-gray-700 capitalize">
                                          {convertToSpaceSeparated(k)}
                                        </td>
                                        <td className="border-b p-2 text-gray-600">
                                          {v as string}
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-center text-gray-500">No courses match.</p>
        )}
      </div>
    </div>
  );
};

export default CollegeTable;
