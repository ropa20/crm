"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Table from "@/app/components/table";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "@/app/components/deletemodel";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  {
    header: "Eligibility",
    accessor: "eligibility",
    type: "text",
  },
  {
    header: "Application Dtae",
    accessor: "applicationDate",
    type: "date",
  },
];

const CollegePage = () => {
  const router = useRouter();
  const params = useParams();
  const { collegeId } = params;
  const [course, setCourse] = useState<any>({});
  const [college, setCollege] = useState<any>({});
  const [streamCount, setStreamCount] = useState<any>(0);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);


  // Fetch college details
  const fetchCollege = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/college?id=${collegeId}`);
      const courses = response?.data?.courses || [];  
      // Add streamCount to each course
      const coursesWithStreamCount = courses?.map((course: any) => ({
        ...course,
        streamCount: course.courses?.length || 0, // Calculate streamCount
      }));
      setCourse(coursesWithStreamCount);
      setCollege(response?.data?.name); 
    } catch (err) {
      setError("Failed to load college data.");
    } finally {
      setLoading(false);
    }
  };
  

  useEffect(() => {
    if (collegeId) {
      fetchCollege();
    }
  }, [collegeId]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleDelete = async () => {  
    if (selectedItem) {
      try {
        await axios.delete(`/api/college/${collegeId}/course?id=${collegeId}`, {
          headers: { "Content-Type": "application/json" },
          data: { courseId: selectedItem?.courseId },
        });  
        setCourse((prevCourses:any) =>
          prevCourses.filter((c:any) => c.courseId !== selectedItem?.courseId)
        );
  
        setShowModal(false);
      } catch (error) {
        console.error("Failed to delete course:", error);
        setError("Failed to delete course. Please try again later.");
      }
    }
  };
  

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const handleView = (item: any) => {    
    router.push(`/college/${collegeId}/${item.courseId}`);
  };

  const handleAddCourse = () => {
    router.push(`/college/${collegeId}/addCourse`);
  };
  const handleEditCourse = (item: any) => {
    router.push(`/college/${collegeId}/addCourse?courseId=${item.courseId}`);
  };
  const renderActions = (item: any) => (
    <>
     <button className="underline hover:text-bloodred" onClick={() => handleView(item)}>
        {item?.streamCount} Streams
      </button>
      <button className="h-5 w-5 hover:text-bloodred" onClick={() => handleEditCourse(item)}>
        <FontAwesomeIcon icon={faEdit} />
      </button>
      <button
        className="h-5 w-5 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  if (loading) {
    return <div>Loading college details...</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>

      <div className="flex items-center justify-between mt-6">
        <h1 className="lg:text-3xl font-bold text-deepblue">
          {college || "College Details"}
        </h1>
        <button
          className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-900 hover:to-parrotgreen text-white px-4 py-2 rounded-lg"
          onClick={handleAddCourse}
        >
          + Add Course
        </button>
      </div>

      <div className="my-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name"
          className="border p-2 w-full lg:w-1/3 rounded-lg"
        />
      </div>

      <div className="my-6">
        {error && <div className="text-red-500">{error}</div>}
        <Table
          data={course}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
        />
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default CollegePage;
