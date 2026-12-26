import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ProfileLayout from "./components/ProfileLayout";
import { mountProfile } from "./legacy/profile.js";

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

export default function App() {
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/me`, {
          credentials: "include"
        });
        if (!res.ok) {
          navigate("/login", { replace: true });
          return;
        }
        mountProfile();
      } catch {
        navigate("/login", { replace: true });
      }
    };

    checkAuth();

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        checkAuth();
      }
    };

    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [navigate]);

  return <ProfileLayout />;
}