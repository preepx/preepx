import { createElement } from "react";
import { toast } from "react-toastify";
import PremiumNotification from "@/components/PremiumNotification";

const BASE_OPTS = {
  className: "px-notify-wrap",
  icon: false,
  closeButton: false,
  hideProgressBar: true,
  autoClose: 2800,
};

function show(message, type) {
  if (type === "success") return;
  toast.dismiss();
  toast(
    ({ closeToast }) =>
      createElement(PremiumNotification, { message, type, closeToast }),
    { ...BASE_OPTS, type }
  );
}

export const notify = {
  success: () => {},
  error: (msg) => show(msg, "error"),
  warning: (msg) => show(msg, "warning"),
  info: (msg) => show(msg, "info"),
  dismiss: () => toast.dismiss(),
};

export default notify;
