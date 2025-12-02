export const config = {
  notificationLists: [
    {
      label: "InApp",
      value: "inApp",
      icon: "🔔",
      disable: true,
      defultactive:true,
    },
    {
      label: "Whatsapp",
      value: "whatsapp",
      icon: "📱",
      disable: false,
      defultactive:false,
    },
    {
      label: "Email",
      value: "email",
      icon: "📧",
      disable: false,
      defultactive:false,
    },
  ],
};
export function getInitials(name) {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  const first = parts[0]?.[0] || "";
  const last = parts[1]?.[0] || "";
  return (first + last).toUpperCase() || first.toUpperCase() || "?";
}
