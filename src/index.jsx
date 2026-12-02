import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { animateBackToCards } from "./lib/cardTransition";
import "./index.css";
import "./styles/site.css";

// before the app starts, so the back button is caught ahead of the router
animateBackToCards();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
