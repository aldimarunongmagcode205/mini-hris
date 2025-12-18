// Complete LocalStorage Database System for HRIS
const HRISStorage = {
    // Initialize with default data
    init() {
        console.log('Initializing HRIS Storage...');
        
        // Users storage
        if (!localStorage.getItem('hris_users')) {
            const defaultUsers = [
                { 
                    id: 1, 
                    username: 'admin', 
                    password: 'admin123', 
                    full_name: 'Administrator', 
                    role: 'admin', 
                    created_at: new Date().toISOString() 
                },
                { 
                    id: 2, 
                    username: 'staff', 
                    password: 'staff123', 
                    full_name: 'Staff Member', 
                    role: 'staff', 
                    created_at: new Date().toISOString() 
                }
            ];
            localStorage.setItem('hris_users', JSON.stringify(defaultUsers));
            console.log('Default users created');
        }

        // Applicants storage
        if (!localStorage.getItem('hris_applicants')) {
            localStorage.setItem('hris_applicants', JSON.stringify([]));
        }

        // Employment records storage
        if (!localStorage.getItem('hris_employment_records')) {
            localStorage.setItem('hris_employment_records', JSON.stringify([]));
        }

        // Character references storage
        if (!localStorage.getItem('hris_character_references')) {
            localStorage.setItem('hris_character_references', JSON.stringify([]));
        }

        // Current session
        if (!localStorage.getItem('hris_current_user')) {
            localStorage.setItem('hris_current_user', 'null');
        }

        console.log('HRIS Storage initialized');
    },

    // Session Management
    setCurrentUser(user) {
        const userWithoutPassword = { ...user };
        delete userWithoutPassword.password;
        localStorage.setItem('hris_current_user', JSON.stringify(userWithoutPassword));
    },

    getCurrentUser() {
        const user = localStorage.getItem('hris_current_user');
        return user !== 'null' ? JSON.parse(user) : null;
    },

    clearSession() {
        localStorage.setItem('hris_current_user', 'null');
    },

    // Authentication
    login(username, password) {
        const users = this.getAllUsers();
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
            this.setCurrentUser(user);
            return { success: true, user: user };
        }
        return { success: false, message: 'Invalid credentials' };
    },

    logout() {
        this.clearSession();
        return { success: true };
    },

    // User Management
    getAllUsers() {
        return JSON.parse(localStorage.getItem('hris_users')) || [];
    },

    getUserById(id) {
        const users = this.getAllUsers();
        return users.find(u => u.id === parseInt(id));
    },

    createUser(userData) {
        const users = this.getAllUsers();
        
        // Check if username exists
        if (users.find(u => u.username === userData.username)) {
            return { success: false, message: 'Username already exists' };
        }

        const newUser = {
            id: Date.now(),
            ...userData,
            created_at: new Date().toISOString()
        };

        users.push(newUser);
        localStorage.setItem('hris_users', JSON.stringify(users));
        return { success: true, user: newUser };
    },

    updateUser(id, updates) {
        const users = this.getAllUsers();
        const index = users.findIndex(u => u.id === parseInt(id));
        
        if (index === -1) return { success: false, message: 'User not found' };

        // Don't allow username change if it already exists
        if (updates.username && updates.username !== users[index].username) {
            if (users.find(u => u.username === updates.username && u.id !== parseInt(id))) {
                return { success: false, message: 'Username already exists' };
            }
        }

        users[index] = { ...users[index], ...updates };
        localStorage.setItem('hris_users', JSON.stringify(users));
        
        // Update current session if it's the same user
        const currentUser = this.getCurrentUser();
        if (currentUser && currentUser.id === parseInt(id)) {
            this.setCurrentUser(users[index]);
        }
        
        return { success: true, user: users[index] };
    },

    deleteUser(id) {
        const currentUser = this.getCurrentUser();
        if (currentUser && currentUser.id === parseInt(id)) {
            return { success: false, message: 'Cannot delete your own account' };
        }

        let users = this.getAllUsers();
        const filtered = users.filter(u => u.id !== parseInt(id));
        localStorage.setItem('hris_users', JSON.stringify(filtered));
        
        // Also delete user's applicants
        this.deleteApplicantsByUserId(id);
        
        return { success: true };
    },

    // Applicant/Biodata Management
    getAllApplicants() {
        const applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        const users = this.getAllUsers();
        
        // Join with user data
        return applicants.map(applicant => {
            const user = users.find(u => u.id === applicant.user_id);
            return {
                ...applicant,
                username: user ? user.username : 'Unknown'
            };
        });
    },

    getApplicantById(id) {
        const applicants = this.getAllApplicants();
        return applicants.find(a => a.id === parseInt(id));
    },

    getApplicantByUserId(userId) {
        const applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        return applicants.find(a => a.user_id === parseInt(userId));
    },

    createApplicant(applicantData) {
        const applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        const newApplicant = {
            id: Date.now(),
            ...applicantData,
            created_at: new Date().toISOString()
        };

        applicants.push(newApplicant);
        localStorage.setItem('hris_applicants', JSON.stringify(applicants));
        return { success: true, applicant: newApplicant };
    },

    updateApplicant(id, updates) {
        let applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        const index = applicants.findIndex(a => a.id === parseInt(id));
        
        if (index === -1) return { success: false, message: 'Applicant not found' };

        applicants[index] = { ...applicants[index], ...updates };
        localStorage.setItem('hris_applicants', JSON.stringify(applicants));
        return { success: true, applicant: applicants[index] };
    },

    deleteApplicant(id) {
        let applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        applicants = applicants.filter(a => a.id !== parseInt(id));
        localStorage.setItem('hris_applicants', JSON.stringify(applicants));
        
        // Also delete related records
        this.deleteEmploymentRecordsByApplicantId(id);
        this.deleteReferencesByApplicantId(id);
        
        return { success: true };
    },

    deleteApplicantsByUserId(userId) {
        let applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        applicants = applicants.filter(a => a.user_id !== parseInt(userId));
        localStorage.setItem('hris_applicants', JSON.stringify(applicants));
    },

    // Employment Records
    getEmploymentRecords(applicantId) {
        const records = JSON.parse(localStorage.getItem('hris_employment_records')) || [];
        return records.filter(r => r.applicant_id === parseInt(applicantId));
    },

    saveEmploymentRecords(applicantId, records) {
        // First, delete existing records for this applicant
        this.deleteEmploymentRecordsByApplicantId(applicantId);
        
        // Then add new ones
        const allRecords = JSON.parse(localStorage.getItem('hris_employment_records')) || [];
        records.forEach(record => {
            allRecords.push({
                id: Date.now() + Math.random(),
                applicant_id: parseInt(applicantId),
                ...record
            });
        });
        
        localStorage.setItem('hris_employment_records', JSON.stringify(allRecords));
        return { success: true };
    },

    deleteEmploymentRecordsByApplicantId(applicantId) {
        let records = JSON.parse(localStorage.getItem('hris_employment_records')) || [];
        records = records.filter(r => r.applicant_id !== parseInt(applicantId));
        localStorage.setItem('hris_employment_records', JSON.stringify(records));
    },

    // Character References
    getCharacterReferences(applicantId) {
        const references = JSON.parse(localStorage.getItem('hris_character_references')) || [];
        return references.filter(r => r.applicant_id === parseInt(applicantId));
    },

    saveCharacterReferences(applicantId, references) {
        // First, delete existing references for this applicant
        this.deleteReferencesByApplicantId(applicantId);
        
        // Then add new ones
        const allReferences = JSON.parse(localStorage.getItem('hris_character_references')) || [];
        references.forEach(ref => {
            allReferences.push({
                id: Date.now() + Math.random(),
                applicant_id: parseInt(applicantId),
                ...ref
            });
        });
        
        localStorage.setItem('hris_character_references', JSON.stringify(allReferences));
        return { success: true };
    },

    deleteReferencesByApplicantId(applicantId) {
        let references = JSON.parse(localStorage.getItem('hris_character_references')) || [];
        references = references.filter(r => r.applicant_id !== parseInt(applicantId));
        localStorage.setItem('hris_character_references', JSON.stringify(references));
    },

    // Statistics
    getStats() {
        const users = this.getAllUsers();
        const applicants = JSON.parse(localStorage.getItem('hris_applicants')) || [];
        
        return {
            total_users: users.length,
            total_applicants: applicants.length,
            total_admins: users.filter(u => u.role === 'admin').length,
            total_staff: users.filter(u => u.role === 'staff').length
        };
    },

    // Backup/Restore
    exportData() {
        const data = {
            users: this.getAllUsers(),
            applicants: JSON.parse(localStorage.getItem('hris_applicants') || '[]'),
            employment_records: JSON.parse(localStorage.getItem('hris_employment_records') || '[]'),
            character_references: JSON.parse(localStorage.getItem('hris_character_references') || '[]')
        };
        return JSON.stringify(data, null, 2);
    },

    importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            if (data.users) localStorage.setItem('hris_users', JSON.stringify(data.users));
            if (data.applicants) localStorage.setItem('hris_applicants', JSON.stringify(data.applicants));
            if (data.employment_records) localStorage.setItem('hris_employment_records', JSON.stringify(data.employment_records));
            if (data.character_references) localStorage.setItem('hris_character_references', JSON.stringify(data.character_references));
            
            return { success: true, message: 'Data imported successfully' };
        } catch (error) {
            return { success: false, message: 'Invalid data format' };
        }
    },

    // Validation helpers
    validateApplicantData(data) {
        const errors = [];
        
        if (!data.full_name || data.full_name.trim().length < 2) {
            errors.push('Full name is required (min 2 characters)');
        }
        
        if (!data.email || !this.isValidEmail(data.email)) {
            errors.push('Valid email is required');
        }
        
        if (!data.contact_no || data.contact_no.trim().length < 7) {
            errors.push('Valid contact number is required');
        }
        
        return errors;
    },

    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // Search functionality
    searchApplicants(query) {
        const applicants = this.getAllApplicants();
        const searchTerm = query.toLowerCase().trim();
        
        if (!searchTerm) return applicants;
        
        return applicants.filter(applicant => {
            return (
                applicant.full_name?.toLowerCase().includes(searchTerm) ||
                applicant.position_desired?.toLowerCase().includes(searchTerm) ||
                applicant.email?.toLowerCase().includes(searchTerm) ||
                applicant.contact_no?.includes(searchTerm) ||
                applicant.username?.toLowerCase().includes(searchTerm)
            );
        });
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    HRISStorage.init();
    
    // Check for protected routes
    const protectedRoutes = ['dashboard.html', 'biodata.html', 'view-all.html', 'users.html'];
    const currentPage = window.location.pathname.split('/').pop();
    
    if (protectedRoutes.includes(currentPage)) {
        const currentUser = HRISStorage.getCurrentUser();
        if (!currentUser) {
            window.location.href = 'login.html';
        }
    }
});

// Make available globally
window.HRISStorage = HRISStorage;