/* ============================================================
   FinanceFlow - Personal Finance Management System
   Application Logic
   ============================================================ */

// ==================== CONSTANTS ====================
const CATEGORIES = {
    expense: [
        { id: 'food', name: 'Ăn uống', icon: 'restaurant' },
        { id: 'transport', name: 'Di chuyển', icon: 'directions_car' },
        { id: 'shopping', name: 'Mua sắm', icon: 'shopping_bag' },
        { id: 'entertainment', name: 'Giải trí', icon: 'movie' },
        { id: 'health', name: 'Sức khoẻ', icon: 'favorite' },
        { id: 'education', name: 'Giáo dục', icon: 'school' },
        { id: 'bills', name: 'Hoá đơn', icon: 'receipt' },
        { id: 'housing', name: 'Nhà ở', icon: 'home' },
        { id: 'personal', name: 'Cá nhân', icon: 'person' },
        { id: 'other_expense', name: 'Khác', icon: 'more_horiz' },
    ],
    income: [
        { id: 'salary', name: 'Lương', icon: 'work' },
        { id: 'freelance', name: 'Freelance', icon: 'laptop' },
        { id: 'investment', name: 'Đầu tư', icon: 'trending_up' },
        { id: 'gift', name: 'Quà tặng', icon: 'redeem' },
        { id: 'bonus', name: 'Thưởng', icon: 'stars' },
        { id: 'other_income', name: 'Khác', icon: 'more_horiz' },
    ]
};

const CHART_COLORS = [
    '#6366f1', '#8b5cf6', '#a78bfa', '#3b82f6', '#60a5fa',
    '#10b981', '#34d399', '#f59e0b', '#fbbf24', '#ef4444',
    '#f87171', '#ec4899', '#f472b6', '#14b8a6', '#2dd4bf'
];

const ITEMS_PER_PAGE = 10;

// ==================== DATA LAYER ====================
class FinanceStore {
    constructor() {
        this.transactions = this.load('ff_transactions') || [];
        this.budgets = this.load('ff_budgets') || [];
    }

    load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch {
            return null;
        }
    }

    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    // Transactions
    addTransaction(t) {
        t.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        t.createdAt = new Date().toISOString();
        this.transactions.unshift(t);
        this.save('ff_transactions', this.transactions);
        return t;
    }

    updateTransaction(id, data) {
        const idx = this.transactions.findIndex(t => t.id === id);
        if (idx !== -1) {
            this.transactions[idx] = { ...this.transactions[idx], ...data };
            this.save('ff_transactions', this.transactions);
            return this.transactions[idx];
        }
        return null;
    }

    deleteTransaction(id) {
        this.transactions = this.transactions.filter(t => t.id !== id);
        this.save('ff_transactions', this.transactions);
    }

    getTransactions(filters = {}) {
        let list = [...this.transactions];

        if (filters.type && filters.type !== 'all') {
            list = list.filter(t => t.type === filters.type);
        }
        if (filters.category && filters.category !== 'all') {
            list = list.filter(t => t.category === filters.category);
        }
        if (filters.search) {
            const q = filters.search.toLowerCase();
            list = list.filter(t =>
                t.note?.toLowerCase().includes(q) ||
                this.getCategoryName(t.category, t.type).toLowerCase().includes(q)
            );
        }
        if (filters.startDate) {
            list = list.filter(t => t.date >= filters.startDate);
        }
        if (filters.endDate) {
            list = list.filter(t => t.date <= filters.endDate);
        }

        // Sort
        if (filters.sort) {
            switch (filters.sort) {
                case 'date-desc': list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)); break;
                case 'date-asc': list.sort((a, b) => a.date.localeCompare(b.date)); break;
                case 'amount-desc': list.sort((a, b) => b.amount - a.amount); break;
                case 'amount-asc': list.sort((a, b) => a.amount - b.amount); break;
                default: list.sort((a, b) => b.date.localeCompare(a.date));
            }
        } else {
            list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
        }

        return list;
    }

    getCategoryName(catId, type) {
        const cats = CATEGORIES[type] || [...CATEGORIES.expense, ...CATEGORIES.income];
        const cat = cats.find(c => c.id === catId);
        return cat ? cat.name : catId;
    }

    getCategoryIcon(catId, type) {
        const cats = CATEGORIES[type] || [...CATEGORIES.expense, ...CATEGORIES.income];
        const cat = cats.find(c => c.id === catId);
        return cat ? cat.icon : 'more_horiz';
    }

    // Budgets
    addBudget(b) {
        b.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        // Remove existing budget for same category
        this.budgets = this.budgets.filter(x => x.category !== b.category);
        this.budgets.push(b);
        this.save('ff_budgets', this.budgets);
        return b;
    }

    updateBudget(id, data) {
        const idx = this.budgets.findIndex(b => b.id === id);
        if (idx !== -1) {
            this.budgets[idx] = { ...this.budgets[idx], ...data };
            this.save('ff_budgets', this.budgets);
            return this.budgets[idx];
        }
        return null;
    }

    deleteBudget(id) {
        this.budgets = this.budgets.filter(b => b.id !== id);
        this.save('ff_budgets', this.budgets);
    }

    // Statistics
    getMonthlyStats(year, month) {
        const prefix = `${year}-${String(month).padStart(2, '0')}`;
        const txs = this.transactions.filter(t => t.date.startsWith(prefix));
        const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        return { income, expense, balance: income - expense };
    }

    getTotalBalance() {
        return this.transactions.reduce((sum, t) =>
            t.type === 'income' ? sum + t.amount : sum - t.amount, 0);
    }

    getCategoryTotals(type, startDate, endDate) {
        let txs = this.transactions.filter(t => t.type === type);
        if (startDate) txs = txs.filter(t => t.date >= startDate);
        if (endDate) txs = txs.filter(t => t.date <= endDate);

        const totals = {};
        txs.forEach(t => {
            totals[t.category] = (totals[t.category] || 0) + t.amount;
        });
        return totals;
    }

    getYearlyData(year) {
        const data = { income: new Array(12).fill(0), expense: new Array(12).fill(0) };
        this.transactions
            .filter(t => t.date.startsWith(String(year)))
            .forEach(t => {
                const month = parseInt(t.date.split('-')[1]) - 1;
                data[t.type][month] += t.amount;
            });
        return data;
    }

    exportCSV() {
        if (this.transactions.length === 0) return null;
        const headers = ['Ngày', 'Loại', 'Danh mục', 'Số tiền', 'Ghi chú'];
        const rows = this.transactions.map(t => [
            t.date,
            t.type === 'income' ? 'Thu nhập' : 'Chi tiêu',
            this.getCategoryName(t.category, t.type),
            t.amount,
            t.note || ''
        ]);
        const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        return '\uFEFF' + csv; // BOM for UTF-8
    }
}

