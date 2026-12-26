const list = document.querySelector(".riddle-list");
const categoryId = list.dataset.category;

const categoryRiddles = riddles.filter(
    (riddle) => riddle.category === categoryId
);

categoryRiddles.forEach((riddle) => {
    const item = document.createElement("li");
    const title = document.createElement("a");
    const status = document.createElement("span");

    title.href = `riddle.html?id=${encodeURIComponent(riddle.id)}`;
    title.textContent = riddle.title;

    const statusKey = testStatuses[riddle.id] || "not-sent";
    const currentStatus = statusInfo[statusKey];

    status.className = `status ${currentStatus.className}`;
    status.textContent = currentStatus.text;

    item.append(title, status);
    list.append(item);
});