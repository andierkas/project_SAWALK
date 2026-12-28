import { afterEach, describe, expect, it, vi } from "vitest";
import AnswerForm from "../../riddles/react-app/src/AnswerForm";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../../riddles/react-app/src/PhotoPreview", () => ({
    default: () => null
}));

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("Форма ответа", () => {
    it("не отправляет ответ без фотографии", () => {
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);

        const { container } = render(
            <AnswerForm
                riddleId="regular-1"
                photoOnly={false}
                onSent={vi.fn()}
                onConflict={vi.fn()}
            />
        );

        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByRole("alert").textContent).toBe("Выберите фотографию.");
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("не отправляет фотографию больше 15 МиБ", () => {
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);

        const { container } = render(
            <AnswerForm
                riddleId="regular-1"
                photoOnly={false}
                onSent={vi.fn()}
                onConflict={vi.fn()}
            />
        );

        const photo = new File(
            [new Uint8Array(15 * 1024 * 1024 + 1)],
            "test.jpg",
            { type: "image/jpeg" }
        );

        fireEvent.change(screen.getByLabelText("Выбрать фотографию"), {
            target: { files: [photo] }
        });
        fireEvent.submit(container.querySelector("form")!);

        expect(screen.getByRole("alert").textContent).toBe(
            "Размер фотографии не должен превышать 15 МиБ."
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("показывает поле текста для обычной загадки", () => {
        render(
            <AnswerForm
                riddleId="regular-1"
                photoOnly={false}
                onSent={vi.fn()}
                onConflict={vi.fn()}
            />
        );

        expect(screen.getByLabelText("Ваш ответ:")).toBeTruthy();
    });

    it("не показывает поле текста для граффити", () => {
        render(
            <AnswerForm
                riddleId="graffiti-1"
                photoOnly={true}
                onSent={vi.fn()}
                onConflict={vi.fn()}
            />
        );

        expect(screen.queryByLabelText("Ваш ответ:")).toBeNull();
    });
});

describe("Отправка ответа", () => {
    function prepareForm(response: { ok: boolean; status: number; json: () => Promise<object> }) {
        const onSent = vi.fn();
        const onConflict = vi.fn();
        const fetchMock = vi.fn().mockResolvedValue(response);
        vi.stubGlobal("fetch", fetchMock);

        const { container } = render(
            <AnswerForm
                riddleId="graffiti-1"
                photoOnly={true}
                onSent={onSent}
                onConflict={onConflict}
            />
        );

        const photo = new File(["photo"], "test.jpg", { type: "image/jpeg" });
        fireEvent.change(screen.getByLabelText("Выбрать фотографию"), {
            target: { files: [photo] }
        });
        fireEvent.submit(container.querySelector("form")!);

        return { onSent, onConflict, fetchMock };
    }

    it("вызывает onSent после успешной отправки", async () => {
        const { onSent, onConflict, fetchMock } = prepareForm({
            ok: true,
            status: 200,
            json: async () => ({ ok: true })
        });

        await waitFor(() => expect(onSent).toHaveBeenCalledOnce());
        expect(onConflict).not.toHaveBeenCalled();
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringContaining("/api/riddles/graffiti-1/answer"),
            expect.objectContaining({ method: "POST", credentials: "include" })
        );
    });

    it("вызывает onConflict при повторной отправке", async () => {
        const { onSent, onConflict } = prepareForm({
            ok: false,
            status: 409,
            json: async () => ({ error: "Ответ уже отправлен" })
        });

        await waitFor(() => expect(onConflict).toHaveBeenCalledOnce());
        expect(onSent).not.toHaveBeenCalled();
    });

    it("показывает ошибку сервера", async () => {
        const { onSent, onConflict } = prepareForm({
            ok: false,
            status: 500,
            json: async () => ({ error: "Ошибка сервера" })
        });

        expect((await screen.findByRole("alert")).textContent).toBe("Ошибка сервера");
        expect(onSent).not.toHaveBeenCalled();
        expect(onConflict).not.toHaveBeenCalled();
    });
});