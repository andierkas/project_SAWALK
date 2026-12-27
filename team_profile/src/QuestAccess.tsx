import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import QuestApp from "../../riddles/react-app/src/App";

type AuthStatus = "loading" | "allowed" | "denied";

export default function QuestAccess() {
    const [status, setStatus] = useState<AuthStatus>("loading");

    useEffect(() => {
        const controller = new AbortController();
        const apiBase = `${window.location.protocol}//${window.location.hostname}:3000`;

        async function checkAuth() {
            try {
                const response = await fetch(`${apiBase}/api/me`, {
                    credentials: "include",
                    signal: controller.signal,
                });

                if (!controller.signal.aborted) {
                    setStatus(response.ok ? "allowed" : "denied");
                }
            } catch {
                if (!controller.signal.aborted) {
                    setStatus("denied");
                }
            }
        }

        void checkAuth();

        return () => controller.abort();
    }, []);

    if (status === "loading") {
        return <p>Проверяем вход...</p>;
    }

    if (status === "denied") {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="quest-layout">
            <QuestApp />
        </div>
    );
}