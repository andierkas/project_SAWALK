const loginCard = document.getElementById("loginCard");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const panelCard = document.getElementById("panelCard");
const reviewerLogin = document.getElementById("reviewerLogin");
const logoutBtn = document.getElementById("logoutBtn");

const teamsMessage = document.getElementById("teamsMessage");
const reviewerTeams = document.getElementById("reviewerTeams");
const refreshTeamsBtn = document.getElementById("refreshTeamsBtn");

const answersSection = document.getElementById("answersSection");
const selectedTeamName = document.getElementById("selectedTeamName");
const answersMessage = document.getElementById("answersMessage");
const answersList = document.getElementById("answersList");

const riddleGroups = document.getElementById("riddleGroups");
const refreshAnswersBtn = document.getElementById("refreshAnswersBtn");

let currentTeamId = null;
let requestVersion = 0;
let photoUrls = [];

let currentTeamName = "";
let selectedRiddleId = null;

function clearAnswers() {
    requestVersion += 1;
    currentTeamId = null;
    currentTeamName = "";
    selectedRiddleId = null;
    riddleGroups.replaceChildren();
    answersSection.hidden = true;
    answersList.replaceChildren();

    for (const url of photoUrls) {
        URL.revokeObjectURL(url);
    }

    photoUrls = [];
}

function showLogin(message = "") {
    clearAnswers();
    loginCard.hidden = false;
    panelCard.hidden = true;
    loginError.textContent = message;
    loginError.hidden = !message;
}

function showPanel(reviewer) {
    loginCard.hidden = true;
    panelCard.hidden = false;
    reviewerLogin.textContent = reviewer.login;
    void loadTeams();
}

async function loadTeams() {
    clearAnswers();
    teamsMessage.textContent = "Загружаем команды…";
    reviewerTeams.replaceChildren();

    try {
        const response = await fetch("/api/reviewer/teams");

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        if (!response.ok) throw new Error();

        const data = await response.json();

        if (!data.teams.length) {
            teamsMessage.textContent = "Команды пока не назначены.";
            return;
        }

        teamsMessage.textContent = "";

        for (const team of data.teams) {
            const item = document.createElement("li");
            const button = document.createElement("button");

            button.type = "button";
            button.className = "btn-retry";
            button.textContent = team.team_name;
            button.addEventListener("click", () => {
                void loadAnswers(team.id, team.team_name);
            });

            item.appendChild(button);
            reviewerTeams.appendChild(item);
        }
    } catch {
        teamsMessage.textContent = "Не удалось загрузить команды.";
    }
}

function riddleName(id) {
    const [category, number] = id.split("-");
    const names = {
        regular: "Обычная загадка",
        partner: "Партнёрская загадка",
        graffiti: "Граффити"
    };

    return `${names[category] || "Загадка"} №${number}`;
}

async function loadPhoto(teamId, riddleId, container, version) {
    container.textContent = "Загружаем фотографию…";

    try {
        const response = await fetch(
            `/api/reviewer/teams/${teamId}/answers/${encodeURIComponent(riddleId)}/photo`
        );

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        if (!response.ok) throw new Error();

        let photo = await response.blob();
        const type = photo.type.toLowerCase();

        if (type === "image/heic" || type === "image/heif") {
            const { heicTo } = await import("/vendor/heic-to/heic-to.js");

            photo = await heicTo({
                blob: photo,
                type: "image/jpeg",
                quality: 0.8
            });
        }

        if (version !== requestVersion || teamId !== currentTeamId) return;

        const url = URL.createObjectURL(photo);
        photoUrls.push(url);

        const image = document.createElement("img");
        image.src = url;
        image.alt = `Фотография ответа: ${riddleName(riddleId)}`;
        image.style.maxWidth = "100%";
        image.style.maxHeight = "500px";

        container.replaceChildren(image);
    } catch {
        if (version === requestVersion && teamId === currentTeamId) {
            container.textContent = "Не удалось загрузить фотографию.";
        }
    }
}

