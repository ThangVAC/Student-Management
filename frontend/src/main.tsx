import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);

// Global input length limiter
document.addEventListener("input", function (e) {
  const target = e.target as HTMLInputElement;
  if (
    target.tagName === "INPUT" &&
    target.type !== "checkbox" &&
    target.type !== "radio" &&
    target.type !== "file"
  ) {
    if (target.name === "username") {
      if (target.value.length > 100) {
        target.value = target.value.substring(0, 100);
      }
    } else if (target.name === "usernameOrEmail") {
      const maxLen = target.value.includes("@") ? 255 : 100;
      if (target.value.length > maxLen) {
        target.value = target.value.substring(0, maxLen);
      }
    } else if (
      target.name === "password" ||
      target.name === "confirmPassword"
    ) {
      if (target.value.length > 255) {
        target.value = target.value.substring(0, 255);
      }
    } else if (target.name === "fullName") {
      if (target.value.length > 255) {
        target.value = target.value.substring(0, 255);
      }
    } else if (target.name === "phone") {
      if (target.value.length > 10) {
        target.value = target.value.substring(0, 10);
      }
    } else if (target.name === "email") {
      if (target.value.length > 255) {
        target.value = target.value.substring(0, 255);
      }
    }
  }
});
