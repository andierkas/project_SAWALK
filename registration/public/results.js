document.querySelectorAll(".results-section").forEach((section) => {
    const button = section.querySelector(".results-refresh");
    const message = section.querySelector(".results-message");
    const wrapper = section.querySelector(".results-wrapper");
    const table = section.querySelector(".results-table");
    const head = table.querySelector("thead");
    const body = table.querySelector("tbody");
    const url = section.dataset.resultsUrl;

    const columns = [
        ...Array.from({ length: 18 }, (_, index) => ({
            id: `regular-${index + 1}`,
            label: `О${index + 1}`,
            title: `Обычная загадка ${index + 1}`
        })),
        ...Array.from({ length: 2 }, (_, index) => ({
            id: `partner-${index + 1}`,
            label: `П${index + 1}`,
            title: `Партнёрская загадка ${index + 1}`
        })),
        ...Array.from({ length: 5 }, (_, index) => ({
            id: `graffiti-${index + 1}`,
            label: `Г${index + 1}`,
            title: `Граффити ${index + 1}`
        })),
        ...Array.from({ length: 5 }, (_, index) => ({
            id: `bereal-${index + 1}`,
            label: `Б${index + 1}`,
            title: `Бирил ${index + 1}`
        }))
    ];

    function render(results) {
        const headerRow = document.createElement("tr");

        for (const label of ["Итог", "Команда"]) {
            const cell = document.createElement("th");
            cell.scope = "col";
            cell.textContent = label;
            headerRow.appendChild(cell);
        }

        for (const column of columns) {
            const cell = document.createElement("th");
            cell.scope = "col";
            cell.textContent = column.label;
            cell.title = column.title;
            headerRow.appendChild(cell);
        }

        head.replaceChildren(headerRow);
        body.replaceChildren();

        for (const team of results) {
            const row = document.createElement("tr");
            const total = document.createElement("td");
            const name = document.createElement("th");

            total.textContent = String(team.total);
            name.scope = "row";
            name.textContent = team.name;
            row.append(total, name);

            for (const column of columns) {
                const cell = document.createElement("td");
                const hasAnswer = Object.hasOwn(team.answers, column.id);
                const score = team.answers[column.id];

                cell.textContent = !hasAnswer
                    ? "—"
                    : score === null
                      ? "?"
                      : String(score);

                row.appendChild(cell);
            }

            body.appendChild(row);
        }
    }

    button.addEventListener("click", async () => {
        button.disabled = true;
        wrapper.hidden = true;
        head.replaceChildren();
        body.replaceChildren();
        message.textContent = "Загружаем результаты…";

        try {
            const response = await fetch(url, { cache: "no-store" });

            if (response.status === 401) {
                throw new Error("Сессия закончилась. Войдите снова.");
            }

            if (!response.ok) {
                throw new Error("Не удалось загрузить результаты.");
            }

            const data = await response.json();

            render(data.results);
            wrapper.hidden = false;
            message.textContent = data.results.length
                ? `Команд в таблице: ${data.results.length}`
                : "Верифицированных команд пока нет.";
            button.textContent = "Обновить результаты";
        } catch (error) {
            message.textContent = error.message || "Не удалось загрузить результаты.";
        } finally {
            button.disabled = false;
        }
    });

    const logout = document.getElementById("logoutBtn");

    logout.addEventListener("click", () => {
        wrapper.hidden = true;
        head.replaceChildren();
        body.replaceChildren();
        message.textContent = "";
        button.textContent = "Загрузить результаты";
    });
});