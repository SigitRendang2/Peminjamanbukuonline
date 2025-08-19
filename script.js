// Data storage menggunakan localStorage
let peminjamanData = JSON.parse(localStorage.getItem('peminjamanData')) || [];
let currentId = parseInt(localStorage.getItem('currentId')) || 1;

// DOM Elements
const formPeminjaman = document.getElementById('formPeminjaman');
const dataTable = document.getElementById('dataTable');
const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('searchInput');
const loadingModal = document.getElementById('loadingModal');
const successModal = document.getElementById('successModal');
const successMessage = document.getElementById('successMessage');

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadData();
    addScrollAnimations();
});

// Initialize application
function initializeApp() {
    // Set default dates
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    document.getElementById('tanggal_pinjam').value = today.toISOString().split('T')[0];
    document.getElementById('tanggal_kembali').value = nextWeek.toISOString().split('T')[0];
    
    // Add active navigation
    updateActiveNavigation();
}

// Setup event listeners
function setupEventListeners() {
    // Form submission
    formPeminjaman.addEventListener('submit', handleFormSubmit);
    
    // Search functionality
    searchInput.addEventListener('input', handleSearch);
    
    // Navigation clicks
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', handleNavigation);
    });
    
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Handle form submission
function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(formPeminjaman);
    const peminjaman = {
        id: currentId++,
        nama: formData.get('nama'),
        kelas: formData.get('kelas'),
        judul_buku: formData.get('judul_buku'),
        tanggal_pinjam: formData.get('tanggal_pinjam'),
        tanggal_kembali: formData.get('tanggal_kembali'),
        status: 'aktif',
        tanggal_dibuat: new Date().toISOString()
    };
    
    // Validate dates
    if (!validateDates(peminjaman.tanggal_pinjam, peminjaman.tanggal_kembali)) {
        showNotification('Tanggal kembali harus lebih besar dari tanggal pinjam!', 'error');
        return;
    }
    
    // Add to data
    peminjamanData.push(peminjaman);
    
    // Save to localStorage
    saveData();
    
    // Show success message
    showSuccessModal('Data peminjaman berhasil disimpan!');
    
    // Reset form
    formPeminjaman.reset();
    
    // Set default dates again
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    document.getElementById('tanggal_pinjam').value = today.toISOString().split('T')[0];
    document.getElementById('tanggal_kembali').value = nextWeek.toISOString().split('T')[0];
    
    // Reload data table
    loadData();
}

// Validate dates
function validateDates(tanggalPinjam, tanggalKembali) {
    const pinjam = new Date(tanggalPinjam);
    const kembali = new Date(tanggalKembali);
    return kembali > pinjam;
}

// Handle search
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    const filteredData = peminjamanData.filter(item => 
        item.nama.toLowerCase().includes(searchTerm) ||
        item.kelas.toLowerCase().includes(searchTerm) ||
        item.judul_buku.toLowerCase().includes(searchTerm)
    );
    
    renderTable(filteredData);
}

// Load data from localStorage
function loadData() {
    showLoading();
    
    // Simulate loading delay
    setTimeout(() => {
        renderTable(peminjamanData);
        hideLoading();
        updateStats();
    }, 500);
}

