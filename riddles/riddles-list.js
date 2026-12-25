const list = document.querySelector(".riddle-list");
const categoryId = list.dataset.category;

const categoryRiddles = riddles.filter(
    (riddle) => riddle.category === categoryId
);

categoryRiddles.forEach((riddle) => {
    const item = document.createElement("li");
    const title = document.createElement("a");
    title.href = `riddle.html?id=${encodeURIComponent(riddle.id)}`;
    const status = document.createElement("span");

    title.textContent = riddle.title;

    status.className = "status status--not-sent";
    status.textContent = "Не отправлено";

    item.append(title, status);
    list.append(item);
});