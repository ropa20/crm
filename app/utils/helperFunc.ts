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