// Render table with data
function renderTable(data) {
    if (data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center" style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    <i class="fas fa-inbox" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
                    <p>Tidak ada data peminjaman</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = data.map((item, index) => {
        const statusClass = getStatusClass(item.status);
        const isOverdue = isOverdue(item.tanggal_kembali);
        
        return `
            <tr class="fade-in" style="animation-delay: ${index * 0.1}s">
                <td>${index + 1}</td>
                <td>${escapeHtml(item.nama)}</td>
                <td>${escapeHtml(item.kelas)}</td>
                <td>${escapeHtml(item.judul_buku)}</td>
                <td>${formatDate(item.tanggal_pinjam)}</td>
                <td>${formatDate(item.tanggal_kembali)}</td>
                <td>
                    <span class="status-badge ${statusClass}">
                        ${isOverdue ? 'Terlambat' : item.status}
                    </span>
                </td>
                <td>
                    <button class="action-btn edit-btn" onclick="editPeminjaman(${item.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="action-btn delete-btn" onclick="deletePeminjaman(${item.id})">
                        <i class="fas fa-trash"></i> Hapus
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Get status class
function getStatusClass(status) {
    switch (status) {
        case 'aktif':
            return 'status-aktif';
        case 'selesai':
            return 'status-selesai';
        case 'terlambat':
            return 'status-terlambat';
        default:
            return 'status-aktif';
    }
}

// Check if overdue
function isOverdue(tanggalKembali) {
    const today = new Date();
    const kembali = new Date(tanggalKembali);
    return today > kembali;
}

// Edit peminjaman
function editPeminjaman(id) {
    const item = peminjamanData.find(p => p.id === id);
    if (!item) return;
    
    // Fill form with item data
    document.getElementById('nama').value = item.nama;
    document.getElementById('kelas').value = item.kelas;
    document.getElementById('judul_buku').value = item.judul_buku;
    document.getElementById('tanggal_pinjam').value = item.tanggal_pinjam;
    document.getElementById('tanggal_kembali').value = item.tanggal_kembali;
    
    // Change form to edit mode
    formPeminjaman.dataset.editId = id;
    document.querySelector('.submit-btn').innerHTML = '<i class="fas fa-edit"></i> Update Peminjaman';
    
    // Scroll to form
    document.getElementById('peminjaman').scrollIntoView({ behavior: 'smooth' });
    
    // Show notification
    showNotification('Edit data peminjaman. Klik Update untuk menyimpan perubahan.', 'info');
}

// Delete peminjaman
function deletePeminjaman(id) {
    if (confirm('Apakah Anda yakin ingin menghapus data peminjaman ini?')) {
        peminjamanData = peminjamanData.filter(p => p.id !== id);
        saveData();
        loadData();
        showNotification('Data peminjaman berhasil dihapus!', 'success');
    }
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('peminjamanData', JSON.stringify(peminjamanData));
    localStorage.setItem('currentId', currentId.toString());
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show loading modal
function showLoading() {
    loadingModal.style.display = 'block';
}

// Hide loading modal
function hideLoading() {
    loadingModal.style.display = 'none';
}

// Show success modal
function showSuccessModal(message) {
    successMessage.textContent = message;
    successModal.style.display = 'block';
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Show notification
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${getNotificationColor(type)};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        z-index: 3000;
        max-width: 400px;
        animation: slideInRight 0.3s ease;
    `;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Get notification icon
function getNotificationIcon(type) {
    switch (type) {
        case 'success': return 'check-circle';
        case 'error': return 'exclamation-circle';
        case 'warning': return 'exclamation-triangle';
        default: return 'info-circle';
    }
}

// Get notification color
function getNotificationColor(type) {
    switch (type) {
        case 'success': return '#10b981';
        case 'error': return '#ef4444';
        case 'warning': return '#f59e0b';
        default: return '#3b82f6';
    }
}

// Update statistics
function updateStats() {
    const totalPeminjam = peminjamanData.length;
    const peminjamAktif = peminjamanData.filter(p => p.status === 'aktif').length;
    const bukuTersedia = 500; // Static for demo
    
    // Update hero stats if they exist
    const statCards = document.querySelectorAll('.stat-card h3');
    if (statCards.length >= 3) {
        statCards[0].textContent = peminjamAktif + '+';
        statCards[1].textContent = bukuTersedia + '+';
    }
}

// Handle navigation
function handleNavigation(e) {
    // Remove active class from all links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Add active class to clicked link
    e.target.classList.add('active');
}

// Update active navigation based on scroll position
function updateActiveNavigation() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    window.addEventListener('scroll', () => {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            
            if (window.pageYOffset >= sectionTop - 200) {
                current = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });
}

// Add scroll animations
function addScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, observerOptions);
    
    // Observe all sections
    document.querySelectorAll('section').forEach(section => {
        observer.observe(section);
    });
    
    // Observe stat cards
    document.querySelectorAll('.stat-card').forEach(card => {
        observer.observe(card);
    });
}

// Export data to CSV
function exportToCSV() {
    if (peminjamanData.length === 0) {
        showNotification('Tidak ada data untuk diexport!', 'warning');
        return;
    }
    
    const headers = ['Nama', 'Kelas', 'Judul Buku', 'Tanggal Pinjam', 'Tanggal Kembali', 'Status'];
    const csvContent = [
        headers.join(','),
        ...peminjamanData.map(item => [
            `"${item.nama}"`,
            `"${item.kelas}"`,
            `"${item.judul_buku}"`,
            `"${formatDate(item.tanggal_pinjam)}"`,
            `"${formatDate(item.tanggal_kembali)}"`,
            `"${item.status}"`
        ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `peminjaman_buku_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Data berhasil diexport ke CSV!', 'success');
}

// Print data
function printData() {
    if (peminjamanData.length === 0) {
        showNotification('Tidak ada data untuk dicetak!', 'warning');
        return;
    }
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Data Peminjaman Buku</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #f2f2f2; }
                    h1 { text-align: center; color: #333; }
                    .print-date { text-align: right; margin-bottom: 20px; }
                </style>
            </head>
            <body>
                <h1>Data Peminjaman Buku</h1>
                <div class="print-date">Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}</div>
                <table>
                    <thead>
                        <tr>
                            <th>No</th>
                            <th>Nama</th>
                            <th>Kelas</th>
                            <th>Judul Buku</th>
                            <th>Tanggal Pinjam</th>
                            <th>Tanggal Kembali</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${peminjamanData.map((item, index) => `
                            <tr>
                                <td>${index + 1}</td>
                                <td>${item.nama}</td>
                                <td>${item.kelas}</td>
                                <td>${item.judul_buku}</td>
                                <td>${formatDate(item.tanggal_pinjam)}</td>
                                <td>${formatDate(item.tanggal_kembali)}</td>
                                <td>${item.status}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Add export and print buttons to table header
document.addEventListener('DOMContentLoaded', function() {
    const tableHeader = document.querySelector('.table-header');
    if (tableHeader) {
        const actionButtons = document.createElement('div');
        actionButtons.className = 'table-actions';
        actionButtons.innerHTML = `
            <button class="action-btn export-btn" onclick="exportToCSV()" style="background-color: #10b981; color: white; margin-right: 10px;">
                <i class="fas fa-download"></i> Export CSV
            </button>
            <button class="action-btn print-btn" onclick="printData()" style="background-color: #6366f1; color: white;">
                <i class="fas fa-print"></i> Print
            </button>
        `;
        
        // Insert before refresh button
        const refreshBtn = tableHeader.querySelector('.refresh-btn');
        tableHeader.insertBefore(actionButtons, refreshBtn);
    }
});

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + S to save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (formPeminjaman.dataset.editId) {
            // Update existing
            const id = parseInt(formPeminjaman.dataset.editId);
            const item = peminjamanData.find(p => p.id === id);
            if (item) {
                const formData = new FormData(formPeminjaman);
                Object.assign(item, {
                    nama: formData.get('nama'),
                    kelas: formData.get('kelas'),
                    judul_buku: formData.get('judul_buku'),
                    tanggal_pinjam: formData.get('tanggal_pinjam'),
                    tanggal_kembali: formData.get('tanggal_kembali')
                });
                
                saveData();
                loadData();
                showNotification('Data berhasil diupdate!', 'success');
                
                // Reset form
                formPeminjaman.reset();
                delete formPeminjaman.dataset.editId;
                document.querySelector('.submit-btn').innerHTML = '<i class="fas fa-save"></i> Simpan Peminjaman';
            }
        } else {
            // Submit new
            formPeminjaman.dispatchEvent(new Event('submit'));
        }
    }
    
    // Ctrl/Cmd + F to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        searchInput.focus();
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal').forEach(modal => {
            if (modal.style.display === 'block') {
                modal.style.display = 'none';
            }
        });
    }
});

