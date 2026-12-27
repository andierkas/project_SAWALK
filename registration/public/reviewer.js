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

const berealMessage = document.getElementById("berealMessage");
const startBerealBtn = document.getElementById("startBerealBtn");
const refreshBerealBtn = document.getElementById("refreshBerealBtn");

const berealReference = document.getElementById("berealReference");
const referenceFileName = document.getElementById("referenceFileName");
const referencePreview = document.getElementById("referencePreview");
const referencePreviewMessage = document.getElementById("referencePreviewMessage");
const removeReferenceBtn = document.getElementById("removeReferenceBtn");

let referencePreviewUrl = null;
let referencePreviewVersion = 0;

function clearReferencePreview() {
    referencePreviewVersion += 1;

    if (referencePreviewUrl) {
        URL.revokeObjectURL(referencePreviewUrl);
        referencePreviewUrl = null;
    }

    referencePreview.removeAttribute("src");
    referencePreview.hidden = true;
    referencePreviewMessage.textContent = "";
    referencePreviewMessage.hidden = true;
    referenceFileName.textContent = "Фотография не выбрана";
    removeReferenceBtn.hidden = true;
}

function clearReference() {
    berealReference.value = "";
    clearReferencePreview();
}

berealReference.addEventListener("change", async () => {
    clearReferencePreview();

    const photo = berealReference.files?.[0];
    if (!photo) return;

    const version = referencePreviewVersion;

    referenceFileName.textContent = photo.name;
    removeReferenceBtn.hidden = false;
    referencePreviewMessage.textContent = "Подготавливаем предпросмотр…";
    referencePreviewMessage.hidden = false;

    try {
        let preview = photo;

        const isHeic = /\.(heic|heif)$/i.test(photo.name)
            || ["image/heic", "image/heif"].includes(photo.type.toLowerCase());

        if (isHeic) {
            const { heicTo } = await import("/vendor/heic-to/heic-to.js");

            preview = await heicTo({
                blob: photo,
                type: "image/jpeg",
                quality: 0.8
            });
        }

        if (version !== referencePreviewVersion) return;

        referencePreviewUrl = URL.createObjectURL(preview);
        referencePreview.src = referencePreviewUrl;
        referencePreview.hidden = false;
        referencePreviewMessage.hidden = true;
    } catch {
        if (version !== referencePreviewVersion) return;

        referencePreviewMessage.textContent =
            "Не удалось подготовить предпросмотр фотографии.";
    }
});

referencePreview.addEventListener("error", () => {
    referencePreview.hidden = true;
    referencePreviewMessage.textContent = "Не удалось показать фотографию.";
    referencePreviewMessage.hidden = false;
});

removeReferenceBtn.addEventListener("click", clearReference);

let berealLoading = false;

let activeBereal = null;

