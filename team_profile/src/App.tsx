import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ProfileLayout from "./components/ProfileLayout";
import { mountProfile } from "./legacy/profile.js";

export default function App() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    mountProfile();
  }, [navigate]);

  return <ProfileLayout />;
}