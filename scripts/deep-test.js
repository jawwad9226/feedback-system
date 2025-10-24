const http = require('http');

function request(path, method='GET', body=null, token=null) {
  const options = {
    hostname: 'localhost',
    port: 5000,
    path,
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  };
  if (token) options.headers['Authorization'] = 'Bearer ' + token;

  return new Promise((resolve, reject) => {
    const req = http.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : null;
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

(async () => {
  try {
    const ts = Date.now();
    const studentEmail = `deep-test-student-${ts}@example.com`;
    const studentName = `Deep Test Student ${ts}`;

    console.log('1) Registering student', studentEmail);
    const reg = await request('/api/auth/register', 'POST', { name: studentName, email: studentEmail, password: 'student123', role: 'student' });
    console.log(' ->', reg.status, reg.body);

    console.log('2) Admin login');
    const admLogin = await request('/api/auth/login', 'POST', { email: 'admin@college.com', password: 'admin123' });
    console.log(' ->', admLogin.status, admLogin.body && admLogin.body.user && admLogin.body.user.email);
    const adminToken = admLogin.body && admLogin.body.token;

    if (!adminToken) throw new Error('Admin login failed');

    console.log('3) Fetch pending users');
    const pending = await request('/api/admin/pending', 'GET', null, adminToken);
    console.log(' -> pending counts:', pending.body && pending.body.students && pending.body.students.length, pending.body && pending.body.faculty && pending.body.faculty.length);

    // find our student
    const found = (pending.body.students || []).find(s => s.email === studentEmail);
    if (!found) throw new Error('Pending student not found');

    console.log('4) Approving student id', found.id);
    const approve = await request('/api/admin/approve', 'POST', { role: 'student', id: found.id }, adminToken);
    console.log(' ->', approve.status, approve.body);

    console.log('5) Student login');
    const stLogin = await request('/api/auth/login', 'POST', { email: studentEmail, password: 'student123' });
    console.log(' ->', stLogin.status, stLogin.body && stLogin.body.user && stLogin.body.user.email);
    const stToken = stLogin.body && stLogin.body.token;

    console.log('6) Student submit feedback');
    const fb = await request('/api/feedback', 'POST', { subject_id: 1, rating: 5, suggestion: 'Deep test feedback' }, stToken);
    console.log(' ->', fb.status, fb.body);

    console.log('7) Faculty login');
    const facLogin = await request('/api/auth/login', 'POST', { email: 'john.smith@college.com', password: 'faculty123' });
    console.log(' ->', facLogin.status, facLogin.body && facLogin.body.user && facLogin.body.user.email);
    const facToken = facLogin.body && facLogin.body.token;
    const facId = facLogin.body && facLogin.body.user && facLogin.body.user.id;

    console.log('8) Faculty create subject');
    const subjectName = `Deep Subject ${ts}`;
    const createSub = await request('/api/subjects', 'POST', { name: subjectName, description: 'Created by deep test' }, facToken);
    console.log(' ->', createSub.status, createSub.body);
    const createdId = createSub.body && createSub.body.id;
    console.log(' -> created subject id:', createdId);

    console.log('9) Fetch subjects (list) and verify created_by');
    const subs = await request('/api/subjects', 'GET', null, facToken);
    const mySub = (subs.body.subjects || []).find(s => s.name === subjectName);
    if (!mySub) throw new Error('Created subject not found');
    console.log(' -> found subject:', mySub);
    console.log(' -> created_by:', mySub.created_by, 'faculty id:', facId);

    if (Number(mySub.created_by) === Number(facId)) {
      console.log('created_by matches faculty id — PASS');
    } else {
      console.error('created_by DOES NOT match — FAIL');
      // Try fetching single subject by id to see stored row
      if (createdId) {
        const single = await request(`/api/subjects/${createdId}`, 'GET', null, facToken);
        console.log('Single-subject fetch ->', single.status, single.body);
      }
      process.exitCode = 2;
    }

    console.log('10) Admin fetch feedbacks to confirm feedback entry');
    const admFeed = await request('/api/feedback', 'GET', null, adminToken);
    console.log(' -> feedback count:', admFeed.body && admFeed.body.count);

    console.log('Deep test completed.');
  } catch (err) {
    console.error('Deep test error:', err);
    process.exitCode = 1;
  }
})();
