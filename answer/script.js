var form = document.getElementById('answerForm');
var text = document.getElementById('answerText');
var image = document.getElementById('answerImage');
var preview = document.getElementById('imagePreview');
var textError = document.getElementById('textError');
var imageError = document.getElementById('imageError');
var status = document.getElementById('status');
var success = document.getElementById('successMessage');
var submitBtn = document.getElementById('submitBtn');

image.addEventListener('change', function () {
  var file = image.files[0];
  if (!file) {
    preview.style.display = 'none';
    return;
  }
  var reader = new FileReader();
  reader.onload = function (e) {
    preview.src = e.target.result;
    preview.style.display = 'block';
  };
  reader.readAsDataURL(file);
});

form.addEventListener('submit', function (event) {
  event.preventDefault();

  var ok = true;

  if (text.value.trim().length === 0) {
    textError.classList.add('show');
    ok = false;
  } else {
    textError.classList.remove('show');
  }

  if (image.files.length === 0) {
    imageError.classList.add('show');
    ok = false;
  } else {
    imageError.classList.remove('show');
  }

  if (!ok) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Отправляем...';

  setTimeout(function () {
    status.textContent = 'Отправлено';
    success.style.display = 'block';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Отправить ответ';
    form.reset();
    preview.style.display = 'none';
  }, 500);
});

document.getElementById('birilBtn').addEventListener('click', function () {
  alert('Переход к Бирилу');
});