const params = new URLSearchParams(window.location.search);
const riddleId = params.get("id");

const riddle = riddles.find((item) => item.id === riddleId);

const content = document.getElementById("riddle-content");
const error = document.getElementById("riddle-error");
const backLink = document.getElementById("back-link");

if (!riddle) {
    content.hidden = true;
    error.hidden = false;
} else {
    document.getElementById("riddle-title").textContent = riddle.title;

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
    backLink.textContent = "← К списку загадок";
}