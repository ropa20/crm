"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import Loader from "../components/loader";  // Import the Loader component

const columns = [
    { header: "Employee", accessor: "employeeName", type: "text" },
    { header: "Salary Date", accessor: "salaryDate", type: "date" },
    { header: "Designation", accessor: "designation", type: "text" },
    { header: "Location", accessor: "location", type: "text" },
];

const SalaryPage = () => {
    const router = useRouter();
    const [salary, setSalary] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(false); // Initialized to false
    const [error, setError] = useState<string | null>(null);
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [showModal, setShowModal] = useState<boolean>(false);
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState<string>(""); // State to hold the search term

    const fetchSalary = async (search: string = "") => {
        setError(null);
        //setLoading(true); // Start loading before fetching  // Removed this line so loading start while calling api
        try {
            let url = "/api/salary";
            if (search) {
                url += `?search=${search}`;
            }
            const response = await axios.get(url);
            setSalary(response.data);
        } catch (err) {
            setError("Failed to load salary.");
        } finally {
           // setLoading(false); // End loading after fetching (success or error) // Removed this line so loading start while calling api
        }
    };

    useEffect(() => {
        const initialLoad = async () => {
            setLoading(true);
            await fetchSalary();
            setLoading(false);
        };

        initialLoad();
    }, []);

    // useEffect to handle the delayed search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchTerm !== searchQuery) { // Only fetch if the search term has changed
              setSearchQuery(searchTerm)
               setLoading(true) // Start loading before fetching
                fetchSalary(searchTerm);
                 setLoading(false); // End loading after fetching (success or error)
            }
        }, 300); // Delay in milliseconds (300ms is a good starting point)

        return () => clearTimeout(timeoutId); // Cleanup the timeout on unmount or when searchTerm changes
    }, [searchTerm]);

    const handleView = (item: any) => {
        router.push(`/salary/${item._id}`);
    };

    const handleDelete = async () => {
        if (selectedItem) {
            try {
                await axios.delete(`/api/salary?id=${selectedItem._id}`);
                setSalary((prevSalary) =>
                    prevSalary.filter((salary) => salary._id !== selectedItem._id)
                );
                setShowModal(false);
            } catch (error) {
                console.error("Error deleting salary:", error);
                setError("Failed to delete salary.");
            } finally {
                await fetchSalary();
            }
        }
    };
    const handlePdf = async (item: any) => {
        const now = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
        const createdAt = new Date(now.getTime() + istOffset);
        const payload = {
            ...item,
            download: true,
            pdfDownloadedAt: createdAt,
        };
        try {
            const response = await axios.put(
                `/api/database/student-database?id=${item._id}`,
                payload
            );
            if (response.status === 200) {
                fetchSalary(); // Fetch data for previous page
                handleDownload(item);
            }
        } catch (error) {
            console.error("Error updating status:", error);
        }
    };


    const handleDownload = async (item: any) => {
        try {
            const response = await axios.post("/api/salary/generate-pdf", { id: item._id }, {
                responseType: "blob", // Expect binary data
            });

            if (response.status === 200) {
                // Create a download link for the PDF
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement("a");
                link.href = url;
                link.setAttribute("download", `Invoice_${item.invoiceNumber}.pdf`);
                document.body.appendChild(link);
                link.click();
                link.remove();
            }
        } catch (error) {
            console.error("Error downloading PDF:", error);
        }
    };


    const handleSearch = (searchString: string) => {
        setSearchTerm(searchString); // Set the search term in state
    };

    const openDeleteModal = (item: any) => {
        setSelectedItem(item);
        setShowModal(true);
    };

    const renderActions = (item: any) => (
        <>
            {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
            <button
                className="h-5 w-5 text-bloodred"
                onClick={() => openDeleteModal(item)}
            >
                <FontAwesomeIcon icon={faTrashCan} />
            </button>
        </>
    );

    if (loading) {
        return <Loader />; // Show full-screen loader when loading is true
    }

    return (
        // <RouteGuard requiredPermission="profile">
        <div className="container">
            <div className="flex items-center justify-between px-4 mt-10">
                <div className="text-3xl text-deepblue">Salary</div>
                <div className="flex items-center w-full justify-end pr-4">
                    <Link
                        href={`/salary/add`}
                        className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
                    >
                        + Add Salary
                    </Link>
                </div>
            </div>
            <div className="my-4 flex gap-1">
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search by name email employeeid"
                    className="border p-2 w-full lg:w-1/4 rounded-lg"
                />
            </div>
            <div className="my-10 px-2">
                <Table
                    data={salary}
                    //@ts-ignore
                    columns={columns}
                    actions={renderActions}
                    handleView={handleView}
                    handlePdf={handlePdf}
                />
            </div>

            {/* Delete Modal */}
            <DeleteModal
                show={showModal}
                onClose={() => setShowModal(false)}
                onDelete={handleDelete}
            />
        </div>
        // </RouteGuard>
    );
};

export default SalaryPage;
