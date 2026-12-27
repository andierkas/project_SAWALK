import { Link, Route, Routes, useLocation, useParams } from "react-router-dom";
import AnswerForm from "./AnswerForm";
import BerealPage from "./BerealPage";
import { useCallback, useEffect, useState } from "react";
import SavedAnswer from "./SavedAnswer";
import {
    categories,
    riddles,
    statusInfo,
} from "./riddles-data";
import "./App.css";

type Status = keyof typeof statusInfo;
type Statuses = Record<string, Status>;

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

function CategoriesPage() {
    return (
        <main className="riddles-card">
            <div className="quest-header">
                <h1>Загадки</h1>
                <Link
                className="profile-icon-link"
                to="/profile"
                aria-label="Профиль команды"
                title="Профиль команды"
                >
                    <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="24"
                    height="24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    >
                        <circle cx="12" cy="8" r="4" />
                        <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>
                </Link>
            </div>
            <p>Выберите категорию загадок:</p>

            <nav aria-label="Категории загадок">
                <ul className="category-list">
                    {categories.map((category) => (
                        <li key={category.id}>
                            <Link
                                className="category-item"
                                to={`/quest/categories/${category.id}`}
                            >
                                <strong>{category.name}</strong>
                                <span>
                                  {category.count}{" "}
                                  {category.id === "graffiti"
                                    ? "граффити"
                                    : category.count === 1
                                    ? "загадка"
                                    : [2, 3, 4].includes(category.count)
                                      ? "загадки"
                                      : "загадок"}
                                  </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>

            <Link className="bereal-link" to="/quest/bereal">
            Бирил
            </Link>
        </main>
    );
}

function CategoryPage({ statuses }: { statuses: Statuses }) {
    const { categoryId } = useParams();
    const category = categories.find((item) => item.id === categoryId);

    if (!category) {
        return (
            <main className="riddles-card">
                <h1>Категория не найдена</h1>
                <Link to="/quest">К категориям</Link>
            </main>
        );
    }

    const categoryRiddles = riddles.filter(
        (riddle) => riddle.category === category.id
    );

    return (
        <main className="riddles-card">

            <Link className="back-link" to="/quest">
                К категориям
            </Link>

            <h1>{category.name}</h1>

            <ul className="riddle-list">
                {categoryRiddles.map((riddle) => {
                    const status = statusInfo[statuses[riddle.id] ?? "not-sent"];

                    return (
                        <li key={riddle.id}>
                            <Link
                                className="riddle-item"
                                to={`/quest/riddles/${riddle.id}`}
                            >
                                <strong>{riddle.title}</strong>
                                <span className={`riddle-status ${status.className}`}>
                                    {status.text}
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <Link className="bereal-link" to="/quest/bereal">
            Бирил
            </Link>
        </main>
    );
}

function RiddlePage({
    statuses,
    onSent,
    onConflict,
}: {
    statuses: Statuses;
    onSent: (id: string) => void;
    onConflict: () => void;
}) {
    const { riddleId } = useParams();
    const riddle = riddles.find((item) => item.id === riddleId);

    if (!riddle) {
        return (
            <main className="riddles-card">
                <h1>Загадка не найдена</h1>
                <Link to="/quest">К категориям</Link>
            </main>
        );
    }

    const statusKey = statuses[riddle.id] ?? "not-sent";
    const status = statusInfo[statusKey];
    const alreadySent = statusKey === "sent" || statusKey === "checked";
    const photoOnly = riddle.category === "graffiti";

    return (
        <main className="riddles-card">
            <Link className="back-link" to={`/quest/categories/${riddle.category}`}>
                К списку загадок
            </Link>

            <h1>{riddle.title}</h1>

            <p>
                Статус:{" "}
                <span className={`riddle-status ${status.className}`}>
                    {status.text}
                </span>
            </p>

            <p>
                {photoOnly
                    ? "Для ответа нужно отправить только фотографию!"
                    : "Для ответа на загадку нужно отправить текст и фотографию!"}
            </p>

            <section>
                <h2>Условие загадки</h2>

                {riddle.text && (
                    <p className="riddle-text">{riddle.text}</p>
                )}

                {riddle.image && (
                    <img
                        className="riddle-image"
                        src={`${import.meta.env.BASE_URL}${riddle.image}`}
                        alt={riddle.imageAlt}
                    />
                )}
            </section>

            {alreadySent ? (
                <SavedAnswer key={riddle.id} riddleId={riddle.id} />
            ) : (
                    <AnswerForm
                        key={riddle.id}
                        riddleId={riddle.id}
                        photoOnly={photoOnly}
                        onSent={() => onSent(riddle.id)}
                        onConflict={onConflict}
                    />
            )}

            <Link className="bereal-link" to="/quest/bereal">
            Бирил
            </Link>
        </main>
    );
}

function NotFoundPage() {
    return (
        <main className="riddles-card">
            <h1>Страница не найдена</h1>
            <Link to="/quest">К категориям</Link>
        </main>
    );
}

function BerealNotice() {
    const location = useLocation();
    const [active, setActive] = useState<{
        id: number;
        endsAt: number;
        clockOffset: number;
    } | null>(null);
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        let cancelled = false;

        async function checkBereal() {
            try {
                const response = await fetch(`${API_BASE}/api/bereal/current`, {
                    credentials: "include",
                    cache: "no-store",
                });

                if (!response.ok) return;

                const data = await response.json();

                if (cancelled) return;

                if (data.event?.active) {
                    setActive({
                        id: data.event.id,
                        endsAt: data.event.endsAt,
                        clockOffset: data.serverTime - Date.now(),
                    });
                } else {
                    setActive(null);
                }
            } catch {
                if (!cancelled) setActive(null);
            }
        }

        void checkBereal();

        const polling = window.setInterval(() => void checkBereal(), 5000);
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => {
            cancelled = true;
            window.clearInterval(polling);
            window.clearInterval(timer);
        };
    }, []);

    if (!active || location.pathname.replace(/\/+$/, "") === "/quest/bereal") {
        return null;
    }

    const remaining = Math.max(
        0,
        active.endsAt - (now + active.clockOffset)
    );

    if (remaining === 0) return null;

    const totalSeconds = Math.ceil(remaining / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const timer = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    return (
        <div className="bereal-notice" role="status">
            <div className="bereal-notice-info">
                <strong>Бирил №{active.id} активен!</strong>
                <Link to="/quest/bereal">Открыть Бирил</Link>
            </div>
            <strong className="bereal-notice-timer">{timer}</strong>
        </div>
    );
}

function App() {
    const [statuses, setStatuses] = useState<Statuses | null>(null);
    const [error, setError] = useState("");

    const loadStatuses = useCallback(async () => {
        setError("");

        try {
            const response = await fetch(`${API_BASE}/api/riddles/statuses`, {
                credentials: "include",
                cache: "no-store",
            });

            if (!response.ok) {
                throw new Error(
                    response.status === 401
                        ? "Сессия закончилась. Войдите снова."
                        : "Не удалось загрузить статусы."
                );
            }

            const data = await response.json();
            setStatuses(data.statuses);
        } catch (err) {
            setStatuses(null);
            setError(
                err instanceof Error
                    ? err.message
                    : "Не удалось подключиться к серверу."
            );
        }
    }, []);

    useEffect(() => {
        void loadStatuses();
    }, [loadStatuses]);

    function markSent(id: string) {
        setStatuses((current) => ({
            ...current,
            [id]: "sent",
        }));
    }

    if (!statuses) {
        return (
            <main className="riddles-card">
                {error ? (
                    <>
                        <button
                            className="action-button"
                            type="button"
                            onClick={() => void loadStatuses()}
                        >
                            Попробовать снова
                        </button>

                        <p>
                            <Link className="back-link" to="/login">
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    width="20"
                                    height="20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M19 12H5" />
                                    <path d="m12 19-7-7 7-7" />
                                </svg>
                                Ко входу
                            </Link>
                        </p>
                    </>
                ) : (
                    <p>Загружаем статусы...</p>
                )}
            </main>
        );
    }

    return (
        <>
            <BerealNotice />
            <Routes>
                <Route index element={<CategoriesPage />} />
                <Route
                    path="categories/:categoryId"
                    element={<CategoryPage statuses={statuses} />}
                />
                <Route
                    path="riddles/:riddleId"
                    element={
                        <RiddlePage
                            statuses={statuses}
                            onSent={markSent}
                            onConflict={() => void loadStatuses()}
                        />
                    }
                />
                <Route path="bereal" element={<BerealPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        </>
    );
}

export default App;