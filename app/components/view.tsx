import React, { useState } from 'react';
import { FaEye, FaTrash } from 'react-icons/fa'; // Icons for view and delete
/* import ViewPage from './ViewPage'; */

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
];

/* const TableRow = ({ item, onView }) => (
  <tr className="border-b">
    <td className="py-2 px-4">{item.name}</td>
    <td className="py-2 px-4">{item.mobile}</td>
    <td className="py-2 px-4">{item.email}</td>
    <td className="py-2 px-4">{item.office}</td>
    <td className="py-2 px-4">{item.time}</td>
    <td className="py-2 px-4">
      <span className="text-orange-500">{item.action}</span>
    </td>
    <td className="py-2 px-4 flex space-x-4">
      <button onClick={() => onView(item)}>
        <FaEye className="text-blue-500" />
      </button>
      <button>
        <FaTrash className="text-red-500" />
      </button>
    </td>
  </tr>
); */

const Table = () => {
  const [selectedItem, setSelectedItem] = useState(null);

/*   const handleView = (item) => {
    setSelectedItem(item); 
  }; */

  const handleCloseView = () => {
    setSelectedItem(null); // Close the detail view
  };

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
            <th className="py-2 px-4">Action</th>
          </tr>
        </thead>
        {/* <tbody>
          {data.map((item) => (
            <TableRow key={item.id} item={item} onView={handleView} />
          ))}
        </tbody> */}
      </table>

      {/* Render ViewPage component when an item is selected */}
     {/*  {selectedItem && <ViewPage item={selectedItem} onClose={handleCloseView} />} */}
    </div>
  );
};

export default Table;
