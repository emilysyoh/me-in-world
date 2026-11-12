import React from "react";
import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.css"; // 글씨체: SUIT (OFL)
import "./styles.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