function updateBerealTimer() {
    if (!activeBereal) return;

    const remaining = Math.max(
        0,
        activeBereal.endsAt - (Date.now() + activeBereal.clockOffset)
    );

    const totalSeconds = Math.ceil(remaining / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const timer = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    berealMessage.textContent =
        `Бирил №${activeBereal.id} активен. Осталось: ${timer}. Запущено: ${activeBereal.count} из 5.`;

    if (remaining === 0) {
        activeBereal = null;
        void loadBereal();
    }
}

window.setInterval(updateBerealTimer, 1000);

async function loadBereal() {
    try {
        const response = await fetch("/api/reviewer/bereal", {
            cache: "no-store"
        });

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        if (!response.ok) throw new Error();

        const data = await response.json();
        const active = data.events.find((event) => event.ends_at > data.serverTime);

        if (active) {
            activeBereal = {
                id: active.id,
                endsAt: active.ends_at,
                count: data.events.length,
                clockOffset: data.serverTime - Date.now()
            };

            startBerealBtn.disabled = true;
            updateBerealTimer();
        } else {
            activeBereal = null;

            if (data.events.length >= 5) {
                berealMessage.textContent = "Все пять Бирилов уже запущены.";
                startBerealBtn.disabled = true;
            } else {
                berealMessage.textContent = `Запущено Бирилов: ${data.events.length} из 5. Следующий: №${data.events.length + 1}.`;
                startBerealBtn.disabled = berealLoading;
            }
        }
    } catch {
        berealMessage.textContent = "Не удалось загрузить информацию о Бирилах.";
        startBerealBtn.disabled = true;
    }
}

startBerealBtn.addEventListener("click", async () => {
    if (berealLoading) return;

    const photo = berealReference.files?.[0];

    if (!photo) {
        alert("Сначала выбери эталонную фотографию!");
        return;
    }

    if (photo.size > 15 * 1024 * 1024) {
        alert("Размер фотографии не должен превышать 15 МБ");
        return;
    }

    const confirmed = window.confirm(
        "Запустить следующий Бирил для всех команд? Отменить запуск будет нельзя!"
    );

    if (!confirmed) return;

    berealLoading = true;
    startBerealBtn.disabled = true;
    berealMessage.textContent = "Запускаем Бирил…";

    try {
        const formData = new FormData();
        formData.append("photo", photo);

        const response = await fetch("/api/reviewer/bereal/start", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова");
            return;
        }

        if (!response.ok) {
            alert(data.error || "Не удалось запустить Бирил");
        }

        if (response.ok) {
            clearReference();
        }
        
    } catch {
        alert("Не удалось связаться с сервером. Обнови информацию о Бирилах");
    } finally {
        berealLoading = false;

        if (!panelCard.hidden) {
            void loadBereal();
        }
    }
});

refreshBerealBtn.addEventListener("click", () => {
    void loadBereal();
});

window.setInterval(() => {
    if (!panelCard.hidden) {
        void loadBereal();
    }
}, 10000);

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
    void loadBereal();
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
                if (currentTeamId === team.id) {
                    clearAnswers();
                } else {
                    void loadAnswers(team.id, team.team_name);
                }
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
        graffiti: "Граффити",
        bereal: "Бирил"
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
        const scoreUrl = riddleId.startsWith("bereal-")
            ? `/api/reviewer/teams/${teamId}/bereal-answers/${riddleId.split("-")[1]}/score`
            : `/api/reviewer/teams/${teamId}/answers/${encodeURIComponent(riddleId)}/score`;

        const response = await fetch(
            scoreUrl,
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

async function loadBerealPhoto(url, container, version, teamId) {
    container.textContent = "Загружаем фотографию…";

    try {
        const response = await fetch(url, { cache: "no-store" });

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

        const objectUrl = URL.createObjectURL(photo);
        photoUrls.push(objectUrl);

        const image = document.createElement("img");
        image.src = objectUrl;
        image.alt = "Фотография Бирила";
        image.style.maxWidth = "100%";
        image.style.maxHeight = "500px";

        container.replaceChildren(image);
    } catch {
        if (version === requestVersion && teamId === currentTeamId) {
            container.textContent = "Не удалось загрузить фотографию.";
        }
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

    if (answer.riddle_id.startsWith("bereal-")) {
        const eventId = answer.riddle_id.split("-")[1];
        const referenceTitle = document.createElement("h4");
        const referenceContainer = document.createElement("div");
        const answerTitle = document.createElement("h4");

        referenceTitle.textContent = "Эталонная фотография";
        answerTitle.textContent = "Фотография команды";

        card.insertBefore(referenceTitle, photoContainer);
        card.insertBefore(referenceContainer, photoContainer);
        card.insertBefore(answerTitle, photoContainer);

        void loadBerealPhoto(
            `/api/reviewer/bereal/${eventId}/reference`,
            referenceContainer,
            version,
            teamId
        );

        void loadBerealPhoto(
            `/api/reviewer/teams/${teamId}/bereal-answers/${eventId}/photo`,
            photoContainer,
            version,
            teamId
        );
    } else {
        void loadPhoto(teamId, answer.riddle_id, photoContainer, version);
    }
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

        const berealResponse = await fetch(
            `/api/reviewer/teams/${teamId}/bereal-answers`
        );

        if (version !== requestVersion) return;

        if (berealResponse.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        if (!berealResponse.ok) {
            throw new Error("Не удалось загрузить ответы на Бирилы.");
        }

        const berealData = await berealResponse.json();

        if (version !== requestVersion) return;

        data.answers.push(
            ...berealData.answers.map((answer) => ({
                riddle_id: `bereal-${answer.event_id}`,
                answer_text: null,
                score: answer.score
            }))
        );

        if (!data.answers.length) {
            answersMessage.textContent = "Команда пока не отправила ответы.";
            return;
        }

        answersMessage.textContent = `Отправлено ответов: ${data.answers.length}`;

        const categories = [
            { id: "regular", title: "Обычные загадки" },
            { id: "partner", title: "Партнёрские загадки" },
            { id: "graffiti", title: "Граффити" },
            { id: "bereal", title: "Бирилы" }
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

refreshTeamsBtn.addEventListener("click", loadTeams);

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