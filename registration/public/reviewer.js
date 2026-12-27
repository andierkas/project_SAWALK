const loginCard = document.getElementById("loginCard");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const panelCard = document.getElementById("panelCard");
const reviewerLogin = document.getElementById("reviewerLogin");
const logoutBtn = document.getElementById("logoutBtn");

const teamsMessage = document.getElementById("teamsMessage");
const reviewerTeams = document.getElementById("reviewerTeams");
const refreshTeamsBtn = document.getElementById("refreshTeamsBtn");

async function loadTeams() {
    teamsMessage.textContent = "Загружаем команды…";
    reviewerTeams.replaceChildren();

    try {
        const response = await fetch("/api/reviewer/teams");

        if (response.status === 401) {
            showLogin("Сессия истекла. Войди снова.");
            return;
        }

        if (!response.ok) throw new Error("Не удалось загрузить команды.");

        const data = await response.json();

        if (!data.teams.length) {
            teamsMessage.textContent = "Команды пока не назначены.";
            return;
        }

        teamsMessage.textContent = "";

        data.teams.forEach((team) => {
            const item = document.createElement("li");
            item.textContent = team.team_name;
            reviewerTeams.appendChild(item);
        });
    } catch {
        teamsMessage.textContent = "Не удалось загрузить команды.";
    }
}

refreshTeamsBtn.addEventListener("click", loadTeams);

function showLogin(message = "") {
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

async function checkSession() {
    try {
        const response = await fetch("/api/reviewer/me");

        if (response.status === 401) {
            showLogin();
            return;
        }

        if (!response.ok) {
            throw new Error("Не удалось проверить сессию.");
        }

        const data = await response.json();
        showPanel(data.reviewer);
    } catch {
        showLogin("Не удалось подключиться к серверу.");
    }
}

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
                password: formData.get("password"),
            }),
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
            method: "POST",
        });

        if (!response.ok) {
            throw new Error("Не удалось выйти.");
        }

        reviewerLogin.textContent = "";
        showLogin();
    } catch {
        alert("Не удалось выйти. Проверь подключение к серверу.");
    }
});

checkSession();