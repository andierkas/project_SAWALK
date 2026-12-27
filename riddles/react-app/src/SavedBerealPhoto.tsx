import { useEffect, useState } from "react";

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

function SavedBerealPhoto({ eventId }: { eventId: number }) {
    const [url, setUrl] = useState<string | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        let cancelled = false;
        let objectUrl: string | null = null;

        async function loadPhoto() {
            setUrl(null);
            setError("");

            try {
                const response = await fetch(
                    `${API_BASE}/api/bereal/${eventId}/answer/photo`,
                    {
                        credentials: "include",
                        cache: "no-store",
                        signal: controller.signal,
                    }
                );

                if (!response.ok) {
                    throw new Error("Не удалось загрузить фотографию.");
                }

                let photo = await response.blob();
                const type = photo.type.toLowerCase();

                if (type === "image/heic" || type === "image/heif") {
                    const { heicTo } = await import("heic-to");

                    photo = await heicTo({
                        blob: photo,
                        type: "image/jpeg",
                        quality: 0.8,
                    });
                }

                if (cancelled) return;

                objectUrl = URL.createObjectURL(photo);
                setUrl(objectUrl);
            } catch {
                if (!cancelled) {
                    setError("Не удалось загрузить отправленную фотографию.");
                }
            }
        }

        void loadPhoto();

        return () => {
            cancelled = true;
            controller.abort();

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [eventId]);

    return (
        <section>
            <h3>Ваш отправленный Бирил</h3>

            {error ? (
                <p role="alert">{error}</p>
            ) : url ? (
                <img
                    className="answer-preview"
                    src={url}
                    alt="Фотография, отправленная командой"
                    onError={() => setError("Не удалось показать фотографию.")}
                />
            ) : (
                <p role="status">Загружаем фотографию...</p>
            )}
        </section>
    );
}

export default SavedBerealPhoto;