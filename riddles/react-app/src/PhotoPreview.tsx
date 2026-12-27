import { useEffect, useState } from "react";

type PhotoPreviewProps = {
    photo: File;
};

function PhotoPreview({ photo }: PhotoPreviewProps) {
    const [url, setUrl] = useState<string | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        let objectUrl: string | null = null;

        async function preparePreview() {
            setUrl(null);
            setError("");

            try {
                const isHeic = /\.(heic|heif)$/i.test(photo.name)
                    || ["image/heic", "image/heif"].includes(photo.type);

                let preview: Blob = photo;

                if (isHeic) {
                    const { heicTo } = await import("heic-to");

                    preview = await heicTo({
                        blob: photo,
                        type: "image/jpeg",
                        quality: 0.8,
                    });
                }

                if (cancelled) return;

                objectUrl = URL.createObjectURL(preview);
                setUrl(objectUrl);
            } catch (error) {
                console.error("Ошибка предпросмотра:", error);

                if (!cancelled) {
                    setError("Не удалось подготовить предпросмотр фотографии.");
                }
            }
        }

        void preparePreview();

        return () => {
            cancelled = true;

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [photo]);

    if (error) {
        return <p role="status">{error}</p>;
    }

    if (!url) {
        return <p role="status">Подготавливаем предпросмотр...</p>;
    }

    return (
        <img
            className="answer-preview"
            src={url}
            alt="Предпросмотр выбранной фотографии"
            onError={() => setError("Не удалось показать фотографию.")}
        />
    );
}

export default PhotoPreview;