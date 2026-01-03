// localStorage Management Functions
function getUsers() {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [];
}

function saveUser(user) {
    const users = getUsers();
    const existingIndex = users.findIndex(u => u.email === user.email);
    if (existingIndex >= 0) {
        users[existingIndex] = user;
    } else {
        users.push(user);
    }
    localStorage.setItem('users', JSON.stringify(users));
}

function getUserByEmail(email) {
    const users = getUsers();
    return users.find(u => u.email === email);
}

function getAttendanceRecords() {
    const records = localStorage.getItem('attendanceRecords');
    return records ? JSON.parse(records) : [];
}

function saveAttendanceRecord(record) {
    const records = getAttendanceRecords();
    const existingIndex = records.findIndex(r => r.id === record.id);
    if (existingIndex >= 0) {
        records[existingIndex] = record;
    } else {
        if (!record.id) {
            const lastId = parseInt(localStorage.getItem('lastAttendanceId') || '0');
            record.id = lastId + 1;
            localStorage.setItem('lastAttendanceId', (lastId + 1).toString());
        }
        records.push(record);
    }
    localStorage.setItem('attendanceRecords', JSON.stringify(records));
}

function deleteAttendanceRecord(id) {
    const records = getAttendanceRecords();
    const filtered = records.filter(r => r.id !== id);
    localStorage.setItem('attendanceRecords', JSON.stringify(filtered));
}

function getCurrentSession() {
    try {
        const session = localStorage.getItem('currentSession');
        if (!session) {
            return null;
        }
        const parsed = JSON.parse(session);
        // Validate session has required fields
        if (!parsed.email || !parsed.role) {
            console.warn('Invalid session data detected');
            return null;
        }
        return parsed;
    } catch (error) {
        console.error('Error reading session:', error);
        return null;
    }
}

function setCurrentSession(user) {
    try {
        if (!user || !user.email || !user.role) {
            throw new Error('Invalid user data for session');
        }
        localStorage.setItem('currentSession', JSON.stringify(user));
        // Verify the session was saved
        const saved = localStorage.getItem('currentSession');
        if (!saved) {
            throw new Error('Failed to save session to localStorage');
        }
        return true;
    } catch (error) {
        console.error('Error setting session:', error);
        // Handle quota exceeded error
        if (error.name === 'QuotaExceededError') {
            alert('Storage quota exceeded. Please clear some data and try again.');
        }
        return false;
    }
}

function clearSession() {
    localStorage.removeItem('currentSession');
}

// Validation Functions
function validateGmail(email) {
    return email && email.endsWith('@gmail.com');
}

function validatePassword(password, role) {
    if (role === 'professor') {
        return password === 'EEE LECTURER';
    } else if (role === 'student') {
        return password === 'EEE STUDENT';
    }
    return false;
}

// Utility Functions
function sortStudentsAlphabetically(students) {
    return students.sort((a, b) => {
        const nameA = a.name.toLowerCase();
        const nameB = b.name.toLowerCase();
        return nameA.localeCompare(nameB);
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}

function checkSession() {
    const session = getCurrentSession();
    if (!session) {
        window.location.href = 'index.html';
        return null;
    }
    return session;
}

function getAllStudents() {
    const users = getUsers();
    return users.filter(u => u.role === 'student');
}

function getAllProfessors() {
    const users = getUsers();
    return users.filter(u => u.role === 'professor');
}

function deleteUser(email) {
    const users = getUsers();
    const filtered = users.filter(u => u.email !== email);
    localStorage.setItem('users', JSON.stringify(filtered));
    
    // Remove from attendance records
    const records = getAttendanceRecords();
    records.forEach(record => {
        record.students = record.students.filter(s => s.email !== email);
    });
    localStorage.setItem('attendanceRecords', JSON.stringify(records));
}

// Login Function
function handleLogin(email, password, role) {
    if (!validateGmail(email)) {
        alert('Please enter a valid Gmail address (@gmail.com)');
        return false;
    }
    
    if (!validatePassword(password, role)) {
        alert(`Invalid password for ${role}. Professors: "EEE LECTURER", Students: "EEE STUDENT"`);
        return false;
    }
    
    const user = getUserByEmail(email);
    if (!user) {
        // New user - redirect to registration
        setCurrentSession({ email, role, isNew: true });
        window.location.href = 'register.html';
        return true;
    }
    
    if (user.role !== role) {
        alert(`This email is registered as a ${user.role}, not a ${role}`);
        return false;
    }
    
    // Existing user - set session and go to dashboard
    setCurrentSession(user);
    window.location.href = 'dashboard.html';
    return true;
}

// Registration Function
function handleRegistration(formData, role) {
    try {
        // Validate Gmail
        if (!validateGmail(formData.email)) {
            alert('Please enter a valid Gmail address (@gmail.com)');
            return false;
        }
        
        // Validate required fields based on role
        if (role === 'professor') {
            if (!formData.name || !formData.phone || !formData.email || !formData.estate) {
                alert('Please fill in all required fields');
                return false;
            }
        } else if (role === 'student') {
            if (!formData.name || !formData.registerNumber || !formData.rollNumber || !formData.phone || !formData.email) {
                alert('Please fill in all required fields');
                return false;
            }
        }
        
        // Check for existing user
        const existingUser = getUserByEmail(formData.email);
        if (existingUser && !existingUser.isNew) {
            alert('This email is already registered');
            return false;
        }
        
        // Create user object
        const user = {
            ...formData,
            role: role,
            isNew: false
        };
        
        // Save user to localStorage
        saveUser(user);
        
        // Verify user was saved
        const savedUser = getUserByEmail(formData.email);
        if (!savedUser) {
            throw new Error('Failed to save user data');
        }
        
        // Set session
        setCurrentSession(user);
        
        // Verify session was set
        const session = getCurrentSession();
        if (!session || session.email !== formData.email) {
            throw new Error('Failed to set session');
        }
        
        // Small delay to ensure localStorage operations complete
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 100);
        
        return true;
    } catch (error) {
        console.error('Registration error:', error);
        alert('An error occurred during registration. Please try again.');
        return false;
    }
}

