import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Night Edition is dark-only — lock the dark class on root
document.documentElement.classList.add("dark");

createRoot(document.getElementById("root")!).render(<App />);
