type RiddleContent = {
    text: string;
    image: string | null;
    imageAlt: string;
};

export const categories = [
    { id: "regular", name: "Обычные загадки", count: 18 },
    { id: "partner", name: "Партнёрские загадки", count: 2 },
    { id: "graffiti", name: "Граффити", count: 5 }
];

const exampleContent: Partial<Record<string, RiddleContent>> = {
    "regular-1": {
        text: "Кто пчёлок уважает и к ним не пристаёт?",
        image: null,
        imageAlt: ""
    },
    "regular-2": {
        text: "Разгадайте ребус:",
        image: "images/riddle-2.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },
    "regular-3": {
        text: "Начало змеи, длиной в 42 попугая (2026) или 37 попугаев (2023), ползущей по городу",
        image: null,
        imageAlt: ""
    },
    "regular-4": {
        text: "Режиссёр 'Человека из стали' решил пойти в депутаты и остался на собрании в бетонном КУБЕ у зелёных полей. ",
        image: null,
        imageAlt: ""
    },
    "regular-5": {
        text: "ЗДЕСЬ вода когда-то занимала всё пространство, а теперь она лишь струится по краям",
        image: null,
        imageAlt: ""
    },
    "regular-6": {
        text: "Вождь стоит, спиной прикрывает. ОНА сидит, изящество восхищает",
        image: null,
        imageAlt: ""
    },
    "regular-7": {
        text: "Ушастая добыча в рыжем парике и серый охотник в тумане укажут песней на здание",
        image: null,
        imageAlt: ""
    },
    "regular-8": {
        text: "Пока Отец-Отец отдыхает, Сын-Сыночек вкалывает. Кто этот работяга?",
        image: null,
        imageAlt: ""
    },
    "regular-9": {
        text: "",
        image: "images/riddle-9.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },
    "regular-10": {
        text: "Праздник справляли, шпиль потеряли. Назовите место",
        image: null,
        imageAlt: ""
    },
    "regular-11": {
        text: "Они выходили на ПОЛЕ не для уборки, но получили прозвище, как у предмета из кладовки",
        image: null,
        imageAlt: ""
    },
    "regular-12": {
        text: "Масса корабля казалась незначительной по сравнению с бездной космоса, а квадрат скорости света оставался единственным ориентиром в бесконечной тьме",
        image: null,
        imageAlt: ""
    },
    "regular-13": {
        text: "Здесь Витселя и Мунте знают не понаслышке, так как монета всегда падает одной стороной",
        image: null,
        imageAlt: ""
    },
    "regular-14": {
        text: "Когда школа снова полна детей, здесь город выходит на главный стар",
        image: null,
        imageAlt: ""
    },
    "regular-15": {
        text: "Не школа и не вуз: здесь культура стала физической. Отсюда - 194 боя и первая мировая победа",
        image: null,
        imageAlt: ""
    },
    "regular-16": {
        text: "Три секунды изменили спортивную историю страны, а спустя годы их отголосок появился у Камы",
        image: null,
        imageAlt: ""
    },
    "regular-17": {
        text: "Первая часть — фамилия президента США+'Л', вторая часть - противоположность символу ян (1973)",
        image: null,
        imageAlt: ""
    },
    "regular-18": {
        text: "Рано-рано мы грустим на этот миг и час, \nСтрашилищу и краху, несчастному щиту, \nЗамри-замри-замирая камнями у ног, \nФедерации мы прокричим: «Тысяча чертей, сударь!»",
        image: null,
        imageAlt: ""
    },

    "partner-1": {
        text: "Здесь жизнь стартует в начале весны с 34 “Мыслей о спорте”",
        image: null,
        imageAlt: ""
    },
    "partner-2": {
        text: "В 130 метрах от нулевого километра припаркован квадратный помидор на колесиках. Найдите его",
        image: null,
        imageAlt: ""
    },

    "graffiti-1": {
        text: "",
        image: "images/graffiti-1.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },
    "graffiti-2": {
        text: "",
        image: "images/graffiti-2.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },
    "graffiti-3": {
        text: "",
        image: "images/graffiti-3.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },
    "graffiti-4": {
        text: "",
        image: "images/graffiti-4.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },
    "graffiti-5": {
        text: "",
        image: "images/graffiti-5.png",
        imageAlt: "Если вы видите этот текст, обратитесь к организаторам и сообщите номер загадки"
    },

};

export const riddles = categories.flatMap((category) =>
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

export const testStatuses: Record<
    string,
    "not-sent" | "sent" | "checked"
> = {
    "regular-2": "sent",
    "regular-3": "checked"
};

export const statusInfo = {
    "not-sent": { text: "Не отправлено", className: "status--not-sent" },
    sent: { text: "Отправлено", className: "status--sent" },
    checked: { text: "Проверено", className: "status--checked" }
};