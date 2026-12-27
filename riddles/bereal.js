const message = document.getElementById("bereal-message");
const activeSection = document.getElementById("bereal-active");
const timerElement = document.getElementById("bereal-timer");
const testStartButton = document.getElementById("test-start");

const duration = 5 * 60 * 1000;
let timerInterval;

function startBereal() {
    clearPhoto();
    const endTime = Date.now() + duration;

    message.textContent = "";
    activeSection.hidden = false;
    testStartButton.disabled = true;

    function updateTimer() {
        const remaining = Math.max(0, endTime - Date.now());
        const totalSeconds = Math.ceil(remaining / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        timerElement.textContent =
            `${String(minutes).padStart(2, "0")}:` +
            `${String(seconds).padStart(2, "0")}`;

        if (remaining === 0) {
            clearPhoto();
            clearInterval(timerInterval);
            activeSection.hidden = true;
            message.textContent = "Время Бирила закончилось.";
            testStartButton.disabled = false;
        }
    }

    updateTimer();
    timerInterval = setInterval(updateTimer, 1000);
}

testStartButton.addEventListener("click", startBereal);

const photoInput = document.getElementById("bereal-photo");
const photoName = document.getElementById("photo-name");

const photoPreview = document.getElementById("photo-preview");
const removePhotoButton = document.getElementById("remove-photo");

let previewUrl = null;

function clearPhoto() {
    photoInput.value = "";
    photoName.textContent = "Фотография не выбрана";
    photoPreview.removeAttribute("src");
    photoPreview.hidden = true;
    removePhotoButton.hidden = true;

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }
}

photoInput.addEventListener("change", () => {
    const file = photoInput.files[0];

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }

    photoName.textContent = file ? file.name : "Фотография не выбрана";

    if (file) {
        previewUrl = URL.createObjectURL(file);
        photoPreview.src = previewUrl;
        photoPreview.hidden = false;
        removePhotoButton.hidden = false;
    } else {
        photoPreview.removeAttribute("src");
        photoPreview.hidden = true;
        removePhotoButton.hidden = true;
    }
});

removePhotoButton.addEventListener("click", clearPhoto);