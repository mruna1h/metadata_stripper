const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');

const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

dropzone.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    fileInput.value = '';
});

dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
});

dropzone.addEventListener('dragleave', (e) => {
    if(!dropzone.contains(e.relatedTarget)) {
        dropzone.classList.remove('drag-over');
    }
});

dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
});

function handleFiles(fileList) {
  const files = Array.from(fileList); 

  files.forEach((file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      console.warn(`Skipped unsupported file: ${file.name} (${file.type || 'unknown'})`);
      return;
    }

    console.log({
      name: file.name,
      type: file.type,
      sizeBytes: file.size,
      sizeKB: `${(file.size / 1024).toFixed(2)} KB`
    });
  });
}