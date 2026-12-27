import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const DURATION = 5 * 60 * 1000;

function BerealPage() {
    const [endTime, setEndTime] = useState<number | null>(null);
    const [remaining, setRemaining] = useState(DURATION);
    const [finished, setFinished] = useState(false);
    const [photo, setPhoto] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const photoInputRef = useRef<HTMLInputElement>(null);

    function clearPhoto() {
        setPhoto(null);

        if (photoInputRef.current) {
            photoInputRef.current.value = "";
        }
    }

    function startBereal() {
        clearPhoto();
        setFinished(false);
        setRemaining(DURATION);
        setEndTime(Date.now() + DURATION);
    }

    useEffect(() => {
        if (endTime === null) {
            return;
        }

        function updateTimer() {
            const timeLeft = Math.max(0, endTime! - Date.now());
            setRemaining(timeLeft);

            if (timeLeft === 0) {
                setPhoto(null);
                setEndTime(null);
                setFinished(true);
            }
        }

        updateTimer();
        const interval = window.setInterval(updateTimer, 1000);

        return () => window.clearInterval(interval);
    }, [endTime]);

    useEffect(() => {
        if (!photo) {
            setPreviewUrl(null);
            return;
        }

        const url = URL.createObjectURL(photo);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [photo]);

    const totalSeconds = Math.ceil(remaining / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const timer = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    const isActive = endTime !== null;

    return (
        <main className="riddles-card">
            <Link className="back-link" to="/quest">
                К категориям загадок
            </Link>

            <h1>Бирил</h1>

            <p role="status">
                {!isActive && (
                    finished
                        ? "Время Бирила закончилось."
                        : "Бирил пока недоступен!"
                )}
            </p>

            {isActive && (
                <section className="bereal-active">
                    <h2>Бирил активен!</h2>
                    <p>
                        Осталось времени:{" "}
                        <strong className="bereal-timer">{timer}</strong>
                    </p>

                    <form onSubmit={(event) => event.preventDefault()}>
                        <div className="answer-photo-picker">
                            <input
                                ref={photoInputRef}
                                className="answer-photo-input"
                                type="file"
                                id="bereal-photo"
                                name="photo"
                                accept="image/*"
                                aria-label="Выбрать фотографию"
                                required
                                onChange={(event) => {
                                    setPhoto(event.target.files?.[0] ?? null);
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

                        {photo && previewUrl && (
                            <img
                                className="answer-preview"
                                src={previewUrl}
                                alt="Предпросмотр выбранной фотографии"
                            />
                        )}

                        {photo && (
                            <button className="remove-photo-button" type="button" onClick={clearPhoto}>
                                Удалить фотографию
                            </button>
                        )}

                        <button className="action-button" type="submit" disabled>
                            Отправить Бирил
                        </button>
                    </form>

                    <p>Отправка фотографии пока недоступна</p>
                </section>
            )}

            <p>
                У команды будет всего <strong>5 минут</strong> на отправку
                фотографии!
            </p>

            <button className="action-button" type="button" onClick={startBereal} disabled={isActive}>
                Тест: запустить Бирил
            </button>
        </main>
    );
}

export default BerealPage;