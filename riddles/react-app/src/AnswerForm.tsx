import { useEffect, useState } from "react";

type AnswerFormProps = {
    photoOnly: boolean;
};

function AnswerForm({ photoOnly }: AnswerFormProps) {
    const [photo, setPhoto] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!photo) {
            setPreviewUrl(null);
            return;
        }

        const url = URL.createObjectURL(photo);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [photo]);

    return (
        <form
            className="answer-form"
            onSubmit={(event) => event.preventDefault()}
        >
            {!photoOnly && (
                <div className="answer-text-field">
                    <label htmlFor="answer-text">Ваш ответ:</label>
                    <textarea
                        id="answer-text"
                        name="text"
                        placeholder="Напишите ответ..."
                        required
                    />
                </div>
            )}

            <p>Фотография:</p>

            <div className="answer-photo-picker">
                <input
                    className="answer-photo-input"
                    type="file"
                    id="answer-photo"
                    name="photo"
                    accept="image/*"
                    aria-label="Выбрать фотографию"
                    required
                    onChange={(event) => {
                        setPhoto(event.target.files?.[0] ?? null);
                    }}
                />

                <label className="answer-photo-button" htmlFor="answer-photo">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="24"
                        height="24"
                    >
                        <path
                            d="M21 11.5 12.5 20a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </label>

                <span className="answer-photo-name" aria-live="polite">
                    {photo ? photo.name : "Фотография не выбрана"}
                </span>
            </div>

            {previewUrl && photo && (
                <img
                    className="answer-preview"
                    src={previewUrl}
                    alt="Предпросмотр выбранной фотографии"
                />
            )}

            {photo && (
                <button
                    className="remove-photo-button"
                    type="button"
                    onClick={() => {
                        setPhoto(null);

                        const input = document.getElementById(
                            "answer-photo"
                        ) as HTMLInputElement | null;

                        if (input) {
                            input.value = "";
                        }
                    }}
                >
                    Удалить фотографию
                </button>
            )}

            <button className="action-button" type="submit" disabled>
                Отправить ответ
            </button>
            <p>Отправка ответа пока недоступна</p>
        </form>
    );
}

export default AnswerForm;