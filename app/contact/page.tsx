/* const Contact = () => {
  return <div className="container"></div>;
};
export default Contact; */


import React from 'react';
import Table from '../components/view';
interface TableProps {
  userId: number;
}

const App = () => {
  const userId = 1; // You can dynamically set this ID based on user interaction or URL params

  return (
    <div className="App">
    <h1>User Details</h1>
    <Table userId={userId} />
  </div>

  );
};

export default App;