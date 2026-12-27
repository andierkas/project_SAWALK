import { Link, Route, Routes, useParams } from "react-router-dom";
import AnswerForm from "./AnswerForm";
import BerealPage from "./BerealPage";
import {
    categories,
    riddles,
    statusInfo,
    testStatuses,
} from "./riddles-data";
import "./App.css";

const statuses: Record<string, keyof typeof statusInfo> = testStatuses;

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

function CategoryPage() {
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

function RiddlePage() {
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
                <p>
                    <strong>
                        Ответ уже отправлен, повторная отправка недоступна!
                    </strong>
                </p>
            ) : (
                <AnswerForm key={riddle.id} photoOnly={photoOnly} />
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

function App() {
    return (
        <Routes>
            <Route index element={<CategoriesPage />} />
            <Route path="categories/:categoryId" element={<CategoryPage />} />
            <Route path="riddles/:riddleId" element={<RiddlePage />} />
            <Route path="bereal" element={<BerealPage />} />
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}

export default App;