"use client"
import React, { useState } from 'react';
import { FaEye } from 'react-icons/fa';

const data = [
  {
    id: 1,
    name: 'Jane Doe',
    mobile: '6777667788',
    email: 'jane.doe@gmail.com',
    office: 'Bihar',
    time: '5 pm',
    action: 'Spam',
  },


  
  // Add more data here if necessary
];

const Table = () => {
  const [items] = useState(data);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Function to handle the view button click
  const handleView = (item: any) => {
    setSelectedItem(item);
  };
  interface TableProps {
    userId: number;
  }
  return (
    <div className="container mx-auto p-4">
    <table className="min-w-full bg-white border-collapse">
      <thead>
        <tr className="text-left border-b">
          <th className="py-2 px-4">Name</th>
          <th className="py-2 px-4">Mobile</th>
          <th className="py-2 px-4">Email</th>
          <th className="py-2 px-4">Office</th>
          <th className="py-2 px-4">Time</th>
          <th className="py-2 px-4">Action</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item: { id: React.Key | null | undefined; name: string | number | bigint | boolean | React.ReactElement<any, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | React.ReactPortal | Promise<React.AwaitedReactNode> | null | undefined; mobile: string | number | bigint | boolean | React.ReactElement<any, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | React.ReactPortal | Promise<React.AwaitedReactNode> | null | undefined; email: string | number | bigint | boolean | React.ReactElement<any, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | React.ReactPortal | Promise<React.AwaitedReactNode> | null | undefined; office: string | number | bigint | boolean | React.ReactElement<any, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | React.ReactPortal | Promise<React.AwaitedReactNode> | null | undefined; time: string | number | bigint | boolean | React.ReactElement<any, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | React.ReactPortal | Promise<React.AwaitedReactNode> | null | undefined; }) => (
          <tr key={item.id} className="border-b">
            <td className="py-2 px-4">{item.name}</td>
            <td className="py-2 px-4">{item.mobile}</td>
            <td className="py-2 px-4">{item.email}</td>
            <td className="py-2 px-4">{item.office}</td>
            <td className="py-2 px-4">{item.time}</td>
            <td className="py-2 px-4 flex space-x-4">
              <button onClick={() => handleView(item)}>
                <FaEye className="text-blue-500" />
              </button>
              
            </td>
          </tr>
        ))}
      </tbody>
    </table>

    {/* Display selected item details */}
    {selectedItem && (
    <div className="mt-4 p-6 bg-white rounded-lg shadow-lg border border-gray-200">
  <h2 className="text-2xl font-bold mb-6 text-gray-800">
    Details for {selectedItem.name}
  </h2>

  {/* Align fields in three columns */}
  <div className="grid grid-cols-3 gap-4 mb-6">
    {/* Name */}
    <div className="flex flex-col">
      <label className="text-gray-700 font-medium">Name</label>
      <p className="text-gray-900">{selectedItem.name}</p>
    </div>
    
    {/* Email */}
    <div className="flex flex-col">
      <label className="text-gray-700 font-medium">Email</label>
      <p className="text-gray-900">{selectedItem.email}</p>
    </div>
    
    {/* Mobile */}
    <div className="flex flex-col">
      <label className="text-gray-700 font-medium">Mobile</label>
      <p className="text-gray-900">{selectedItem.mobile}</p>
    </div>
  </div>

  {/* Action dropdown */}
  <div className="flex flex-col mb-6">
  <label className="text-gray-700 font-medium" htmlFor="actionDropdown">Action</label>
  <div className="mt-2">
    <select 
      id="actionDropdown"
      className="mt-2 p-3 border border-gray-300 rounded-lg shadow-sm bg-white  focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
    >
      <option>Contacted</option>
      <option>Pending</option>
      <option>Spam</option>
    </select>
  </div>
</div>

  {/* Centered Save Changes button */}
  <div className="flex justify-center mt-6">
    <button
      className="px-6 py-2 bg-deepblue text-white rounded-full font-semibold text-center shadow transition-colors duration-200 ease-in-out"
      onClick={() => setSelectedItem(null)}
    >
      Save Changes
    </button>
  </div>
</div>
    
    )}
  </div>
  );
};

export default Table;
