// Check authentication
if (!utils.isAuthenticated()) {
    window.location.href = '/index.html';
}

const user = utils.getCurrentUser();
if (user.role !== 'faculty') {
    window.location.href = '/index.html';
}

document.getElementById('userName').textContent = user.name;

let allFeedback = [];
let allSubjects = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadSubjects();
    loadFeedback();
    // Attach faculty add subject handler
    const addForm = document.getElementById('facultyAddSubjectForm');
    if (addForm) {
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('facultySubjectName').value.trim();
            const description = document.getElementById('facultySubjectDescription').value.trim();

            try {
                await api.subjects.create(name, description);
                utils.showAlert('dashboardAlert', 'Subject added successfully', 'success');
                e.target.reset();
                loadSubjects();
                loadFeedback();
            } catch (err) {
                utils.showAlert('dashboardAlert', err.message || 'Failed to add subject', 'error');
            }
        });
    }
});

// Load subjects for filter
async function loadSubjects() {
    try {
        const response = await api.subjects.getAll();
        allSubjects = response.subjects;
        
        const select = document.getElementById('filterSubject');
        select.innerHTML = '<option value="">All Subjects</option>';
        
        allSubjects.forEach(subject => {
            const option = document.createElement('option');
            option.value = subject.id;
            option.textContent = subject.name;
            select.appendChild(option);
        });

        // Render subjects list with ownership indicator
        renderSubjectsList(allSubjects);
    } catch (error) {
        console.error('Failed to load subjects:', error);
    }
}

// Render a simple subjects list and indicate which were created by the current faculty
function renderSubjectsList(subjects) {
    const container = document.getElementById('subjectsList');
    if (!container) return;

    if (!subjects || subjects.length === 0) {
        container.innerHTML = '<p class="empty-state">No subjects found</p>';
        return;
    }

    // Build list
    const list = document.createElement('div');
    list.className = 'subject-items';

    subjects.forEach(sub => {
        const item = document.createElement('div');
        item.className = 'subject-item';
        item.innerHTML = `
            <div class="subject-main">
                <strong>${escapeHtml(sub.name)}</strong>
                <div class="subject-desc">${escapeHtml(sub.description || '')}</div>
            </div>
            <div class="subject-meta">
                ${sub.created_by === user.id ? '<span class="badge badge-success">Created by you</span>' : ''}
            </div>
        `;
        list.appendChild(item);
    });

    container.innerHTML = '';
    container.appendChild(list);
}

// Small escape helper to avoid injecting raw HTML (brief)
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Load feedback
async function loadFeedback(filters = {}) {
    try {
        const response = await api.feedback.getAll(filters);
        allFeedback = response.feedback;
        
        displayFeedback(allFeedback);
        updateStatistics(allFeedback);
        createCharts(allFeedback);
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to load feedback', 'error');
    }
}

// Display feedback in table
function displayFeedback(feedbacks) {
    const tbody = document.getElementById('feedbackTableBody');
    
    if (feedbacks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No feedback found</td></tr>';
        return;
    }
    
    tbody.innerHTML = feedbacks.map(fb => `
        <tr>
            <td>${utils.formatDate(fb.created_at)}</td>
            <td>${fb.subject_name}</td>
            <td>${fb.student_name}</td>
            <td><span class="badge rating-${fb.rating}">${utils.formatStars(fb.rating)}</span></td>
            <td>${fb.suggestion || 'No comments'}</td>
        </tr>
    `).join('');
}

// Update statistics
function updateStatistics(feedbacks) {
    document.getElementById('totalFeedback').textContent = feedbacks.length;
    
    if (feedbacks.length > 0) {
        const avgRating = feedbacks.reduce((sum, fb) => sum + fb.rating, 0) / feedbacks.length;
        document.getElementById('avgRating').textContent = avgRating.toFixed(2);
    } else {
        document.getElementById('avgRating').textContent = '0.0';
    }
    
    const uniqueSubjects = new Set(feedbacks.map(fb => fb.subject_id));
    document.getElementById('totalSubjects').textContent = uniqueSubjects.size;
}

// Create charts
function createCharts(feedbacks) {
    createRatingDistributionChart(feedbacks);
    createSubjectRatingsChart(feedbacks);
}

// Rating distribution chart
function createRatingDistributionChart(feedbacks) {
    const ratingCounts = [0, 0, 0, 0, 0];
    feedbacks.forEach(fb => {
        ratingCounts[fb.rating - 1]++;
    });
    
    const ctx = document.getElementById('ratingDistChart').getContext('2d');
    
    if (window.ratingDistChart) {
        window.ratingDistChart.destroy();
    }
    
    window.ratingDistChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['1 Star', '2 Stars', '3 Stars', '4 Stars', '5 Stars'],
            datasets: [{
                data: ratingCounts,
                backgroundColor: [
                    'rgba(255, 99, 132, 0.6)',
                    'rgba(255, 159, 64, 0.6)',
                    'rgba(255, 205, 86, 0.6)',
                    'rgba(75, 192, 192, 0.6)',
                    'rgba(54, 162, 235, 0.6)'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Subject ratings chart
function createSubjectRatingsChart(feedbacks) {
    const subjectRatings = {};
    
    feedbacks.forEach(fb => {
        if (!subjectRatings[fb.subject_name]) {
            subjectRatings[fb.subject_name] = [];
        }
        subjectRatings[fb.subject_name].push(fb.rating);
    });
    
    const labels = Object.keys(subjectRatings);
    const data = labels.map(subject => {
        const ratings = subjectRatings[subject];
        return ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
    });
    
    const ctx = document.getElementById('subjectRatingsChart').getContext('2d');
    
    if (window.subjectRatingsChart) {
        window.subjectRatingsChart.destroy();
    }
    
    window.subjectRatingsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Average Rating',
                data: data,
                backgroundColor: 'rgba(75, 192, 192, 0.6)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 5
                }
            }
        }
    });
}

// Apply filters
function applyFilters() {
    const filters = {};
    
    const subjectId = document.getElementById('filterSubject').value;
    if (subjectId) {
        filters.subject_id = subjectId;
    }
    
    const rating = document.getElementById('filterRating').value;
    if (rating) {
        filters.rating = rating;
    }
    
    loadFeedback(filters);
}

// Export feedback to CSV
function exportFeedback() {
    if (allFeedback.length === 0) {
        alert('No feedback to export');
        return;
    }
    
    const csv = [
        ['Date', 'Subject', 'Student', 'Rating', 'Feedback'],
        ...allFeedback.map(fb => [
            utils.formatDate(fb.created_at),
            fb.subject_name,
            fb.student_name,
            fb.rating,
            (fb.suggestion || '').replace(/,/g, ';')
        ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `feedback-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
}