// ==================== APP ====================
class FinanceApp {
    constructor() {
        this.store = new FinanceStore();
        this.currentPage = 'dashboard';
        this.transactionCurrentPage = 1;
        this.charts = {};
        this.deleteTargetId = null;
        this.deleteTargetType = null; // 'transaction' or 'budget'

        this.init();
    }

    init() {
        this.setupTheme();
        this.setupNavigation();
        this.setupModals();
        this.setupTransactionForm();
        this.setupBudgetForm();
        this.setupFilters();
        this.setupExport();
        this.setupReports();
        this.setCurrentDate();
        this.renderDashboard();
        this.populateFilterCategories();
    }

    // ==================== THEME ====================
    setupTheme() {
        const saved = localStorage.getItem('ff_theme') || 'dark';
        document.documentElement.setAttribute('data-theme', saved);

        document.getElementById('themeToggle').addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme');
            const next = current === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('ff_theme', next);
            // Re-render charts with updated colors
            this.refreshCurrentPage();
        });
    }

    // ==================== NAVIGATION ====================
    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(item.dataset.page);
            });
        });

        document.querySelectorAll('.view-all-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(link.dataset.page);
            });
        });

        // Mobile sidebar
        const toggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const closeBtn = document.getElementById('sidebarCloseBtn');

        toggle.addEventListener('click', () => {
            sidebar.classList.add('open');
            overlay.classList.add('active');
        });

        const closeSidebar = () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        };

        overlay.addEventListener('click', closeSidebar);
        closeBtn.addEventListener('click', closeSidebar);
    }

    navigateTo(page) {
        this.currentPage = page;

        // Update nav
        document.querySelectorAll('.nav-item').forEach(n =>
            n.classList.toggle('active', n.dataset.page === page));

        // Update page
        document.querySelectorAll('.page').forEach(p =>
            p.classList.toggle('active', p.id === `page-${page}`));

        // Update title
        const titles = {
            dashboard: 'Tổng quan',
            transactions: 'Giao dịch',
            budget: 'Ngân sách',
            reports: 'Báo cáo'
        };
        document.getElementById('pageTitle').textContent = titles[page] || page;

        // Render page
        switch (page) {
            case 'dashboard': this.renderDashboard(); break;
            case 'transactions': this.renderTransactions(); break;
            case 'budget': this.renderBudget(); break;
            case 'reports': this.renderReports(); break;
        }

        // Close mobile sidebar
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarOverlay').classList.remove('active');
    }

    setCurrentDate() {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('currentDate').textContent = now.toLocaleDateString('vi-VN', options);
    }

    // ==================== MODALS ====================
    setupModals() {
        // Transaction modal
        const txModal = document.getElementById('transactionModal');
        document.getElementById('addTransactionBtn').addEventListener('click', () => this.openTransactionModal());
        document.getElementById('modalClose').addEventListener('click', () => this.closeModal(txModal));
        document.getElementById('modalCancel').addEventListener('click', () => this.closeModal(txModal));

        // Budget modal
        const bgModal = document.getElementById('budgetModal');
        document.getElementById('addBudgetBtn').addEventListener('click', () => this.openBudgetModal());
        document.getElementById('budgetModalClose').addEventListener('click', () => this.closeModal(bgModal));
        document.getElementById('budgetModalCancel').addEventListener('click', () => this.closeModal(bgModal));

        // Delete modal
        const delModal = document.getElementById('deleteModal');
        document.getElementById('deleteModalClose').addEventListener('click', () => this.closeModal(delModal));
        document.getElementById('deleteCancelBtn').addEventListener('click', () => this.closeModal(delModal));
        document.getElementById('deleteConfirmBtn').addEventListener('click', () => this.confirmDelete());

        // Close modals on overlay click
        [txModal, bgModal, delModal].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.closeModal(modal);
            });
        });

        // Type toggle
        const expenseBtn = document.getElementById('typeExpenseBtn');
        const incomeBtn = document.getElementById('typeIncomeBtn');

        expenseBtn.addEventListener('click', () => {
            expenseBtn.classList.add('active');
            incomeBtn.classList.remove('active');
            this.populateCategories('expense');
        });

        incomeBtn.addEventListener('click', () => {
            incomeBtn.classList.add('active');
            expenseBtn.classList.remove('active');
            this.populateCategories('income');
        });
    }

    openTransactionModal(transaction = null) {
        const modal = document.getElementById('transactionModal');
        const title = document.getElementById('modalTitle');
        const form = document.getElementById('transactionForm');

        if (transaction) {
            title.textContent = 'Sửa giao dịch';
            document.getElementById('transactionId').value = transaction.id;
            document.getElementById('transactionAmount').value = transaction.amount;
            document.getElementById('transactionDate').value = transaction.date;
            document.getElementById('transactionNote').value = transaction.note || '';

            const expenseBtn = document.getElementById('typeExpenseBtn');
            const incomeBtn = document.getElementById('typeIncomeBtn');

            if (transaction.type === 'income') {
                incomeBtn.classList.add('active');
                expenseBtn.classList.remove('active');
            } else {
                expenseBtn.classList.add('active');
                incomeBtn.classList.remove('active');
            }

            this.populateCategories(transaction.type);
            setTimeout(() => {
                document.getElementById('transactionCategory').value = transaction.category;
            }, 0);
        } else {
            title.textContent = 'Thêm giao dịch';
            form.reset();
            document.getElementById('transactionId').value = '';
            document.getElementById('transactionDate').value = new Date().toISOString().split('T')[0];
            document.getElementById('typeExpenseBtn').classList.add('active');
            document.getElementById('typeIncomeBtn').classList.remove('active');
            this.populateCategories('expense');
        }

        modal.classList.add('active');
    }

    openBudgetModal(budget = null) {
        const modal = document.getElementById('budgetModal');
        const title = document.getElementById('budgetModalTitle');
        const form = document.getElementById('budgetForm');

        this.populateBudgetCategories();

        if (budget) {
            title.textContent = 'Sửa ngân sách';
            document.getElementById('budgetId').value = budget.id;
            document.getElementById('budgetAmount').value = budget.amount;
            setTimeout(() => {
                document.getElementById('budgetCategory').value = budget.category;
            }, 0);
        } else {
            title.textContent = 'Thêm ngân sách';
            form.reset();
            document.getElementById('budgetId').value = '';
        }

        modal.classList.add('active');
    }

    closeModal(modal) {
        modal.classList.remove('active');
    }

    // ==================== CATEGORIES ====================
    populateCategories(type) {
        const select = document.getElementById('transactionCategory');
        select.innerHTML = '';
        CATEGORIES[type].forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = cat.name;
            select.appendChild(opt);
        });
    }

    populateBudgetCategories() {
        const select = document.getElementById('budgetCategory');
        select.innerHTML = '';
        CATEGORIES.expense.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = cat.name;
            select.appendChild(opt);
        });
    }

    populateFilterCategories() {
        const select = document.getElementById('filterCategory');
        select.innerHTML = '<option value="all">Mọi danh mục</option>';
        [...CATEGORIES.expense, ...CATEGORIES.income].forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = cat.name;
            select.appendChild(opt);
        });
    }

    // ==================== TRANSACTION FORM ====================
    setupTransactionForm() {
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();

            const id = document.getElementById('transactionId').value;
            const type = document.getElementById('typeIncomeBtn').classList.contains('active') ? 'income' : 'expense';
            const data = {
                type,
                amount: parseFloat(document.getElementById('transactionAmount').value),
                category: document.getElementById('transactionCategory').value,
                date: document.getElementById('transactionDate').value,
                note: document.getElementById('transactionNote').value.trim()
            };

            if (!data.amount || data.amount <= 0) {
                this.showToast('Vui lòng nhập số tiền hợp lệ', 'error');
                return;
            }

            if (id) {
                this.store.updateTransaction(id, data);
                this.showToast('Đã cập nhật giao dịch', 'success');
            } else {
                this.store.addTransaction(data);
                this.showToast('Đã thêm giao dịch mới', 'success');
            }

            this.closeModal(document.getElementById('transactionModal'));
            this.refreshCurrentPage();
        });
    }

    // ==================== BUDGET FORM ====================
    setupBudgetForm() {
        document.getElementById('budgetForm').addEventListener('submit', (e) => {
            e.preventDefault();

            const id = document.getElementById('budgetId').value;
            const data = {
                category: document.getElementById('budgetCategory').value,
                amount: parseFloat(document.getElementById('budgetAmount').value),
            };

            if (!data.amount || data.amount <= 0) {
                this.showToast('Vui lòng nhập số tiền hợp lệ', 'error');
                return;
            }

            if (id) {
                this.store.updateBudget(id, data);
                this.showToast('Đã cập nhật ngân sách', 'success');
            } else {
                this.store.addBudget(data);
                this.showToast('Đã thêm ngân sách', 'success');
            }

            this.closeModal(document.getElementById('budgetModal'));
            this.refreshCurrentPage();
        });
    }

    // ==================== DELETE ====================
    confirmDeleteDialog(id, type) {
        this.deleteTargetId = id;
        this.deleteTargetType = type;
        const message = type === 'budget'
            ? 'Bạn có chắc chắn muốn xoá ngân sách này?'
            : 'Bạn có chắc chắn muốn xoá giao dịch này? Hành động này không thể hoàn tác.';
        document.querySelector('.delete-message').textContent = message;
        document.getElementById('deleteModal').classList.add('active');
    }

    confirmDelete() {
        if (this.deleteTargetType === 'transaction') {
            this.store.deleteTransaction(this.deleteTargetId);
            this.showToast('Đã xoá giao dịch', 'success');
        } else if (this.deleteTargetType === 'budget') {
            this.store.deleteBudget(this.deleteTargetId);
            this.showToast('Đã xoá ngân sách', 'success');
        }

        this.closeModal(document.getElementById('deleteModal'));
        this.deleteTargetId = null;
        this.deleteTargetType = null;
        this.refreshCurrentPage();
    }

    // ==================== FILTERS ====================
    setupFilters() {
        ['searchInput', 'filterType', 'filterCategory', 'filterSort'].forEach(id => {
            const el = document.getElementById(id);
            el.addEventListener(id === 'searchInput' ? 'input' : 'change', () => {
                this.transactionCurrentPage = 1;
                this.renderTransactions();
            });
        });
    }

    getFilterParams() {
        return {
            search: document.getElementById('searchInput').value,
            type: document.getElementById('filterType').value,
            category: document.getElementById('filterCategory').value,
            sort: document.getElementById('filterSort').value
        };
    }

    // ==================== RENDER: DASHBOARD ====================
    renderDashboard() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const stats = this.store.getMonthlyStats(year, month);
        const balance = this.store.getTotalBalance();

        this.animateValue('balanceValue', balance);
        this.animateValue('incomeValue', stats.income);
        this.animateValue('expenseValue', stats.expense);
        this.animateValue('savingsValue', stats.balance);

        this.renderMonthlyChart(year);
        this.renderCategoryChart(year, month);
        this.renderRecentTransactions();
    }

    animateValue(elementId, value) {
        const el = document.getElementById(elementId);
        el.textContent = this.formatCurrency(value);
        el.classList.remove('value-updated');
        void el.offsetWidth; // trigger reflow
        el.classList.add('value-updated');
    }

    formatCurrency(amount) {
        const formatted = Math.abs(amount).toLocaleString('vi-VN');
        return (amount < 0 ? '-' : '') + formatted + ' ₫';
    }

    formatDate(dateStr) {
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    // ==================== CHARTS ====================
    getChartThemeColors() {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        return {
            text: isLight ? '#475569' : '#94a3b8',
            grid: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)',
            tooltipBg: isLight ? 'rgba(255,255,255,0.95)' : 'rgba(17, 24, 39, 0.95)',
            tooltipTitle: isLight ? '#1e293b' : '#f1f5f9',
            tooltipBody: isLight ? '#475569' : '#94a3b8',
            tooltipBorder: isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
            doughnutBorder: isLight ? '#ffffff' : '#111827',
        };
    }

    renderMonthlyChart(year) {
        const data = this.store.getYearlyData(year);
        const labels = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

        if (this.charts.monthly) this.charts.monthly.destroy();

        const tc = this.getChartThemeColors();
        const ctx = document.getElementById('monthlyChart').getContext('2d');
        this.charts.monthly = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Thu nhập',
                        data: data.income,
                        backgroundColor: 'rgba(52, 211, 153, 0.7)',
                        borderColor: '#34d399',
                        borderWidth: 1,
                        borderRadius: 6,
                        borderSkipped: false,
                    },
                    {
                        label: 'Chi tiêu',
                        data: data.expense,
                        backgroundColor: 'rgba(248, 113, 113, 0.7)',
                        borderColor: '#f87171',
                        borderWidth: 1,
                        borderRadius: 6,
                        borderSkipped: false,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            color: tc.text,
                            font: { family: 'Inter', size: 12 },
                            usePointStyle: true,
                            pointStyleWidth: 10,
                            padding: 20,
                        }
                    },
                    tooltip: {
                        backgroundColor: tc.tooltipBg,
                        titleColor: tc.tooltipTitle,
                        bodyColor: tc.tooltipBody,
                        borderColor: tc.tooltipBorder,
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        titleFont: { family: 'Inter', weight: '600' },
                        bodyFont: { family: 'Inter' },
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString('vi-VN')} ₫`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: tc.grid },
                        ticks: { color: tc.text, font: { family: 'Inter', size: 11 } }
                    },
                    y: {
                        grid: { color: tc.grid },
                        ticks: {
                            color: tc.text,
                            font: { family: 'Inter', size: 11 },
                            callback: (v) => v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? (v / 1000) + 'K' : v
                        }
                    }
                }
            }
        });

        // Year filter
        document.getElementById('barChartYear').onchange = (e) => {
            this.renderMonthlyChart(parseInt(e.target.value));
        };
    }

    renderCategoryChart(year, month) {
        const prefix = `${year}-${String(month).padStart(2, '0')}`;
        const totals = this.store.getCategoryTotals('expense',
            `${year}-${String(month).padStart(2, '0')}-01`,
            `${year}-${String(month).padStart(2, '0')}-31`
        );

        const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

        if (this.charts.category) this.charts.category.destroy();

        const tc = this.getChartThemeColors();
        const ctx = document.getElementById('categoryChart').getContext('2d');

        if (entries.length === 0) {
            this.charts.category = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['Chưa có dữ liệu'],
                    datasets: [{ data: [1], backgroundColor: ['rgba(255,255,255,0.05)'], borderWidth: 0 }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                        legend: { display: false },
                        tooltip: { enabled: false }
                    }
                }
            });
            return;
        }

        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: entries.map(([catId]) => this.store.getCategoryName(catId, 'expense')),
                datasets: [{
                    data: entries.map(([, v]) => v),
                    backgroundColor: CHART_COLORS.slice(0, entries.length),
                    borderWidth: 2,
                    borderColor: tc.doughnutBorder,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: tc.text,
                            font: { family: 'Inter', size: 11 },
                            usePointStyle: true,
                            pointStyleWidth: 8,
                            padding: 16,
                        }
                    },
                    tooltip: {
                        backgroundColor: tc.tooltipBg,
                        titleColor: tc.tooltipTitle,
                        bodyColor: tc.tooltipBody,
                        borderColor: tc.tooltipBorder,
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        titleFont: { family: 'Inter', weight: '600' },
                        bodyFont: { family: 'Inter' },
                        callbacks: {
                            label: (ctx) => `${ctx.label}: ${ctx.parsed.toLocaleString('vi-VN')} ₫`
                        }
                    }
                }
            }
        });
    }

    renderRecentTransactions() {
        const list = document.getElementById('recentTransactionsList');
        const txs = this.store.getTransactions().slice(0, 7);

        if (txs.length === 0) {
            list.innerHTML = `
                <div class="empty-state" style="padding: 32px">
                    <span class="material-icons-round empty-icon" style="font-size: 48px">receipt_long</span>
                    <p>Chưa có giao dịch nào</p>
                </div>`;
            return;
        }

        list.innerHTML = txs.map(t => `
            <div class="transaction-item">
                <div class="transaction-icon ${t.type}">
                    <span class="material-icons-round">${this.store.getCategoryIcon(t.category, t.type)}</span>
                </div>
                <div class="transaction-details">
                    <div class="transaction-category">${this.store.getCategoryName(t.category, t.type)}</div>
                    <div class="transaction-note">${t.note || '—'}</div>
                </div>
                <div class="transaction-meta">
                    <div class="transaction-amount ${t.type}">
                        ${t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('vi-VN')} ₫
                    </div>
                    <div class="transaction-date">${this.formatDate(t.date)}</div>
                </div>
            </div>
        `).join('');
    }

    // ==================== RENDER: TRANSACTIONS TABLE ====================
    renderTransactions() {
        const filters = this.getFilterParams();
        const all = this.store.getTransactions(filters);
        const totalPages = Math.max(1, Math.ceil(all.length / ITEMS_PER_PAGE));
        this.transactionCurrentPage = Math.min(this.transactionCurrentPage, totalPages);
        const start = (this.transactionCurrentPage - 1) * ITEMS_PER_PAGE;
        const pageItems = all.slice(start, start + ITEMS_PER_PAGE);

        const tbody = document.getElementById('transactionsTableBody');
        const emptyEl = document.getElementById('emptyTransactions');
        const tableWrapper = document.querySelector('.transactions-table-wrapper');

        if (all.length === 0) {
            emptyEl.style.display = 'block';
            tableWrapper.style.display = 'none';
            document.getElementById('pagination').style.display = 'none';
            return;
        }

        emptyEl.style.display = 'none';
        tableWrapper.style.display = 'block';

        tbody.innerHTML = pageItems.map(t => `
            <tr>
                <td>${this.formatDate(t.date)}</td>
                <td>
                    <span class="category-badge">
                        <span class="material-icons-round" style="font-size:14px">${this.store.getCategoryIcon(t.category, t.type)}</span>
                        ${this.store.getCategoryName(t.category, t.type)}
                    </span>
                </td>
                <td>${t.note || '—'}</td>
                <td class="amount-cell ${t.type}">
                    ${t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString('vi-VN')} ₫
                </td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" onclick="app.openTransactionModal(app.store.transactions.find(x=>x.id==='${t.id}'))" title="Sửa">
                            <span class="material-icons-round">edit</span>
                        </button>
                        <button class="action-btn delete" onclick="app.confirmDeleteDialog('${t.id}','transaction')" title="Xoá">
                            <span class="material-icons-round">delete</span>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        this.renderPagination(totalPages);
    }

    renderPagination(totalPages) {
        const container = document.getElementById('pagination');
        if (totalPages <= 1) {
            container.style.display = 'none';
            return;
        }

        container.style.display = 'flex';
        let html = `<button class="pagination-btn" ${this.transactionCurrentPage === 1 ? 'disabled' : ''} onclick="app.goToPage(${this.transactionCurrentPage - 1})">
            <span class="material-icons-round" style="font-size:16px">chevron_left</span>
        </button>`;

        const maxVisible = 5;
        let startPage = Math.max(1, this.transactionCurrentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
        if (endPage - startPage < maxVisible - 1) startPage = Math.max(1, endPage - maxVisible + 1);

        if (startPage > 1) {
            html += `<button class="pagination-btn" onclick="app.goToPage(1)">1</button>`;
            if (startPage > 2) html += `<span style="color:var(--text-muted)">…</span>`;
        }

        for (let i = startPage; i <= endPage; i++) {
            html += `<button class="pagination-btn ${i === this.transactionCurrentPage ? 'active' : ''}" onclick="app.goToPage(${i})">${i}</button>`;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) html += `<span style="color:var(--text-muted)">…</span>`;
            html += `<button class="pagination-btn" onclick="app.goToPage(${totalPages})">${totalPages}</button>`;
        }

        html += `<button class="pagination-btn" ${this.transactionCurrentPage === totalPages ? 'disabled' : ''} onclick="app.goToPage(${this.transactionCurrentPage + 1})">
            <span class="material-icons-round" style="font-size:16px">chevron_right</span>
        </button>`;

        container.innerHTML = html;
    }

    goToPage(page) {
        this.transactionCurrentPage = page;
        this.renderTransactions();
    }

    // ==================== RENDER: BUDGET ====================
    renderBudget() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const budgets = this.store.budgets;
        const emptyEl = document.getElementById('emptyBudget');
        const listEl = document.getElementById('budgetList');

        if (budgets.length === 0) {
            emptyEl.style.display = 'block';
            listEl.style.display = 'none';
        } else {
            emptyEl.style.display = 'none';
            listEl.style.display = 'grid';
        }

        // Get spending for this month
        const expenseTotals = this.store.getCategoryTotals('expense',
            `${year}-${String(month).padStart(2, '0')}-01`,
            `${year}-${String(month).padStart(2, '0')}-31`
        );

        let totalBudget = 0;
        let totalSpent = 0;

        listEl.innerHTML = budgets.map(b => {
            const spent = expenseTotals[b.category] || 0;
            const percent = b.amount > 0 ? Math.min(100, (spent / b.amount) * 100) : 0;
            const remaining = b.amount - spent;
            totalBudget += b.amount;
            totalSpent += spent;

            let progressClass = '';
            if (percent >= 90) progressClass = 'danger';
            else if (percent >= 70) progressClass = 'warning';

            return `
                <div class="budget-item">
                    <div class="budget-item-header">
                        <div class="budget-item-info">
                            <div class="category-icon">
                                <span class="material-icons-round">${this.store.getCategoryIcon(b.category, 'expense')}</span>
                            </div>
                            <div>
                                <div class="budget-item-name">${this.store.getCategoryName(b.category, 'expense')}</div>
                                <div class="budget-item-amounts">${this.formatCurrency(spent)} / ${this.formatCurrency(b.amount)}</div>
                            </div>
                        </div>
                        <div class="budget-item-actions">
                            <button class="action-btn" onclick="app.openBudgetModal(app.store.budgets.find(x=>x.id==='${b.id}'))" title="Sửa">
                                <span class="material-icons-round">edit</span>
                            </button>
                            <button class="action-btn delete" onclick="app.confirmDeleteDialog('${b.id}','budget')" title="Xoá">
                                <span class="material-icons-round">delete</span>
                            </button>
                        </div>
                    </div>
                    <div class="budget-progress-bar">
                        <div class="budget-progress-fill ${progressClass}" style="width:${percent}%"></div>
                    </div>
                    <div class="budget-progress-text">
                        <span>${percent.toFixed(0)}% đã dùng</span>
                        <span style="color:${remaining >= 0 ? 'var(--color-income)' : 'var(--color-expense)'}">
                            ${remaining >= 0 ? 'Còn ' + this.formatCurrency(remaining) : 'Vượt ' + this.formatCurrency(Math.abs(remaining))}
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        this.animateValue('totalBudgetValue', totalBudget);
        this.animateValue('totalSpentValue', totalSpent);
        this.animateValue('totalRemainingValue', totalBudget - totalSpent);
    }

    // ==================== RENDER: REPORTS ====================
    setupReports() {
        document.getElementById('reportPeriod').addEventListener('change', (e) => {
            const custom = document.getElementById('customDateRange');
            custom.style.display = e.target.value === 'custom' ? 'flex' : 'none';
            if (e.target.value !== 'custom') this.renderReports();
        });

        document.getElementById('applyDateRange').addEventListener('click', () => this.renderReports());
    }

    getReportDateRange() {
        const period = document.getElementById('reportPeriod').value;
        const now = new Date();
        let start, end;

        switch (period) {
            case 'week': {
                const day = now.getDay() || 7;
                start = new Date(now);
                start.setDate(now.getDate() - day + 1);
                end = new Date(now);
                break;
            }
            case 'month': {
                start = new Date(now.getFullYear(), now.getMonth(), 1);
                end = new Date(now);
                break;
            }
            case 'quarter': {
                const q = Math.floor(now.getMonth() / 3);
                start = new Date(now.getFullYear(), q * 3, 1);
                end = new Date(now);
                break;
            }
            case 'year': {
                start = new Date(now.getFullYear(), 0, 1);
                end = new Date(now);
                break;
            }
            case 'custom': {
                const s = document.getElementById('reportStartDate').value;
                const e = document.getElementById('reportEndDate').value;
                if (!s || !e) return null;
                start = new Date(s);
                end = new Date(e);
                break;
            }
        }

        return {
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
        };
    }

    renderReports() {
        const range = this.getReportDateRange();
        if (!range) return;

        const txs = this.store.getTransactions({
            startDate: range.start,
            endDate: range.end
        });

        const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

        this.animateValue('reportIncome', income);
        this.animateValue('reportExpense', expense);
        this.animateValue('reportBalance', income - expense);

        this.renderReportLineChart(range);
        this.renderReportPieChart(range);
        this.renderReportCategoryList(range);
    }

    renderReportLineChart(range) {
        const txs = this.store.getTransactions({
            startDate: range.start,
            endDate: range.end
        });

        // Group by date
        const incomeByDate = {};
        const expenseByDate = {};

        txs.forEach(t => {
            if (t.type === 'income') {
                incomeByDate[t.date] = (incomeByDate[t.date] || 0) + t.amount;
            } else {
                expenseByDate[t.date] = (expenseByDate[t.date] || 0) + t.amount;
            }
        });

        const allDates = [...new Set([...Object.keys(incomeByDate), ...Object.keys(expenseByDate)])].sort();

        if (this.charts.reportLine) this.charts.reportLine.destroy();

        const tc = this.getChartThemeColors();
        const ctx = document.getElementById('reportLineChart').getContext('2d');
        this.charts.reportLine = new Chart(ctx, {
            type: 'line',
            data: {
                labels: allDates.map(d => {
                    const date = new Date(d + 'T00:00:00');
                    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
                }),
                datasets: [
                    {
                        label: 'Thu nhập',
                        data: allDates.map(d => incomeByDate[d] || 0),
                        borderColor: '#34d399',
                        backgroundColor: 'rgba(52, 211, 153, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#34d399',
                        borderWidth: 2,
                    },
                    {
                        label: 'Chi tiêu',
                        data: allDates.map(d => expenseByDate[d] || 0),
                        borderColor: '#f87171',
                        backgroundColor: 'rgba(248, 113, 113, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#f87171',
                        borderWidth: 2,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: tc.text,
                            font: { family: 'Inter', size: 12 },
                            usePointStyle: true,
                            padding: 20,
                        }
                    },
                    tooltip: {
                        backgroundColor: tc.tooltipBg,
                        titleColor: tc.tooltipTitle,
                        bodyColor: tc.tooltipBody,
                        borderColor: tc.tooltipBorder,
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString('vi-VN')} ₫`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: tc.grid },
                        ticks: { color: tc.text, font: { family: 'Inter', size: 11 } }
                    },
                    y: {
                        grid: { color: tc.grid },
                        ticks: {
                            color: tc.text,
                            font: { family: 'Inter', size: 11 },
                            callback: (v) => v >= 1000000 ? (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? (v / 1000) + 'K' : v
                        }
                    }
                }
            }
        });
    }

    renderReportPieChart(range) {
        const totals = this.store.getCategoryTotals('expense', range.start, range.end);
        const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 8);

        if (this.charts.reportPie) this.charts.reportPie.destroy();

        const tc = this.getChartThemeColors();
        const ctx = document.getElementById('reportPieChart').getContext('2d');

        if (entries.length === 0) {
            this.charts.reportPie = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['Chưa có dữ liệu'],
                    datasets: [{ data: [1], backgroundColor: ['rgba(255,255,255,0.05)'], borderWidth: 0 }]
                },
                options: { responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { display: false }, tooltip: { enabled: false } } }
            });
            return;
        }

        this.charts.reportPie = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: entries.map(([catId]) => this.store.getCategoryName(catId, 'expense')),
                datasets: [{
                    data: entries.map(([, v]) => v),
                    backgroundColor: CHART_COLORS.slice(0, entries.length),
                    borderWidth: 2,
                    borderColor: tc.doughnutBorder,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: tc.text, font: { family: 'Inter', size: 11 }, usePointStyle: true, padding: 16 }
                    },
                    tooltip: {
                        backgroundColor: tc.tooltipBg,
                        titleColor: tc.tooltipTitle,
                        bodyColor: tc.tooltipBody,
                        borderColor: tc.tooltipBorder,
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        callbacks: {
                            label: (ctx) => `${ctx.label}: ${ctx.parsed.toLocaleString('vi-VN')} ₫`
                        }
                    }
                }
            }
        });
    }

    renderReportCategoryList(range) {
        const totals = this.store.getCategoryTotals('expense', range.start, range.end);
        const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
        const total = entries.reduce((s, [, v]) => s + v, 0);
        const container = document.getElementById('reportCategoryList');

        if (entries.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="padding: 24px">
                    <p style="color:var(--text-muted)">Chưa có dữ liệu chi tiêu trong khoảng thời gian này</p>
                </div>`;
            return;
        }

        container.innerHTML = entries.map(([catId, amount], idx) => `
            <div class="report-category-item">
                <div class="report-cat-color" style="background:${CHART_COLORS[idx % CHART_COLORS.length]}"></div>
                <span class="report-cat-name">${this.store.getCategoryName(catId, 'expense')}</span>
                <span class="report-cat-amount">${this.formatCurrency(amount)}</span>
                <span class="report-cat-percent">${total > 0 ? ((amount / total) * 100).toFixed(1) : 0}%</span>
            </div>
        `).join('');
    }

    // ==================== EXPORT ====================
    setupExport() {
        document.getElementById('exportBtn').addEventListener('click', () => {
            const csv = this.store.exportCSV();
            if (!csv) {
                this.showToast('Chưa có dữ liệu để xuất', 'warning');
                return;
            }
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `financeflow_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            this.showToast('Đã xuất file CSV thành công', 'success');
        });
    }

    // ==================== TOAST ====================
    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const icons = { success: 'check_circle', error: 'error', warning: 'warning' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="material-icons-round">${icons[type]}</span>
            <span>${message}</span>
        `;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ==================== HELPERS ====================
    refreshCurrentPage() {
        this.navigateTo(this.currentPage);
    }
}

// ==================== INIT ====================
const app = new FinanceApp();

// Populate year filter dynamically
(function () {
    const yearSelect = document.getElementById('barChartYear');
    const currentYear = new Date().getFullYear();
    yearSelect.innerHTML = '';
    for (let y = currentYear; y >= currentYear - 5; y--) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        yearSelect.appendChild(opt);
    }
})();
