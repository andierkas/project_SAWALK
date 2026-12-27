import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PhotoPreview from "./PhotoPreview";
import BerealReference from "./BerealReference";
import SavedBerealPhoto from "./SavedBerealPhoto";

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;
const MAX_PHOTO_SIZE = 15 * 1024 * 1024;

type BerealEvent = {
    id: number;
    startedAt: number;
    endsAt: number;
    active: boolean;
    status: "not-sent" | "sent" | "checked";
};

type BerealResponse = {
    event: BerealEvent | null;
    serverTime: number;
};

function BerealPage() {
    const [event, setEvent] = useState<BerealEvent | null>(null);
    const [clockOffset, setClockOffset] = useState(0);
    const [now, setNow] = useState(Date.now());
    const [photo, setPhoto] = useState<File | null>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const photoInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let cancelled = false;

        async function loadBereal() {
            try {
                const response = await fetch(`${API_BASE}/api/bereal/current`, {
                    credentials: "include",
                    cache: "no-store",
                });

                if (!response.ok) {
                    throw new Error(
                        response.status === 401
                            ? "Сессия закончилась. Войдите снова."
                            : "Не удалось загрузить Бирил."
                    );
                }

                const data: BerealResponse = await response.json();

                if (cancelled) return;

                setEvent(data.event);
                setClockOffset(data.serverTime - Date.now());
                setNow(Date.now());
                setError("");
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Не удалось подключиться к серверу."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        void loadBereal();

        const polling = window.setInterval(() => void loadBereal(), 5000);
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => {
            cancelled = true;
            window.clearInterval(polling);
            window.clearInterval(timer);
        };
    }, []);

    useEffect(() => {
        setPhoto(null);
        setNotice("");

        if (photoInputRef.current) {
            photoInputRef.current.value = "";
        }
    }, [event?.id]);

    function clearPhoto() {
        setPhoto(null);

        if (photoInputRef.current) {
            photoInputRef.current.value = "";
        }
    }

    const remaining = event
        ? Math.max(0, event.endsAt - (now + clockOffset))
        : 0;

    const totalSeconds = Math.ceil(remaining / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const timer = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    const isActive = Boolean(event?.active && remaining > 0);

    async function submitAnswer(submitEvent: React.FormEvent<HTMLFormElement>) {
        submitEvent.preventDefault();

        if (!event || !isActive || sending || event.status !== "not-sent") return;

        if (!photo) {
            setNotice("Выберите фотографию.");
            return;
        }

        if (photo.size > MAX_PHOTO_SIZE) {
            setNotice("Размер фотографии не должен превышать 15 МиБ.");
            return;
        }

        setSending(true);
        setNotice("");

        try {
            const formData = new FormData();
            formData.append("photo", photo);

            const response = await fetch(`${API_BASE}/api/bereal/${event.id}/answer`, {
                method: "POST",
                credentials: "include",
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Не удалось отправить фотографию.");
            }

            setEvent((current) =>
                current?.id === event.id
                    ? { ...current, status: "sent" }
                    : current
            );
            clearPhoto();
            setNotice("Фотография отправлена!");
        } catch (err) {
            setNotice(
                err instanceof Error
                    ? err.message
                    : "Не удалось подключиться к серверу"
            );
        } finally {
            setSending(false);
        }
    }

    return (
        <main className="riddles-card">
            <Link className="back-link" to="/quest">
                К категориям загадок
            </Link>

            <h1>Бирил</h1>

            {loading && <p>Загружаем информацию...</p>}

            {error && <p role="alert">{error}</p>}

            {!loading && !event && !error && (
                <p>Бирил пока недоступен!</p>
            )}

            {event && (
                <section className="bereal-active">
                    <h2>Бирил №{event.id}</h2>
                    <BerealReference key={event.id} eventId={event.id} />
                    
                    {isActive ? (
                        <>
                            <p>Бирил активен!</p>
                            <p>
                                Осталось времени:{" "}
                                <strong className="bereal-timer">{timer}</strong>
                            </p>
                        </>
                    ) : (
                        <p>Время Бирила закончилось!</p>
                    )}

                    <p>
                        Статус:{" "}
                        {event.status === "checked"
                            ? "Проверено"
                            : event.status === "sent"
                              ? "Отправлено"
                              : "Не отправлено"}
                    </p>

                    {isActive && event.status === "not-sent" && (
                        <form onSubmit={submitAnswer}>
                            <div className="answer-photo-picker">
                                <input
                                    ref={photoInputRef}
                                    className="answer-photo-input"
                                    type="file"
                                    id="bereal-photo"
                                    name="photo"
                                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                                    aria-label="Выбрать фотографию"
                                    required
                                    disabled={sending}
                                    onChange={(changeEvent) => {
                                        setPhoto(changeEvent.target.files?.[0] ?? null);
                                        setNotice("");
                                    }}
                                />

                                <label
                                    className="answer-photo-button"
                                    htmlFor="bereal-photo"
                                >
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

                            {photo && <PhotoPreview photo={photo} />}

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

                            <button
                                className="action-button"
                                type="submit"
                                disabled={sending || !photo}
                            >
                                {sending ? "Отправляем..." : "Отправить Бирил"}
                            </button>
                        </form>
                    )}

                    {event.status !== "not-sent" && (
                        <SavedBerealPhoto key={event.id} eventId={event.id} />
                    )}

                    {notice && <p role="status">{notice}</p>}
                </section>
            )}

            <p>
                У команды всего <strong>5 минут</strong> на отправку фотографии!
                Максимальный размер — 15 МБ
            </p>
        </main>
    );
}

export default BerealPage;