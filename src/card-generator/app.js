// AMS ID Card Generator Logic

// State
let students = [];
let supabase = null;

// Elements
const sbUrlInput = document.getElementById('sb-url');
const sbKeyInput = document.getElementById('sb-key');
const schoolIdInput = document.getElementById('school-id');
const fetchBtn = document.getElementById('fetch-btn');
const printBtn = document.getElementById('print-btn');
const statusMsg = document.getElementById('status-msg');
const cardGrid = document.getElementById('card-grid');

// Init
document.addEventListener('DOMContentLoaded', () => {
    // Load saved config
    const saved = JSON.parse(localStorage.getItem('ams_print_config') || '{}');
    if (saved.url) sbUrlInput.value = saved.url;
    if (saved.key) sbKeyInput.value = saved.key;
    if (saved.schoolId) schoolIdInput.value = saved.schoolId;
});

// Fetch Students
fetchBtn.addEventListener('click', async () => {
    const url = sbUrlInput.value.trim();
    const key = sbKeyInput.value.trim();
    const schoolId = schoolIdInput.value.trim();

    if (!url || !key || !schoolId) {
        showStatus('Please fill all fields', 'error');
        return;
    }

    // Save config
    localStorage.setItem('ams_print_config', JSON.stringify({ url, key, schoolId }));

    showStatus('Connecting to Supabase...', 'normal');
    fetchBtn.disabled = true;

    try {
        // Init Supabase
        supabase = window.supabase.createClient(url, key);

        // Fetch School Name (optional check)
        const { data: school, error: schoolErr } = await supabase
            .from('schools')
            .select('name')
            .eq('id', schoolId)
            .single();

        if (schoolErr) throw schoolErr;

        showStatus(`Fetching students for ${school.name}...`, 'normal');

        // Fetch Students
        const { data, error } = await supabase
            .from('students')
            .select('*')
            .eq('school_id', schoolId)
            .eq('status', 'active')
            .order('class', { ascending: true })
            .order('roll_no', { ascending: true });

        if (error) throw error;

        students = data;
        renderCards(students, school.name);

        showStatus(`Loaded ${students.length} active students. Ready to print.`, 'success');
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
function renderCards(studentList, schoolName) {
    cardGrid.innerHTML = '';

    if (studentList.length === 0) {
        cardGrid.innerHTML = '<div class="placeholder-msg">No active students found for this school.</div>';
        return;
    }

    studentList.forEach(student => {
        const card = document.createElement('div');
        card.className = 'id-card';

        // Card HTML Structure
        card.innerHTML = `
            <div class="card-left">
                <div class="school-name">${escapeHtml(schoolName)}</div>
                <div class="student-name">${escapeHtml(student.name)}</div>
                <div class="student-details">
                    Class: ${escapeHtml(student.class)}<br>
                    Roll No: ${student.roll_no || '—'}<br>
                    ID: ${eventuallyShortenId(student.student_id)}
                </div>
                <div class="card-footer">AMS • Automated Attendance</div>
            </div>
            <div class="card-right">
                <div id="qr-${student.id}" class="qr-code"></div>
            </div>
        `;

        cardGrid.appendChild(card);

        // Generate QR
        // We use a timeout to let the DOM settle, though not strictly needed for this lib
        setTimeout(() => {
            new QRCode(document.getElementById(`qr-${student.id}`), {
                text: student.student_id, // The raw ID to scan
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
    // If ID is very long, maybe truncate for display (not for QR)
    return id.length > 15 ? id.substring(0, 15) + '...' : id;
}
