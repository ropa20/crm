export const checkButtonVisibility = (
  permissions: Record<string, string[]> | "all",
  tab: string,
  action: "add" | "edit" | "delete" | "view"
): boolean => {
  if (permissions === "all") {
    return true; // Allow access to all actions if "all" permission is granted
  }

  if (!permissions || !permissions[tab]) {
    return false; // No permissions available for this tab
  }

  return permissions[tab]?.includes(action); // Check if the action is allowed for the tab
};
export const formatDateTime = (dateTime: string) => {
  const date = new Date(dateTime);
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };
  return date.toLocaleString("en-IN", options);
};