async function saveScore(teamId, riddleId, score, message, buttons, onSaved) {
    const version = requestVersion;

    buttons.forEach((button) => {
        button.disabled = true;
    });
    message.textContent = "Сохраняем оценку…";

    try {
        const response = await fetch(
            `/api/reviewer/teams/${teamId}/answers/${encodeURIComponent(riddleId)}/score`,
            {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ score })
            }
        );

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Не удалось сохранить оценку.");
        }

        if (version === requestVersion && teamId === currentTeamId) {
            message.textContent = `Оценка сохранена: ${data.score}`;
            onSaved(data.score);
        }
    } catch (error) {
        if (version === requestVersion && teamId === currentTeamId) {
            message.textContent = error.message || "Не удалось сохранить оценку.";
        }
    } finally {
        buttons.forEach((button) => {
            button.disabled = false;
        });
    }
}

function renderAnswer(teamId, answer, version, onSaved) {
    const card = document.createElement("article");
    const title = document.createElement("h4");
    const text = document.createElement("p");
    const photoContainer = document.createElement("div");
    const scoreMessage = document.createElement("p");
    const zeroButton = document.createElement("button");
    const oneButton = document.createElement("button");

    card.style.marginBottom = "2rem";
    title.textContent = riddleName(answer.riddle_id);

    text.textContent = answer.answer_text
        ? `Ответ: ${answer.answer_text}`
        : "Текстовый ответ не требуется.";

    scoreMessage.setAttribute("role", "status");
    scoreMessage.textContent = answer.score === null
        ? "Ещё не проверено."
        : `Текущая оценка: ${answer.score}`;

    zeroButton.type = "button";
    zeroButton.className = "btn-retry";
    zeroButton.textContent = "Поставить 0";

    oneButton.type = "button";
    oneButton.className = "btn-retry";
    oneButton.textContent = "Поставить 1";

    const buttons = [zeroButton, oneButton];

    zeroButton.addEventListener("click", () => {
        void saveScore(
            teamId,
            answer.riddle_id,
            0,
            scoreMessage,
            buttons,
            onSaved
        );
    });

    oneButton.addEventListener("click", () => {
        void saveScore(
            teamId,
            answer.riddle_id,
            1,
            scoreMessage,
            buttons,
            onSaved
        );
    });

    card.append(
        title,
        text,
        photoContainer,
        scoreMessage,
        zeroButton,
        oneButton
    );

    void loadPhoto(teamId, answer.riddle_id, photoContainer, version);
    return card;
}

