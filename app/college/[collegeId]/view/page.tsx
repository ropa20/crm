"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";

const CollegeTable = () => {
  const params = useParams();
  const { collegeId } = params;
  const router = useRouter();
  const [college, setCollege] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [expandedSubCourse, setExpandedSubCourse] = useState<string | null>(null);

  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const response = await fetch(`/api/college?id=${collegeId}`);
        const data = await response.json();
        setCollege(data?.[0]);
      } catch (error) {
        console.error("Error fetching colleges:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchColleges();
  }, []);

  const toggleCourse = (courseId: string) => {
    setExpandedCourse(expandedCourse === courseId ? null : courseId);
  };

  const toggleSubCourse = (subCourseId: string) => {
    setExpandedSubCourse(expandedSubCourse === subCourseId ? null : subCourseId);
  };
  function convertToSpaceSeparated(input:any) {
    console.log(input);
    if(input === "tuitionFee" || input === "totalFee")
      return input.replace(/([a-z])([A-Z])/g, '$1 $2') + " (per year)";
    return input.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-lg font-medium text-gray-600">Loading colleges...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex flex-col gap-6">
        <div key={college._id} className="border rounded-lg p-4 shadow-sm bg-white space-y-4">
          {/* College Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Image
              src="/university.png"
              alt={`${college.name} Logo`}
              width={200}
              height={200}
            />
            <div>
              <h2 className="text-lg font-semibold text-gray-800">{college.name}</h2>
              <p className="text-sm text-gray-500">{college.country}</p>
              <p className="text-sm text-gray-500">
                {college.state && college.state + ","} {college.city && college.city}
              </p>
            </div>
          </div>

          {/* Courses Section */}
          <div className="space-y-6">
            {college?.courses?.map((course: any) => (
              <div key={course.courseId} className="space-y-4">
                {/* Course Header */}
                <div
                  className="p-4 border text-white bg-gradient-to-r from-green-500 to-green-700 rounded-lg cursor-pointer flex items-center justify-between"
                  onClick={() => toggleCourse(course.courseId)}
                >
                  <h3 className="text-lg font-medium">{course.name}</h3>
                  <span>{expandedCourse === course.courseId ? "▼" : "▶"}</span>
                </div>

                {/* Course Details Table */}
                {expandedCourse === course.courseId && (
                  <div className="p-4 rounded-lg">
                    <table className="table-auto w-full text-left border-collapse bg-gray-50 rounded-lg p-5">
                      <tbody>
                        {Object.entries(course)
                          .filter(
                            ([key]) =>
                              !["courseId", "name", "subcourses", "courses"].includes(key)
                          )
                          .map(([key, value]) => (
                            (key !=="stream" &&<tr key={key}>
                              <td className="border-b p-5 capitalize font-medium text-gray-700">
                              {
                               ( key.includes("semester") 
                                  ? `semester ${parseInt(key.replace("semester", "")) + 1} fee` 
                                  : convertToSpaceSeparated(key))
                              }
                              </td>
                              {/* @ts-ignore */}
                              <td className="border-b p-5 text-gray-600">{value}</td>
                            </tr>)
                          ))}
                      </tbody>
                    </table>

                    {/* Subcourses Section */}
                    {course?.subcourses?.length > 0 && (
                      <div className="mt-4 space-y-4">
                        {course.subcourses.map((subCourse: any) => (
                          <div key={subCourse.subCourseId} className="space-y-2">
                            <div
                              className="p-3 border bg-gray-200 rounded-lg cursor-pointer flex items-center justify-between"
                              onClick={() => toggleSubCourse(subCourse.subCourseId)}
                            >
                              <h4 className="text-md font-medium text-gray-800">
                                {subCourse.name}
                              </h4>
                              <span>
                                {expandedSubCourse === subCourse.subCourseId ? "▼" : "▶"}
                              </span>
                            </div>

                            {/* Subcourse Details Table */}
                            {expandedSubCourse === subCourse.subCourseId && (
                              <div className="p-3">
                                <table className="table-auto w-full text-left border-collapse">
                                  <tbody>
                                    {Object.entries(subCourse)
                                      .filter(([key]) =>
                                        !["subCourseId", "name"].includes(key)
                                      )
                                      .map(([key, value]) => (
                                        <tr key={key}>
                                          <td className="border-b p-2 capitalize font-medium text-gray-700">
                                             {convertToSpaceSeparated(key)} :
                                          </td>
                                          {/* @ts-ignore */}
                                          <td className="border-b p-2 text-gray-600">{value}</td>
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollegeTable;
