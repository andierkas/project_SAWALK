const categories = [
    { id: "regular", name: "Обычные загадки", count: 18 },
    { id: "partner", name: "Партнёрские загадки", count: 2 },
    { id: "graffiti", name: "Граффити", count: 5 }
];

const exampleContent = {
    "regular-1": {
        text: "Здесь будет текст загадки.",
        image: null,
        imageAlt: ""
    },
    "regular-2": {
        text: "Найдите место, изображённое на фотографии.",
        image: "images/example.png",
        imageAlt: "Тестовое изображение для загадки"
    },
    "regular-3": {
        text: "",
        image: "images/example.png",
        imageAlt: "Тестовое изображение для загадки"
    }
};

const riddles = categories.flatMap((category) =>
    Array.from({ length: category.count }, (_, index) => {
        const number = index + 1;
        const id = `${category.id}-${number}`;

        return {
            id: id,
            category: category.id,
            title: category.id === "graffiti"
                ? `Граффити №${number}`
                : `Загадка №${number}`,
            text: "Здесь будет условие загадки.",
            image: null,
            imageAlt: "",
            ...exampleContent[id]
        };
    })
);