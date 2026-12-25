categories.forEach((category) => {
    const countElement = document.querySelector(
        `[data-count="${category.id}"]`
    );

    if (!countElement) {
        return;
    }

    const count = riddles.filter(
        (riddle) => riddle.category === category.id
    ).length;

    let label;
    if (category.id === "graffiti") {
        label = "граффити";
    } else if (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14)) {
        label = "загадки";
    } else if (count % 10 === 1 && count % 100 !== 11) {
        label = "загадка";
    } else {
        label = "загадок";
    }
    
    countElement.textContent = `${count} ${label} →`;
});