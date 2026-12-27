import { useEffect, useState } from "react";

type SavedAnswerProps = {
    riddleId: string;
};

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

function SavedAnswer({ riddleId }: SavedAnswerProps) {
    const [answer, setAnswer] = useState<{ text: string | null } | null>(null);
    const [error, setError] = useState("");
    const [photoUrl, setPhotoUrl] = useState<string | null>(null);
    const [photoError, setPhotoError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        let objectUrl: string | null = null;

        async function loadAnswer() {
            try {
                const response = await fetch(
                    `${API_BASE}/api/riddles/${encodeURIComponent(riddleId)}/answer`,
                    {
                        credentials: "include",
                        cache: "no-store",
                        signal: controller.signal,
                    }
                );

                if (!response.ok) {
                    throw new Error("Не удалось загрузить отправленный ответ");
                }

                const data = await response.json();

                if (!controller.signal.aborted) {
                    setAnswer({ text: data.text });
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Не удалось загрузить ответ"
                    );
                }
            }
        }

        async function loadPhoto() {
            try {
                const response = await fetch(
                    `${API_BASE}/api/riddles/${encodeURIComponent(riddleId)}/answer/photo`,
                    {
                        credentials: "include",
                        cache: "no-store",
                        signal: controller.signal,
                    }
                );

                if (!response.ok) {
                    throw new Error("Не удалось загрузить фотографию");
                }

                let photo: Blob = await response.blob();

                if (["image/heic", "image/heif"].includes(photo.type.toLowerCase())) {
                    const { heicTo } = await import("heic-to");

                    photo = await heicTo({
                        blob: photo,
                        type: "image/jpeg",
                        quality: 0.8,
                    });
                }

                if (controller.signal.aborted) return;

                objectUrl = URL.createObjectURL(photo);
                setPhotoUrl(objectUrl);
            } catch (err) {
                if (!controller.signal.aborted) {
                    console.error("Ошибка загрузки фотографии:", err);
                    setPhotoError("Не удалось показать фотографию");
                }
            }
        }

        void loadAnswer();
        void loadPhoto();

        return () => {
            controller.abort();

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [riddleId]);

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!answer) {
        return <p>Загружаем отправленный ответ...</p>;
    }

    return (
        <section className="saved-answer">
            <h2>Ваш ответ</h2>

            {answer.text && (
                <p className="riddle-text">{answer.text}</p>
            )}

            <p>Отправленная фотография:</p>

            {photoError ? (
                <p role="status">{photoError}</p>
            ) : photoUrl ? (
                <img
                    className="answer-preview"
                    src={photoUrl}
                    alt="Отправленная фотография"
                    onError={() => setPhotoError("Не удалось показать фотографию")}
                />
            ) : (
                <p role="status">Загружаем фотографию...</p>
            )}

            <p>
                <strong>
                    Ответ уже отправлен, повторная отправка недоступна!
                </strong>
            </p>
        </section>
    );
}

export default SavedAnswer;