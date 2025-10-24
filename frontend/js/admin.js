// Check authentication
if (!utils.isAuthenticated()) {
    window.location.href = '/index.html';
}

const user = utils.getCurrentUser();
if (user.role !== 'admin') {
    window.location.href = '/index.html';
}

document.getElementById('userName').textContent = user.name;

let allSubjects = [];
let deleteTarget = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadSubjects();
    loadAllFeedback();
    loadPendingUsers();
});

// Load pending users for approval
async function loadPendingUsers() {
    try {
        const response = await api.admin.getPending();

        const tbody = document.getElementById('pendingUsersBody');
        const rows = [];

        response.students.forEach(s => {
            rows.push(`<tr>
                <td>Student</td>
                <td>${s.id}</td>
                <td>${s.name}</td>
                <td>${s.email}</td>
                <td>-</td>
                <td>${utils.formatDate(s.created_at)}</td>
                <td><button class="btn btn-sm btn-primary" onclick="approveUser('student', ${s.id})">Approve</button></td>
            </tr>`);
        });

        response.faculty.forEach(f => {
            rows.push(`<tr>
                <td>Faculty</td>
                <td>${f.id}</td>
                <td>${f.name}</td>
                <td>${f.email}</td>
                <td>${f.department || '-'}</td>
                <td>${utils.formatDate(f.created_at)}</td>
                <td><button class="btn btn-sm btn-primary" onclick="approveUser('faculty', ${f.id})">Approve</button></td>
            </tr>`);
        });

        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No pending users</td></tr>';
        } else {
            tbody.innerHTML = rows.join('');
        }
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to load pending users', 'error');
    }
}

// Approve user
async function approveUser(role, id) {
    try {
        await api.admin.approve(role, id);
        utils.showAlert('dashboardAlert', 'User approved successfully', 'success');
        loadPendingUsers();
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to approve user', 'error');
    }
}

// Load system statistics
async function loadStats() {
    try {
        const response = await api.feedback.getStats();
        const stats = response.stats;
        
        document.getElementById('totalStudents').textContent = stats.total_students;
        document.getElementById('totalFaculty').textContent = stats.total_faculty;
        document.getElementById('totalSubjects').textContent = stats.total_subjects;
        document.getElementById('totalFeedbacks').textContent = stats.total_feedbacks;
        document.getElementById('overallRating').textContent = stats.overall_avg_rating || '0.0';
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to load statistics', 'error');
    }
}

// Load subjects
async function loadSubjects() {
    try {
        const response = await api.subjects.getAll();
        allSubjects = response.subjects;
        
        displaySubjects(allSubjects);
        populateSubjectFilters(allSubjects);
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to load subjects', 'error');
    }
}

