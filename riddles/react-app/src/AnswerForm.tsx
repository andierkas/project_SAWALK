import { useRef, useState, type FormEvent } from "react";
import PhotoPreview from "./PhotoPreview";

type AnswerFormProps = {
    riddleId: string;
    photoOnly: boolean;
    onSent: () => void;
    onConflict: () => void;
};

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

function AnswerForm({
    riddleId,
    photoOnly,
    onSent,
    onConflict,
}: AnswerFormProps) {
    const [photo, setPhoto] = useState<File | null>(null);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const photoInputRef = useRef<HTMLInputElement>(null);
    const sendingRef = useRef(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (sendingRef.current) return;

        if (!photo) {
            setError("Выберите фотографию.");
            return;
        }

        if (photo.size > 15 * 1024 * 1024) {
            setError("Размер фотографии не должен превышать 15 МиБ.");
            return;
        }

        const formData = new FormData(event.currentTarget);
        sendingRef.current = true;
        setSending(true);
        setError("");

        try {
            const response = await fetch(
                `${API_BASE}/api/riddles/${encodeURIComponent(riddleId)}/answer`,
                {
                    method: "POST",
                    credentials: "include",
                    body: formData,
                }
            );

            const data = await response.json();

            if (response.status === 409) {
                onConflict();
                return;
            }

            if (!response.ok) {
                throw new Error(data.error || "Не удалось отправить ответ.");
            }

            onSent();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Не удалось подключиться к серверу."
            );
        } finally {
            sendingRef.current = false;
            setSending(false);
        }
    }

    function clearPhoto() {
        setPhoto(null);

        if (photoInputRef.current) {
            photoInputRef.current.value = "";
        }
    }

    return (
        <form className="answer-form" onSubmit={handleSubmit}>
            {!photoOnly && (
                <div className="answer-text-field">
                    <label htmlFor="answer-text">Ваш ответ:</label>
                    <textarea
                        id="answer-text"
                        name="text"
                        placeholder="Напишите ответ..."
                        maxLength={5000}
                        required
                        disabled={sending}
                    />
                </div>
            )}

            <p>Фотография:</p>

            <div className="answer-photo-picker">
                <input
                    ref={photoInputRef}
                    className="answer-photo-input"
                    type="file"
                    id="answer-photo"
                    name="photo"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                    aria-label="Выбрать фотографию"
                    required
                    disabled={sending}
                    onChange={(event) => {
                        setPhoto(event.target.files?.[0] ?? null);
                        setError("");
                    }}
                />

                <label className="answer-photo-button" htmlFor="answer-photo">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="24"
                        height="24"
                    >
                        <path
                            d="M21 11.5 12.5 20a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </label>

                <span className="answer-photo-name" aria-live="polite">
                    {photo ? photo.name : "Фотография не выбрана"}
                </span>
            </div>

            {photo && <PhotoPreview key={`${photo.name}-${photo.lastModified}`} photo={photo} />}

            {photo && (
                <button
                    className="remove-photo-button"
                    type="button"
                    onClick={clearPhoto}
                    disabled={sending}
                >
                    Удалить фотографию
                </button>
            )}

            {error && <p role="alert">{error}</p>}

            <button className="action-button" type="submit" disabled={sending}>
                {sending ? "Отправляем..." : "Отправить ответ"}
            </button>
        </form>
    );
}

export default AnswerForm;