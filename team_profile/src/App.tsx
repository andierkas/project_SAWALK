import { useEffect } from "react";
import ProfileLayout from "./components/ProfileLayout";
import { mountProfile } from "./legacy/profile.js";

export default function App() {
  useEffect(() => {
    mountProfile();
  }, []);

  return <ProfileLayout />;
}