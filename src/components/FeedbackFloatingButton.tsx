import { MessageCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Persistent beta-feedback bubble. Hidden on the feedback route itself
 * and on the admin feedback view.
 */
export function FeedbackFloatingButton() {
  const navigate = useNavigate();
  const location = useLocation();

  if (
    location.pathname.startsWith("/feedback") ||
    location.pathname.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <button
      onClick={() =>
        navigate("/feedback", { state: { from: location.pathname + location.search } })
      }
      aria-label="Send feedback"
      className="fixed z-40 flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
      style={{
        bottom: 24,
        right: 16,
        width: 48,
        height: 48,
        background: "#040A14",
        border: "2px solid #e8ff00",
        color: "#e8ff00",
        boxShadow: "3px 3px 0 rgba(232,255,0,0.35)",
      }}
    >
      <MessageCircle className="h-5 w-5" />
    </button>
  );
}
