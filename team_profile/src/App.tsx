import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ProfileLayout from "./components/ProfileLayout";
import { mountProfile } from "./legacy/profile.js";

export default function App() {
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${window.location.protocol}//${window.location.hostname}:3000/api/me`, {
      credentials: "include"
    })
      .then((res) => {
        if (!res.ok) {
          navigate("/login");
          return;
        }
        mountProfile();
      })
      .catch(() => {
        navigate("/login");
      });
  }, [navigate]);

  return <ProfileLayout />;
}