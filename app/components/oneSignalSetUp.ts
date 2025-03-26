"use client";
import { useEffect } from "react";
import { initializeOneSignal } from "../lib/oneSignal";

interface OneSignalSetupProps {
  employeeId: string;
}

const OneSignalSetUp: React.FC<OneSignalSetupProps> = ({ employeeId }) => {
  useEffect(() => {
    if (employeeId) {
      initializeOneSignal(employeeId);
    }
  }, [employeeId]);
  
  return null;
};

export default OneSignalSetUp;
