const params = new URLSearchParams(window.location.search);
const riddleId = params.get("id");

const riddle = riddles.find((item) => item.id === riddleId);

const content = document.getElementById("riddle-content");
const error = document.getElementById("riddle-error");
const backLink = document.getElementById("back-link");

if (!riddle) {
    content.hidden = true;
    error.hidden = false;
} 
else {
    document.getElementById("riddle-title").textContent = riddle.title;
    document.title = `${riddle.title} — САВОК`;

    const statusKey = testStatuses[riddle.id] || "not-sent";
    const currentStatus = statusInfo[statusKey];
    const statusElement = document.getElementById("riddle-status");

    statusElement.textContent = currentStatus.text;
    statusElement.className = `status ${currentStatus.className}`;

    const answerForm = document.getElementById("answer-form");
    const answerMessage = document.getElementById("answer-message");
    const textField = document.getElementById("answer-text-field");
    const answerText = document.getElementById("answer-text");
    
    const alreadySent = statusKey === "sent" || statusKey === "checked";
    answerForm.hidden = alreadySent;
    answerMessage.hidden = !alreadySent;
    
    if (riddle.category === "graffiti") {
        textField.hidden = true;
        answerText.required = false;
    }

    const text = document.getElementById("riddle-text");
    text.textContent = riddle.text || "";
    text.hidden = !riddle.text;

    const image = document.getElementById("riddle-image");
    if (riddle.image) {
        image.src = riddle.image;
        image.alt = riddle.imageAlt || "Изображение загадки";
        image.hidden = false;
    }

    const categoryPages = {
        regular: "regular.html",
        partner: "partner.html",
        graffiti: "graffiti.html"
    };

    backLink.href = categoryPages[riddle.category] || "index.html";
    backLink.textContent = "К списку загадок";

    const instructions = document.getElementById("answer-instructions");

instructions.textContent = riddle.category === "graffiti"
    ? "Для ответа нужно отправить только фотографию!"
    : "Для ответа на загадку нужно отправить текст и фотографию!";
}