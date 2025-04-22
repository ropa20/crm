// app/college/[collegeId]/page.tsx   (or wherever your CollegeTable lives)
"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import Loader from "@/app/components/loader";

const CollegeTable = () => {
  const { collegeId } = useParams();
  const router = useRouter();
  const [college, setCollege] = useState<any>({});
  const [loading, setLoading] = useState(false);

  // new filter states:
  const [searchTerm, setSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState("");

  // which panels are open
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [expandedSubCourse, setExpandedSubCourse] = useState<string | null>(null);

  useEffect(() => {
    const fetchCollege = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/college?id=${collegeId}`);
        const data = await res.json();
        // backend returns { colleges: [...] }
        setCollege(data.colleges?.[0] || {});
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchCollege();
  }, [collegeId]);

  // toggle handlers
  const toggleCourse = (cid: string) =>
    setExpandedCourse(expandedCourse === cid ? null : cid);
  const toggleSubCourse = (scid: string) =>
    setExpandedSubCourse(expandedSubCourse === scid ? null : scid);

  function convertToSpaceSeparated(input: string) {
    return input.replace(/([a-z])([A-Z])/g, "$1 $2");
  }

  if (loading) return <Loader />;

  // derive filtered & optionally course‑limited list
  const allCourses = college.courses || [];
  const filteredCourses = allCourses
    .filter((c: any) => 
      (!courseFilter || c.name === courseFilter) &&
      (searchTerm === "" ||
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.subcourses || []).some((sc: any) =>
          sc.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    );

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-6"
        onClick={() => router.back()}
      >
        Back
      </button>

      {/* ─── SEARCH + COURSE DROPDOWN ───────────────────────────── */}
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

      {/* ─── COLLEGE HEADER ──────────────────────────────────────── */}
      <div className="flex flex-col gap-6">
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

          {/* ─── COURSES ACCORDION ─────────────────────────────── */}
          <div className="space-y-6">
            {filteredCourses.map((course: any) => (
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
                              !["courseId", "name", "subcourses"].includes(key)
                          )
                          .map(([key, val]) => (
                            <tr key={key}>
                              <td className="border-b p-2 font-medium text-gray-700 capitalize">
                                {key.startsWith("semester")
                                  ? `Semester ${
                                      parseInt(key.replace("semester", "")) + 1
                                    } Fee`
                                  : convertToSpaceSeparated(key)}
                              </td>
                              <td className="border-b p-2 text-gray-600">
                                {val as string}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>

                    {/* ─── SUBCOURSES ACCORDION ───────────────────────── */}
                    {course.subcourses?.length > 0 && (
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
            ))}

            {filteredCourses.length === 0 && (
              <p className="text-center text-gray-500">No courses match.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollegeTable;
