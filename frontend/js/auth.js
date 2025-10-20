// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        
        // Update active tab button
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Update active form
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
        document.getElementById(`${tab}Form`).classList.add('active');
    });
});

// Login Form Handler
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = e.target.querySelector('button[type="submit"]');
    const btnText = btn.querySelector('.btn-text');
    const spinner = btn.querySelector('.spinner');
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const role = document.getElementById('loginRole').value;
    
    try {
        btn.disabled = true;
        btnText.style.display = 'none';
        spinner.style.display = 'inline-block';
        
        const response = await api.auth.login(email, password, role);
        
        if (response.success) {
            // Store token and user info
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));
            
            // Redirect based on role
            const dashboards = {
                'student': 'student-dashboard.html',
                'faculty': 'faculty-dashboard.html',
                'admin': 'admin-dashboard.html'
            };
            
            window.location.href = dashboards[role];
        }
    } catch (error) {
        utils.showAlert('loginAlert', error.message, 'error');
    } finally {
        btn.disabled = false;
        btnText.style.display = 'inline';
        spinner.style.display = 'none';
    }
});

// Register Form Handler
document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = e.target.querySelector('button[type="submit"]');
    const btnText = btn.querySelector('.btn-text');
    const spinner = btn.querySelector('.spinner');
    
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    
    if (password.length < 6) {
        utils.showAlert('registerAlert', 'Password must be at least 6 characters', 'error');
        return;
    }
    
    try {
        btn.disabled = true;
        btnText.style.display = 'none';
        spinner.style.display = 'inline-block';
        
        await api.auth.register(name, email, password, role);
        
        utils.showAlert('registerAlert', 'Registration successful! Please login.', 'success');
        
        // Switch to login tab after 2 seconds
        setTimeout(() => {
            document.querySelector('.tab-btn[data-tab="login"]').click();
            document.getElementById('loginEmail').value = email;
            document.getElementById('loginRole').value = role;
        }, 2000);
        
        e.target.reset();
    } catch (error) {
        utils.showAlert('registerAlert', error.message, 'error');
    } finally {
        btn.disabled = false;
        btnText.style.display = 'inline';
        spinner.style.display = 'none';
    }
});