async function loadAnswers(teamId, teamName, preferredRiddleId = null) {
    clearAnswers();

    currentTeamId = teamId;
    currentTeamName = teamName;
    const version = requestVersion;

    answersSection.hidden = false;
    selectedTeamName.textContent = `Ответы команды «${teamName}»`;
    answersMessage.textContent = "Загружаем ответы…";

    try {
        const response = await fetch(`/api/reviewer/teams/${teamId}/answers`);

        if (version !== requestVersion) return;

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        if (!response.ok) {
            throw new Error(
                "Не удалось загрузить ответы. Возможно, команда больше не назначена вам."
            );
        }

        const data = await response.json();

        if (version !== requestVersion) return;

        if (!data.answers.length) {
            answersMessage.textContent = "Команда пока не отправила ответы.";
            return;
        }

        answersMessage.textContent = `Отправлено ответов: ${data.answers.length}`;

        const categories = [
            { id: "regular", title: "Обычные загадки" },
            { id: "partner", title: "Партнёрские загадки" },
            { id: "graffiti", title: "Граффити" }
        ];

        const buttonsById = new Map();

        function selectAnswer(answer) {
            if (selectedRiddleId === answer.riddle_id) {
                selectedRiddleId = null;

                for (const button of buttonsById.values()) {
                    button.classList.remove("is-selected");
                    button.setAttribute("aria-pressed", "false");
                }

                answersList.replaceChildren();
                return;
            }

            selectedRiddleId = answer.riddle_id;

            for (const [id, button] of buttonsById) {
                const selected = id === answer.riddle_id;
                button.classList.toggle("is-selected", selected);
                button.setAttribute("aria-pressed", String(selected));
            }

            answersList.replaceChildren(
                renderAnswer(teamId, answer, version, (score) => {
                    answer.score = score;
                    const button = buttonsById.get(answer.riddle_id);

                    if (button) {
                        button.classList.add("is-checked");
                        button.setAttribute(
                            "aria-label",
                            `${riddleName(answer.riddle_id)}: проверено`
                        );
                    }

                    const currentIndex = data.answers.findIndex(
                        (item) => item.riddle_id === answer.riddle_id
                    );

                    const orderedAnswers = [
                        ...data.answers.slice(currentIndex + 1),
                        ...data.answers.slice(0, currentIndex)
                    ];

                    const nextAnswer = orderedAnswers.find((item) => item.score === null);

                    if (nextAnswer) {
                        selectAnswer(nextAnswer);
                    } else {
                        selectedRiddleId = null;

                        for (const riddleButton of buttonsById.values()) {
                            riddleButton.classList.remove("is-selected");
                            riddleButton.setAttribute("aria-pressed", "false");
                        }

                        answersList.replaceChildren();
                    }
                })
            );
        }

        for (const category of categories) {
            const section = document.createElement("section");
            const title = document.createElement("h4");
            const buttonsContainer = document.createElement("div");

            section.className = "reviewer-riddle-group";
            title.textContent = category.title;
            buttonsContainer.className = "reviewer-riddle-buttons";

            const categoryAnswers = data.answers.filter((answer) =>
                answer.riddle_id.startsWith(`${category.id}-`)
            );

            if (!categoryAnswers.length) {
                const message = document.createElement("p");
                message.textContent = "Ответов пока нет.";
                section.append(title, message);
            } else {
                for (const answer of categoryAnswers) {
                    const button = document.createElement("button");
                    const number = answer.riddle_id.split("-")[1];
                    const checked = answer.score !== null;

                    button.type = "button";
                    button.className = "reviewer-riddle-button";
                    button.classList.toggle("is-checked", checked);
                    button.textContent = number;
                    button.setAttribute("aria-pressed", "false");
                    button.setAttribute(
                        "aria-label",
                        `${riddleName(answer.riddle_id)}: ${checked ? "проверено" : "не проверено"}`
                    );

                    button.addEventListener("click", () => {
                        selectAnswer(answer);
                    });

                    buttonsById.set(answer.riddle_id, button);
                    buttonsContainer.appendChild(button);
                }

                section.append(title, buttonsContainer);
            }

            riddleGroups.appendChild(section);
        }

        const preferredAnswer = data.answers.find(
            (answer) => answer.riddle_id === preferredRiddleId
        );

        if (preferredAnswer) {
            selectAnswer(preferredAnswer);
        }
    } catch (error) {
        if (version === requestVersion) {
            answersMessage.textContent = error.message || "Не удалось загрузить ответы.";
        }
    }
}

async function checkSession() {
    try {
        const response = await fetch("/api/reviewer/me");

        if (response.status === 401) {
            showLogin();
            return;
        }

        if (!response.ok) throw new Error();

        const data = await response.json();
        showPanel(data.reviewer);
    } catch {
        showLogin("Не удалось подключиться к серверу.");
    }
}

refreshAnswersBtn.addEventListener("click", () => {
    if (currentTeamId !== null) {
        void loadAnswers(currentTeamId, currentTeamName, selectedRiddleId);
    }
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.hidden = true;

    const formData = new FormData(loginForm);

    try {
        const response = await fetch("/api/reviewer/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                login: formData.get("login"),
                password: formData.get("password")
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showLogin(data.error || "Не удалось войти.");
            return;
        }

        loginForm.reset();
        showPanel(data.reviewer);
    } catch {
        showLogin("Не удалось подключиться к серверу.");
    }
});

logoutBtn.addEventListener("click", async () => {
    try {
        const response = await fetch("/api/reviewer/logout", {
            method: "POST"
        });

        if (!response.ok) throw new Error();

        reviewerLogin.textContent = "";
        showLogin();
    } catch {
        alert("Не удалось выйти. Проверь подключение к серверу.");
    }
});

checkSession();