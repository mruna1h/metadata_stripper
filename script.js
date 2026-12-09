
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const resultsContainer = document.getElementById('results');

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
    if (!dropzone.contains(e.relatedTarget)) {
        dropzone.classList.remove('drag-over');
    }
});

dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
});

async function handleFiles(fileList) {
    const validFiles = Array.from(fileList).filter((file) => {
        if (!ALLOWED_TYPES.includes(file.type)) {
            console.warn(`Skipped unsupported file: ${file.name}`);
            return false;
        }
        return true;
    });

    for (const file of validFiles) {
        await processImage(file);
    }
}

async function processImage(file) {
    try {
        const exifData = await exifr.parse(file);

        const img = await loadImage(file);

        const cleanBlob = await stripMetadata(img, file.type);

        renderResultCard({
            file,
            width: img.naturalWidth,
            height: img.naturalHeight,
            exifData,
            cleanBlob
        });

    } catch (err) {
        console.error(`Failed to process ${file.name}:`, err);
    }
}

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(img);
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Image decoding failed'));
        };

        img.src = objectUrl;
    });
}

function stripMetadata(img, mimeType) {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error('Canvas export returned null Blob'));
                return;
            }

            resolve(blob);
        }, mimeType);
    });
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

function renderResultCard({ file, width, height, exifData, cleanBlob }) {
    const cleanUrl = URL.createObjectURL(cleanBlob);

    const savedBytes = file.size - cleanBlob.size;
    const savedPercent = ((savedBytes / file.size) * 100).toFixed(1);

    const diffLabel = savedBytes >= 0
        ? `-${formatBytes(savedBytes)} (${savedPercent}%)`
        : `+${formatBytes(Math.abs(savedBytes))} (re-encoded)`;

    const card = document.createElement('article');
    card.className = 'result-card';

    card.innerHTML = `
        <div class="card-header">
            <div>
                <div class="file-title"></div>
                <div class="file-dims">${width} × ${height} px • ${file.type}</div>
            </div>
            <a class="btn-download">Download Clean</a>
        </div>

        <div class="size-bar">
            <div>
                <span>Original Size</span>
                <strong>${formatBytes(file.size)}</strong>
            </div>
            <div>
                <span>Scrubbed Size</span>
                <strong>${formatBytes(cleanBlob.size)}</strong>
            </div>
            <div>
                <span>Difference</span>
                <strong class="badge-clean">${diffLabel}</strong>
            </div>
        </div>
    `;

    card.querySelector('.file-title').textContent = file.name;

    const downloadLink = card.querySelector('.btn-download');
    downloadLink.href = cleanUrl;
    downloadLink.download = `clean_${file.name}`;

    const entries = exifData
        ? Object.entries(exifData).filter(([, v]) => v !== undefined && v !== null)
        : [];

    if (entries.length === 0) {
        const emptyMsg = document.createElement('p');
        emptyMsg.className = 'no-exif';
        emptyMsg.textContent = 'No EXIF or GPS metadata headers found in this image.';
        card.appendChild(emptyMsg);
    } else {
        const box = document.createElement('div');
        box.className = 'exif-box';

        const table = document.createElement('table');
        table.className = 'exif-table';

        for (const [key, value] of entries) {
            const row = document.createElement('tr');

            const keyCell = document.createElement('td');
            keyCell.className = 'exif-key';
            keyCell.textContent = key;

            const valCell = document.createElement('td');
            valCell.className = 'exif-val';

            if (value instanceof Date) {
                valCell.textContent = value.toISOString();
            } else if (typeof value === 'object') {
                valCell.textContent = JSON.stringify(value);
            } else {
                valCell.textContent = String(value);
            }

            row.append(keyCell, valCell);
            table.appendChild(row);
        }

        box.appendChild(table);
        card.appendChild(box);
    }

    resultsContainer.prepend(card);
}
