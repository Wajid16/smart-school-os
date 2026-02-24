// AMS ID Card Generator Logic (Production Version)

// State
let students = [];

// Elements
const serverUrlInput = document.getElementById('server-url');
const apiKeyInput = document.getElementById('api-key');
const schoolNameInput = document.getElementById('school-name');
const fetchBtn = document.getElementById('fetch-btn');
const printBtn = document.getElementById('print-btn');
const statusMsg = document.getElementById('status-msg');
const cardGrid = document.getElementById('card-grid');

// Init
document.addEventListener('DOMContentLoaded', () => {
    // Load saved config
    const saved = JSON.parse(localStorage.getItem('ams_print_config') || '{}');
    if (saved.url) serverUrlInput.value = saved.url;
    if (saved.key) apiKeyInput.value = saved.key;
    if (saved.schoolName) schoolNameInput.value = saved.schoolName;
});

// Fetch Students via N8N Webhook (like Scanner PWA)
fetchBtn.addEventListener('click', async () => {
    let url = serverUrlInput.value.trim();
    const key = apiKeyInput.value.trim();
    const schoolName = schoolNameInput.value.trim() || 'Institution';

    if (!url || !key) {
        showStatus('Please provide the Server URL and API Key', 'error');
        return;
    }

    // Auto-correct if they accidentally pasted the attendance webhook
    if (url.includes('ams-attendance')) {
        url = url.replace('ams-attendance', 'ams-students');
        serverUrlInput.value = url;
    }

    // Save config
    localStorage.setItem('ams_print_config', JSON.stringify({ url, key, schoolName }));

    showStatus('Connecting to server...', 'normal');
    fetchBtn.disabled = true;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${key}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.status === 401 || response.status === 403) {
            throw new Error('Invalid API Key');
        }

        if (!response.ok) {
            throw new Error(`Server returned error ${response.status}`);
        }

        const data = await response.json();
        
        if (!Array.isArray(data)) {
            throw new Error('Server returned invalid data format');
        }

        // Keep active members
        students = data.filter(s => s.status === 'active' || s.status === undefined);
        
        // Sort by Class then Roll No
        students.sort((a, b) => {
            if (a.class !== b.class) return (a.class || '').localeCompare(b.class || '');
            return (a.roll_no || 0) - (b.roll_no || 0);
        });

        renderCards(students, schoolName);

        showStatus(`Loaded ${students.length} active members. Ready to print.`, 'success');
        printBtn.disabled = false;
        fetchBtn.disabled = false;

    } catch (err) {
        console.error(err);
        showStatus(`Error: ${err.message}`, 'error');
        fetchBtn.disabled = false;
    }
});

// Print
printBtn.addEventListener('click', () => {
    window.print();
});

// Render Cards
function renderCards(studentList, printTitle) {
    cardGrid.innerHTML = '';

    if (studentList.length === 0) {
        cardGrid.innerHTML = '<div class="placeholder-msg">No active members found.</div>';
        return;
    }

    studentList.forEach(student => {
        const card = document.createElement('div');
        card.className = 'id-card';

        // Card HTML Structure
        card.innerHTML = `
            <div class="card-left">
                <div class="school-name">${escapeHtml(printTitle)}</div>
                <div class="student-name">${escapeHtml(student.name)}</div>
                <div class="student-details">
                    Dept/Class: ${escapeHtml(student.class)}<br>
                    ID/Roll: ${student.roll_no || '—'}<br>
                    QR Code: ${eventuallyShortenId(student.student_id)}
                </div>
                <div class="card-footer">AMS • Automated Attendance</div>
            </div>
            <div class="card-right">
                <div id="qr-${student.id || student.student_id}" class="qr-code"></div>
            </div>
        `;

        cardGrid.appendChild(card);

        // Generate QR
        setTimeout(() => {
            new QRCode(document.getElementById(`qr-${student.id || student.student_id}`), {
                text: student.student_id, // The raw ID to scan (e.g., TIME-STF-0001)
                width: 90,
                height: 90,
                colorDark: "#000000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        }, 10);
    });
}

// Helpers
function showStatus(msg, type) {
    statusMsg.textContent = msg;
    statusMsg.className = `status-msg ${type}`;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function eventuallyShortenId(id) {
    return id.length > 20 ? id.substring(0, 20) + '...' : id;
}
