// Check authentication
if (!utils.isAuthenticated()) {
    window.location.href = '/index.html';
}

const user = utils.getCurrentUser();
if (user.role !== 'student') {
    window.location.href = '/index.html';
}

// Display user name
document.getElementById('userName').textContent = user.name;

let selectedRating = 0;
let allSubjects = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadSubjects();
    loadMyFeedback();
    loadSummaryChart();
    initStarRating();
});

// Star rating functionality
function initStarRating() {
    const stars = document.querySelectorAll('.star');
    
    stars.forEach(star => {
        star.addEventListener('click', () => {
            selectedRating = parseInt(star.dataset.rating);
            document.getElementById('ratingInput').value = selectedRating;
            updateStarDisplay();
        });
        
        star.addEventListener('mouseenter', () => {
            const rating = parseInt(star.dataset.rating);
            highlightStars(rating);
        });
    });
    
    document.querySelector('.star-rating').addEventListener('mouseleave', () => {
        updateStarDisplay();
    });
}

function highlightStars(rating) {
    const stars = document.querySelectorAll('.star');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

function updateStarDisplay() {
    highlightStars(selectedRating);
}

// Load subjects
async function loadSubjects() {
    try {
        const response = await api.subjects.getAll();
        allSubjects = response.subjects;
        
        const select = document.getElementById('subjectSelect');
        select.innerHTML = '<option value="">-- Choose a subject --</option>';
        
        allSubjects.forEach(subject => {
            const option = document.createElement('option');
            option.value = subject.id;
            option.textContent = subject.name;
            select.appendChild(option);
        });
    } catch (error) {
        utils.showAlert('dashboardAlert', 'Failed to load subjects', 'error');
    }
}

// Submit feedback form
document.getElementById('feedbackForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const subject_id = document.getElementById('subjectSelect').value;
    const rating = parseInt(document.getElementById('ratingInput').value);
    const suggestion = document.getElementById('suggestionText').value.trim();
    
    if (!subject_id) {
        utils.showAlert('dashboardAlert', 'Please select a subject', 'error');
        return;
    }
    
    if (!rating) {
        utils.showAlert('dashboardAlert', 'Please select a rating', 'error');
        return;
    }
    
    try {
        await api.feedback.submit(subject_id, rating, suggestion);
        utils.showAlert('dashboardAlert', 'Feedback submitted successfully!', 'success');
        
        // Reset form
        e.target.reset();
        selectedRating = 0;
        updateStarDisplay();
        
        // Reload feedback
        loadMyFeedback();
        loadSummaryChart();
    } catch (error) {
        utils.showAlert('dashboardAlert', error.message, 'error');
    }
});

// Load my feedback history
async function loadMyFeedback() {
    try {
        const response = await api.feedback.getByStudent(user.id);
        const feedbacks = response.feedback;
        
        const container = document.getElementById('feedbackHistory');
        
        if (feedbacks.length === 0) {
            container.innerHTML = '<p class="empty-state">You haven\'t submitted any feedback yet.</p>';
            return;
        }
        
        container.innerHTML = feedbacks.map(fb => `
            <div class="feedback-item">
                <div class="feedback-header">
                    <h4>${fb.subject_name}</h4>
                    <span class="rating">${utils.formatStars(fb.rating)}</span>
                </div>
                <p class="feedback-text">${fb.suggestion || 'No comments provided'}</p>
                <span class="feedback-date">${utils.formatDate(fb.created_at)}</span>
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('feedbackHistory').innerHTML = 
            '<p class="error">Failed to load feedback history</p>';
    }
}

// Load summary chart
async function loadSummaryChart() {
    try {
        const response = await api.feedback.getSummary();
        const summary = response.summary;
        
        const ctx = document.getElementById('ratingsChart').getContext('2d');
        
        // Destroy existing chart if any
        if (window.summaryChart) {
            window.summaryChart.destroy();
        }
        
        window.summaryChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: summary.map(s => s.subject_name),
                datasets: [{
                    label: 'Average Rating',
                    data: summary.map(s => s.average_rating),
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 5,
                        ticks: {
                            stepSize: 1
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Average Ratings by Subject'
                    }
                }
            }
        });
    } catch (error) {
        console.error('Failed to load chart:', error);
    }
}
