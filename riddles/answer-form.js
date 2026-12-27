const answerPhoto = document.getElementById("answer-photo");
const answerPhotoName = document.getElementById("answer-photo-name");
const answerPreview = document.getElementById("answer-preview");
const removeAnswerPhoto = document.getElementById("remove-answer-photo");

let answerPreviewUrl = null;

function clearAnswerPhoto() {
    answerPhoto.value = "";
    answerPhotoName.textContent = "Фотография не выбрана";
    answerPreview.removeAttribute("src");
    answerPreview.hidden = true;
    removeAnswerPhoto.hidden = true;

    if (answerPreviewUrl) {
        URL.revokeObjectURL(answerPreviewUrl);
        answerPreviewUrl = null;
    }
}

answerPhoto.addEventListener("change", () => {
    const file = answerPhoto.files[0];

    if (answerPreviewUrl) {
        URL.revokeObjectURL(answerPreviewUrl);
        answerPreviewUrl = null;
    }

    if (!file) {
        clearAnswerPhoto();
        return;
    }

    answerPhotoName.textContent = file.name;
    answerPreviewUrl = URL.createObjectURL(file);
    answerPreview.src = answerPreviewUrl;
    answerPreview.hidden = false;
    removeAnswerPhoto.hidden = false;
});

removeAnswerPhoto.addEventListener("click", clearAnswerPhoto);

// Пока сервера нет, форма не должна отправляться
document.getElementById("answer-form").addEventListener("submit", (event) => {
    event.preventDefault();
});