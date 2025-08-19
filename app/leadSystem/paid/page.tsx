import React from "react";
import RouteGuard from "../../components/routegaurd";

const PaidPage = () => {
  return (
    <RouteGuard requiredPermission="paid">
      <div className="container"></div>
    </RouteGuard>
  );
};

export default PaidPage;