// Add form validation
function validateForm() {
    const nama = document.getElementById('nama').value.trim();
    const kelas = document.getElementById('kelas').value.trim();
    const judulBuku = document.getElementById('judul_buku').value.trim();
    
    if (nama.length < 3) {
        showNotification('Nama harus minimal 3 karakter!', 'error');
        return false;
    }
    
    if (kelas.length < 2) {
        showNotification('Kelas harus minimal 2 karakter!', 'error');
        return false;
    }
    
    if (judulBuku.length < 5) {
        showNotification('Judul buku harus minimal 5 karakter!', 'error');
        return false;
    }
    
    return true;
}

// Add form validation to submit
formPeminjaman.addEventListener('submit', function(e) {
    if (!validateForm()) {
        e.preventDefault();
        return false;
    }
});

// Add auto-save functionality
let autoSaveTimeout;
formPeminjaman.addEventListener('input', function() {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(() => {
        // Save form data to localStorage for recovery
        const formData = new FormData(formPeminjaman);
        const formObject = {};
        formData.forEach((value, key) => {
            formObject[key] = value;
        });
        localStorage.setItem('formDraft', JSON.stringify(formObject));
    }, 1000);
});

// Load form draft on page load
document.addEventListener('DOMContentLoaded', function() {
    const formDraft = localStorage.getItem('formDraft');
    if (formDraft) {
        const draft = JSON.parse(formDraft);
        Object.keys(draft).forEach(key => {
            const element = document.getElementById(key);
            if (element) {
                element.value = draft[key];
            }
        });
        
        // Clear draft after loading
        localStorage.removeItem('formDraft');
    }
});

// Add data persistence warning
window.addEventListener('beforeunload', function(e) {
    const formData = new FormData(formPeminjaman);
    let hasData = false;
    
    formData.forEach(value => {
        if (value.trim()) {
            hasData = true;
        }
    });
    
    if (hasData) {
        e.preventDefault();
        e.returnValue = 'Form belum disimpan. Apakah Anda yakin ingin meninggalkan halaman?';
        return 'Form belum disimpan. Apakah Anda yakin ingin meninggalkan halaman?';
    }
});

// Add responsive table functionality
function makeTableResponsive() {
    const table = document.getElementById('dataTable');
    if (!table) return;
    
    const wrapper = table.parentElement;
    wrapper.style.overflowX = 'auto';
    
    // Add horizontal scroll indicator
    if (wrapper.scrollWidth > wrapper.clientWidth) {
        const indicator = document.createElement('div');
        indicator.className = 'scroll-indicator';
        indicator.innerHTML = '<i class="fas fa-arrows-alt-h"></i> Geser ke kanan untuk melihat lebih banyak kolom';
        indicator.style.cssText = `
            text-align: center;
            padding: 10px;
            background: var(--bg-accent);
            color: var(--text-secondary);
            font-size: 0.875rem;
            border-top: 1px solid var(--border-color);
        `;
        wrapper.appendChild(indicator);
    }
}

// Initialize responsive table
document.addEventListener('DOMContentLoaded', makeTableResponsive);
window.addEventListener('resize', makeTableResponsive); 