// Display subjects table
function displaySubjects(subjects) {
    const tbody = document.getElementById('subjectsTableBody');
    
    if (subjects.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No subjects found</td></tr>';
        return;
    }
    
    tbody.innerHTML = subjects.map(subject => `
        <tr>
            <td>${subject.id}</td>
            <td>${subject.name}</td>
            <td>${subject.description || 'N/A'}</td>
            <td>${utils.formatDate(subject.created_at)}</td>
            <td>
                <button onclick="deleteSubject(${subject.id})" class="btn btn-sm btn-danger">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Add subject form
document.getElementById('addSubjectForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('subjectName').value.trim();
    const description = document.getElementById('subjectDescription').value.trim();
    
    try {
        await api.subjects.create(name, description);
        utils.showAlert('dashboardAlert', 'Subject added successfully', 'success');
        
        e.target.reset();
        loadSubjects();
        loadStats();
    } catch (error) {
        utils.showAlert('dashboardAlert', error.message, 'error');
    }
});

// Delete subject
function deleteSubject(id) {
    deleteTarget = { type: 'subject', id };
    document.getElementById('deleteModal').style.display = 'flex';
}

// Close delete modal
function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
    deleteTarget = null;
}

// Confirm delete
async function confirmDelete() {
    if (!deleteTarget) return;
    
    try {
        if (deleteTarget.type === 'subject') {
            await api.subjects.delete(deleteTarget.id);
            utils.showAlert('dashboardAlert', 'Subject deleted successfully', 'success');
            loadSubjects();
            loadStats();
        } else if (deleteTarget.type === 'feedback') {
            await api.feedback.delete(deleteTarget.id);
            utils.showAlert('dashboardAlert', 'Feedback deleted successfully', 'success');
            loadAllFeedback();
            loadStats();
        }
    } catch (error) {
        utils.showAlert('dashboardAlert', error.message, 'error');
    } finally {
        closeDeleteModal();
    }
}

// Populate subject filters
function populateSubjectFilters(subjects) {
    const select = document.getElementById('adminFilterSubject');
    select.innerHTML = '<option value="">All Subjects</option>';
    
    subjects.forEach(subject => {
        const option = document.createElement('option');
        option.value = subject.id;
        option.textContent = subject.name;
        select.appendChild(option);
    });
}

// Load all feedback
async function loadAllFeedback() {
    try {
        const filters = {};
        const subjectId = document.getElementById('adminFilterSubject').value;
        if (subjectId) {
            filters.subject_id = subjectId;
        }
        
        const response = await api.feedback.getAll(filters);
        const feedbacks = response.feedback;
        
        displayFeedbackTable(feedbacks);
        createCharts(feedbacks);
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to load feedback', 'error');
    }
}

// Display feedback table
function displayFeedbackTable(feedbacks) {
    const tbody = document.getElementById('feedbackTableBody');
    
    if (feedbacks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No feedback found</td></tr>';
        return;
    }
    
    tbody.innerHTML = feedbacks.map(fb => `
        <tr>
            <td>${utils.formatDate(fb.created_at)}</td>
            <td>${fb.student_name}</td>
            <td>${fb.subject_name}</td>
            <td><span class="badge rating-${fb.rating}">${utils.formatStars(fb.rating)}</span></td>
            <td>${fb.suggestion || 'No comments'}</td>
            <td>
                <button onclick="deleteFeedback(${fb.id})" class="btn btn-sm btn-danger">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Delete feedback
function deleteFeedback(id) {
    deleteTarget = { type: 'feedback', id };
    document.getElementById('deleteModal').style.display = 'flex';
}

// Create charts
function createCharts(feedbacks) {
    createTrendsChart(feedbacks);
    createDistributionChart(feedbacks);
}

// Trends chart
function createTrendsChart(feedbacks) {
    const subjectStats = {};
    
    feedbacks.forEach(fb => {
        if (!subjectStats[fb.subject_name]) {
            subjectStats[fb.subject_name] = { total: 0, count: 0 };
        }
        subjectStats[fb.subject_name].total += fb.rating;
        subjectStats[fb.subject_name].count += 1;
    });
    
    const labels = Object.keys(subjectStats);
    const data = labels.map(subject => 
        subjectStats[subject].total / subjectStats[subject].count
    );
    
    const ctx = document.getElementById('trendsChart').getContext('2d');
    
    if (window.trendsChart) {
        window.trendsChart.destroy();
    }
    
    window.trendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Average Rating',
                data: data,
                borderColor: 'rgba(75, 192, 192, 1)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                tension: 0.1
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

// Distribution chart
function createDistributionChart(feedbacks) {
    const ratingCounts = [0, 0, 0, 0, 0];
    feedbacks.forEach(fb => {
        ratingCounts[fb.rating - 1]++;
    });
    
    const ctx = document.getElementById('distributionChart').getContext('2d');
    
    if (window.distributionChart) {
        window.distributionChart.destroy();
    }
    
    window.distributionChart = new Chart(ctx, {
        type: 'doughnut',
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

// Filter change handler
document.getElementById('adminFilterSubject').addEventListener('change', loadAllFeedback);
