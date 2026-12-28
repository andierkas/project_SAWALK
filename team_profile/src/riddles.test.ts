import { describe, expect, it } from "vitest";
import { categories, riddles, statusInfo } from "../../riddles/react-app/src/riddles-data";

describe("Данные загадок", () => {
    it("содержат 18 обычных, 2 партнёрские загадки и 5 граффити", () => {
        expect(categories.map(({ id, count }) => ({ id, count }))).toEqual([
            { id: "regular", count: 18 },
            { id: "partner", count: 2 },
            { id: "graffiti", count: 5 }
        ]);
        expect(riddles).toHaveLength(25);
    });

    it("имеют уникальные идентификаторы", () => {
        const ids = riddles.map((riddle) => riddle.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("содержат текст или изображение для каждой загадки", () => {
        for (const riddle of riddles) {
            expect(Boolean(riddle.text.trim()) || Boolean(riddle.image)).toBe(true);
        }
    });

    it("содержат изображения для всех граффити", () => {
        const graffiti = riddles.filter((riddle) => riddle.category === "graffiti");
        expect(graffiti).toHaveLength(5);
        for (const riddle of graffiti) {
            expect(riddle.image).toBeTruthy();
            expect(riddle.imageAlt.trim()).not.toBe("");
        }
    });

    it("содержат названия трёх статусов", () => {
        expect(statusInfo["not-sent"].text).toBe("Не отправлено");
        expect(statusInfo.sent.text).toBe("Отправлено");
        expect(statusInfo.checked.text).toBe("Проверено");
    });
});