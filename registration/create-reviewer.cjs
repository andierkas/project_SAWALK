const crypto = require("node:crypto");
const path = require("node:path");
const readline = require("node:readline/promises");
const { Writable } = require("node:stream");
const Database = require("better-sqlite3");

async function main() {
    if (!process.env.DB_PATH) {
        throw new Error("Укажи базу данных через DB_PATH.");
    }

    if (!process.stdin.isTTY) {
        throw new Error("Запускай скрипт в интерактивном терминале.");
    }

    const dbPath = path.resolve(__dirname, process.env.DB_PATH);
    const db = new Database(dbPath, { fileMustExist: true });

    const input = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    let login;
    try {
        login = (await input.question("Логин проверяющего: ")).trim().toLowerCase();
    } finally {
        input.close();
    }

    if (!/^[a-z0-9_-]{3,40}$/.test(login)) {
        db.close();
        throw new Error("Логин: 3–40 английских букв, цифр, дефисов или подчёркиваний.");
    }

    const silentOutput = new Writable({
        write(_chunk, _encoding, callback) {
            callback();
        },
    });

    process.stdout.write("Пароль проверяющего (не отображается): ");
    const passwordInput = readline.createInterface({
        input: process.stdin,
        output: silentOutput,
        terminal: true,
    });

    let password;
    try {
        password = await passwordInput.question("");
    } finally {
        passwordInput.close();
        process.stdout.write("\n");
    }

    if (password.length < 12) {
        db.close();
        throw new Error("Пароль должен содержать не менее 12 символов.");
    }

    try {
        const salt = crypto.randomBytes(16).toString("hex");
        const hash = crypto.scryptSync(password, salt, 64).toString("hex");

        db.prepare(
            "INSERT INTO reviewers (login, password_hash) VALUES (?, ?)"
        ).run(login, `${salt}:${hash}`);

        console.log(`Проверяющий «${login}» создан.`);
    } finally {
        db.close();
    }
}

main().catch((error) => {
    console.error("Не удалось создать проверяющего:", error.message);
    process.exitCode = 1;
});