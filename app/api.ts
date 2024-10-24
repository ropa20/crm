"use client";
import axios from "axios";

// Function to handle API requests
const apiRequest = async (
  url: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  data?: any
) => {
  const token = localStorage.getItem("token"); // Replace with your logic for retrieving the token

  const config = {
    method,
    url,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    data, // Attach data for POST and PUT requests
  };

  try {
    const response = await axios(config);
    return response.data; // Return the response data
  } catch (error) {
    // Handle the error appropriately
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.message || "An error occurred");
    } else {
      throw new Error("Network error");
    }
  }
};

export default apiRequest;
